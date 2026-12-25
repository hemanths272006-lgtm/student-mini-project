import os
import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, Request, UploadFile, File, Form, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from database import get_db
from cache import cache
from models import (
    User, Lecturer, Student, Subject, SubjectAssignment, Mark, StudyMaterial
)
from auth import verify_token
from analysis import classify_learner, compute_student_metrics, get_student_subject_categories, normalize_learner_category
from material_utils import (
    UPLOAD_DIR, resolve_upload_path, get_file_metadata,
    validate_material_file, build_resource_file_response
)

router = APIRouter(prefix="/api/resources", tags=["Learning Resources"])
optional_security = HTTPBearer(auto_error=False)
MAX_PDF_BYTES = 25 * 1024 * 1024  # 25 MB limit


def get_authenticated_user(
    request: Request,
    token: Optional[str] = Query(None),
    auth: Optional[HTTPAuthorizationCredentials] = Depends(optional_security),
    db: Session = Depends(get_db),
) -> User:
    """Resolve authenticated user via Bearer header, HttpOnly cookie, or optional query token."""
    raw_token = None
    if auth and auth.credentials:
        raw_token = auth.credentials
    elif request and "access_token" in request.cookies:
        raw_token = request.cookies.get("access_token")
    elif token:
        raw_token = token

    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials not provided",
        )

    payload = verify_token(raw_token)
    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
        )

    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account inactive or missing.")
    return user


def _get_student_context(user: User, db: Session) -> Dict[str, Any]:
    """Return student record, per-subject learner categories, and enrolled subject IDs."""
    student = db.query(Student).filter(Student.user_id == user.id).first()
    if not student and user.email and "@" in user.email:
        prefix = user.email.split("@")[0].upper()
        student = db.query(Student).filter(Student.usn == prefix, Student.user_id == None).first()
    if not student:
        raise HTTPException(status_code=403, detail="Student academic profile is not linked to this account.")

    marks_query = (
        db.query(Mark.score, Mark.subject_id, Subject.name.label("subject_name"), Assessment.name.label("assessment_name"))
        .join(Subject, Mark.subject_id == Subject.id)
        .join(Assessment, Mark.assessment_id == Assessment.id)
        .filter(Mark.student_id == student.id)
        .all()
    )
    marks_dicts = [
        {"score": m.score, "subject_name": m.subject_name, "assessment_name": m.assessment_name}
        for m in marks_query
    ]
    metrics = compute_student_metrics(marks_dicts, student.attendance)
    category = metrics["category"]
    subject_categories = get_student_subject_categories(student.id, db)
    enrolled_sub_ids = {s.id for s in db.query(Subject.id).all()}

    return {
        "student": student,
        "category": category,
        "subject_categories": subject_categories,
        "section": student.section,
        "enrolled_subject_ids": enrolled_sub_ids,
    }


def _get_lecturer_context(user: User, db: Session) -> Dict[str, Any]:
    lec = db.query(Lecturer).filter(Lecturer.user_id == user.id).first()
    if not lec:
        raise HTTPException(status_code=403, detail="Lecturer profile not found.")
    assigned_sub_ids = {
        a.subject_id for a in db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    }
    return {"lecturer": lec, "assigned_subject_ids": assigned_sub_ids}


def serialize_resource(m: StudyMaterial) -> Dict[str, Any]:
    """Serialize StudyMaterial with real file availability status and exact PDF metadata."""
    meta = get_file_metadata(m.file_url, getattr(m, "original_filename", None))
    return {
        "id": m.id,
        "title": m.title,
        "subject_id": m.subject_id,
        "subject_name": m.subject.name if m.subject else "General",
        "subject_code": m.subject.code if m.subject else "",
        "section": m.section or "All",
        "learner_category": m.learner_category or "All",
        "material_type": m.material_type or "Notes",
        "module": m.module or "General",
        "file_url": m.file_url,
        "view_url": f"/api/resources/{m.id}/view",
        "download_url": f"/api/resources/{m.id}/download",
        "description": m.description or "",
        "uploader_name": m.uploader.name if m.uploader else "Faculty",
        "uploaded_by": m.uploader.name if m.uploader else "Faculty",
        "created_at": m.created_at.isoformat() if m.created_at else None,
        "updated_at": m.updated_at.isoformat() if getattr(m, "updated_at", None) else None,
        **meta,
    }


def _check_access(user: User, mat: StudyMaterial, db: Session) -> None:
    """Enforce backend role, learner-category, section, and subject permissions."""
    if user.role == "admin":
        return

    if user.role == "lecturer":
        ctx = _get_lecturer_context(user, db)
        if mat.uploaded_by != user.id and mat.subject_id not in ctx["assigned_subject_ids"]:
            raise HTTPException(status_code=403, detail="You do not have permission to access this resource.")
        return

    if user.role == "student":
        ctx = _get_student_context(user, db)
        sub_cat = ctx["subject_categories"].get(mat.subject_id, {}).get("category", "Average Learner")
        allowed_cats = {sub_cat, "All"}
        allowed_secs = {ctx["section"], "All"}
        mat_cat = normalize_learner_category(mat.learner_category, allow_all=True)
        if (
            mat_cat not in allowed_cats
            or (mat.section or "All") not in allowed_secs
            or mat.subject_id not in ctx["enrolled_subject_ids"]
        ):
            raise HTTPException(status_code=403, detail="You do not have permission to access this resource.")
        return

    raise HTTPException(status_code=403, detail="You do not have permission to access this resource.")


# Needed by _get_student_context join
from models import Assessment  # noqa: E402


def _save_validated_pdf(file: UploadFile) -> tuple[str, str, int]:
    """Validate uploaded file is a genuine PDF (<=25MB, %PDF header) and store in uploads/materials/."""
    orig_name = os.path.basename((file.filename or "resource.pdf").strip())
    if not orig_name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Invalid PDF file. Only .pdf documents are allowed.")

    file.file.seek(0)
    content = file.file.read()
    if not content or len(content) < 5:
        raise HTTPException(status_code=400, detail="Invalid PDF file. Uploaded file is empty.")
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=400, detail="PDF file exceeds the 25 MB maximum upload size.")
    if not content[:5].startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file. File header must start with %PDF.")

    materials_dir = os.path.join(UPLOAD_DIR, "materials")
    os.makedirs(materials_dir, exist_ok=True)
    safe_clean = orig_name.replace(" ", "_").replace("/", "_").replace("\\", "_")
    unique_name = f"{uuid.uuid4().hex[:10]}_{safe_clean}"
    dest_path = os.path.join(materials_dir, unique_name)

    with open(dest_path, "wb") as fp:
        fp.write(content)

    return f"/uploads/materials/{unique_name}", orig_name, len(content)


# ====================================================
# RESOURCE ENDPOINTS
# ====================================================

@router.get("")
def list_resources(
    subject_id: Optional[int] = Query(None),
    module: Optional[str] = Query(None),
    material_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    """List learning resources filtered strictly by role, learner category, section, and enrolled subjects."""
    query = db.query(StudyMaterial)
    student_category = None
    student_section = None

    student_ctx = None
    if current_user.role == "student":
        student_ctx = _get_student_context(current_user, db)
        student_category = student_ctx["category"]
        student_section = student_ctx["section"]
        query = query.filter(
            StudyMaterial.section.in_([student_section, "All"]),
            StudyMaterial.subject_id.in_(student_ctx["enrolled_subject_ids"]),
        )
    elif current_user.role == "lecturer":
        ctx = _get_lecturer_context(current_user, db)
        sub_ids = ctx["assigned_subject_ids"]
        if sub_ids:
            query = query.filter(
                (StudyMaterial.uploaded_by == current_user.id) | (StudyMaterial.subject_id.in_(sub_ids))
            )
        else:
            query = query.filter(StudyMaterial.uploaded_by == current_user.id)

    if subject_id:
        query = query.filter(StudyMaterial.subject_id == subject_id)
    if module and module != "All":
        query = query.filter(StudyMaterial.module == module)
    if material_type and material_type != "All":
        query = query.filter(StudyMaterial.material_type == material_type)

    rows = query.order_by(StudyMaterial.subject_id, StudyMaterial.module, StudyMaterial.created_at.desc()).all()
    if current_user.role == "student" and student_ctx is not None:
        sub_cats = student_ctx["subject_categories"]
        rows = [
            m for m in rows
            if normalize_learner_category(m.learner_category, allow_all=True)
            in (sub_cats.get(m.subject_id, {}).get("category", "Average Learner"), "All")
        ]
    items = [serialize_resource(m) for m in rows]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            it for it in items
            if q in f"{it['title']} {it['original_filename']} {it['subject_code']} {it['subject_name']} {it['module']} {it['description']}".lower()
        ]

    return {
        "student_category": student_category,
        "student_section": student_section,
        "total": len(items),
        "available_count": sum(1 for it in items if it["is_available"]),
        "missing_count": sum(1 for it in items if not it["is_available"]),
        "resources": items,
    }


@router.get("/{resource_id}")
def get_resource_detail(
    resource_id: int,
    current_user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    """Fetch single resource metadata with RBAC and file existence status."""
    mat = db.query(StudyMaterial).filter(StudyMaterial.id == resource_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="PDF not found: resource record does not exist.")
    _check_access(current_user, mat, db)
    return serialize_resource(mat)


@router.get("/{resource_id}/view")
def view_resource_pdf(
    resource_id: int,
    current_user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    """Verify RBAC and real PDF file existence, then stream inline with application/pdf."""
    mat = db.query(StudyMaterial).filter(StudyMaterial.id == resource_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="PDF not found: resource record does not exist.")
    _check_access(current_user, mat, db)
    return build_resource_file_response(
        mat.file_url, download=False, stored_original=getattr(mat, "original_filename", None)
    )


@router.get("/{resource_id}/download")
def download_resource_pdf(
    resource_id: int,
    current_user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    """Verify RBAC and real PDF file existence, then download with preserved original filename."""
    mat = db.query(StudyMaterial).filter(StudyMaterial.id == resource_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="PDF not found: resource record does not exist.")
    _check_access(current_user, mat, db)
    return build_resource_file_response(
        mat.file_url, download=True, stored_original=getattr(mat, "original_filename", None)
    )


@router.post("/upload", status_code=status.HTTP_201_CREATED)
def upload_resource_pdf(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    subject_id: Optional[int] = Form(None),
    section: str = Form("All"),
    learner_category: str = Form("All"),
    material_type: str = Form("Notes"),
    module: str = Form("Module 1"),
    description: Optional[str] = Form(""),
    resource_id: Optional[int] = Form(None),
    current_user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    """Upload a real PDF file to permanent backend storage and create/repair its database record."""
    if current_user.role not in ("admin", "lecturer"):
        raise HTTPException(status_code=403, detail="You do not have permission to upload study resources.")

    if current_user.role == "lecturer" and subject_id is not None:
        ctx = _get_lecturer_context(current_user, db)
        if subject_id not in ctx["assigned_subject_ids"]:
            raise HTTPException(status_code=403, detail="You can only upload resources for your assigned subjects.")

    file_url, orig_name, size_bytes = _save_validated_pdf(file)

    if resource_id:
        mat = db.query(StudyMaterial).filter(StudyMaterial.id == resource_id).first()
        if not mat:
            raise HTTPException(status_code=404, detail="Target resource not found for file replacement.")
        _check_access(current_user, mat, db)
        mat.file_url = file_url
        mat.original_filename = orig_name
        mat.is_available = True
        mat.updated_at = datetime.utcnow()
        if title and title.strip():
            mat.title = title.strip()
        if subject_id is not None:
            mat.subject_id = subject_id
        if section:
            mat.section = section
        if learner_category:
            mat.learner_category = learner_category
        if material_type:
            mat.material_type = material_type
        if module:
            mat.module = module
        if description is not None:
            mat.description = description.strip()
        db.commit()
        db.refresh(mat)
        cache.clear()
        return {"message": "PDF uploaded and resource repaired successfully.", "resource": serialize_resource(mat)}

    if title and title.strip() and subject_id is not None:
        subj = db.query(Subject).filter(Subject.id == subject_id).first()
        if not subj:
            raise HTTPException(status_code=404, detail="Subject not found.")
        mat = StudyMaterial(
            title=title.strip(),
            subject_id=subject_id,
            section=section or "All",
            learner_category=learner_category or "All",
            material_type=material_type or "Notes",
            module=module or "General",
            file_url=file_url,
            original_filename=orig_name,
            is_available=True,
            description=(description or "").strip(),
            uploaded_by=current_user.id,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )
        db.add(mat)
        db.commit()
        db.refresh(mat)
        cache.clear()
        return {"message": "PDF uploaded and published successfully.", "resource": serialize_resource(mat)}

    return {
        "url": file_url,
        "original_filename": orig_name,
        "file_size": size_bytes,
        "is_available": True,
    }


@router.put("/{resource_id}")
async def update_resource(
    resource_id: int,
    request: Request,
    current_user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    """Update resource metadata and/or replace its PDF file (supports JSON or multipart/form-data)."""
    if current_user.role not in ("admin", "lecturer"):
        raise HTTPException(status_code=403, detail="You do not have permission to modify study resources.")

    mat = db.query(StudyMaterial).filter(StudyMaterial.id == resource_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="PDF not found: resource record does not exist.")
    _check_access(current_user, mat, db)

    ct = (request.headers.get("content-type") or "").lower()
    if "multipart/form-data" in ct:
        form = await request.form()
        up_file = form.get("file")
        if up_file is not None and hasattr(up_file, "filename") and up_file.filename:
            file_url, orig_name, _ = _save_validated_pdf(up_file)
            mat.file_url = file_url
            mat.original_filename = orig_name
        for field in ("title", "section", "learner_category", "material_type", "module", "description"):
            val = form.get(field)
            if val is not None:
                setattr(mat, field, str(val).strip())
        sub_val = form.get("subject_id")
        if sub_val is not None and str(sub_val).strip():
            new_sub_id = int(sub_val)
            if current_user.role == "lecturer":
                ctx = _get_lecturer_context(current_user, db)
                if new_sub_id not in ctx["assigned_subject_ids"]:
                    raise HTTPException(status_code=403, detail="Cannot reassign to an unassigned subject.")
            mat.subject_id = new_sub_id
    else:
        data = await request.json()
        if "subject_id" in data and data["subject_id"] is not None:
            new_sub_id = int(data["subject_id"])
            if current_user.role == "lecturer":
                ctx = _get_lecturer_context(current_user, db)
                if new_sub_id not in ctx["assigned_subject_ids"]:
                    raise HTTPException(status_code=403, detail="Cannot reassign to an unassigned subject.")
            mat.subject_id = new_sub_id
        for field in ("title", "section", "learner_category", "material_type", "module", "file_url", "description", "original_filename"):
            if field in data and data[field] is not None:
                setattr(mat, field, data[field])

    is_avail, _, _ = validate_material_file(mat.file_url, getattr(mat, "original_filename", None))
    mat.is_available = is_avail
    mat.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(mat)
    cache.clear()
    return {"message": "Study resource updated successfully.", "resource": serialize_resource(mat)}


@router.delete("/{resource_id}")
def delete_resource(
    resource_id: int,
    current_user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    """Delete a study resource and clean up its local PDF if no other resource references it."""
    if current_user.role not in ("admin", "lecturer"):
        raise HTTPException(status_code=403, detail="You do not have permission to delete study resources.")

    mat = db.query(StudyMaterial).filter(StudyMaterial.id == resource_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="PDF not found: resource record does not exist.")
    _check_access(current_user, mat, db)

    old_url = mat.file_url
    db.delete(mat)
    db.commit()

    if old_url and old_url.startswith("/uploads/materials/"):
        still_used = db.query(StudyMaterial).filter(StudyMaterial.file_url == old_url).count()
        if still_used == 0:
            abs_old = resolve_upload_path(old_url)
            if abs_old and os.path.isfile(abs_old):
                try:
                    os.remove(abs_old)
                except OSError:
                    pass

    cache.clear()
    return {"message": "Study resource deleted successfully."}
