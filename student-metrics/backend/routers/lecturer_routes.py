import json
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from cache import cache
from models import (
    User, Lecturer, SubjectAssignment, Student, Subject, Assessment, Mark,
    StudyProof, Doubt, DoubtReply, StudyMaterial, OnlineTest, TestQuestion,
    StudentTestAttempt, Timetable, StudyTimetable, CategoryAssignment, AssignmentSubmission,
    AttendanceRecord, Notification, ActivityLog
)
from schemas import (
    StudyProofVerifyRequest, DoubtReplyRequest, StudyMaterialCreateRequest,
    StudyMaterialUpdateRequest, TestCreateRequest, TestUpdateRequest, MarkItem,
    AttendanceBatchMarkRequest, StudyTimetableCreateRequest, StudyTimetableUpdateRequest,
    CategoryAssignmentCreateRequest, AssignmentGradeRequest
)
from auth import require_roles, get_current_user, verify_lecturer_assignment
from analysis import (
    LEARNER_CATEGORIES, classify_learner, classify_subject_learner,
    calculate_learning_trend, compute_student_metrics,
    batch_compute_students_metrics, normalize_learner_category
)
from material_utils import get_file_metadata

router = APIRouter(
    prefix="/api/lecturer",
    tags=["Lecturer Portal"],
    dependencies=[Depends(require_roles(["lecturer", "admin"]))]
)

# Helper to find current lecturer profile
def get_lecturer_profile(current_user: User, db: Session) -> Lecturer:
    lec = db.query(Lecturer).filter(Lecturer.user_id == current_user.id).first()
    if not lec:
        # If admin is testing lecturer endpoints, provide fallback to first lecturer
        if current_user.role == "admin":
            lec = db.query(Lecturer).first()
        if not lec:
            raise HTTPException(status_code=404, detail="Lecturer profile not found for current user.")
    return lec

def get_student_calculated(student: Student, db: Session):
    marks_query = (
        db.query(Mark.score, Subject.name.label("subject_name"), Assessment.name.label("assessment_name"))
        .join(Subject, Mark.subject_id == Subject.id)
        .join(Assessment, Mark.assessment_id == Assessment.id)
        .filter(Mark.student_id == student.id)
        .all()
    )
    marks_list = [{"subject_name": m.subject_name, "assessment_name": m.assessment_name, "score": m.score} for m in marks_query]
    metrics = compute_student_metrics(marks_list, student.attendance)
    return {
        "id": student.id,
        "student_id": student.student_id,
        "usn": student.usn,
        "name": student.name,
        "section": student.section,
        "semester": student.semester,
        "attendance": student.attendance,
        **metrics,
        "marks_matrix": marks_list
    }

# ----------------------------------------------------
# 1. LECTURER DASHBOARD
# ----------------------------------------------------
@router.get("/dashboard")
def get_lecturer_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)

    cache_key = f"lecturer_dashboard_{lec.id}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    # Get assigned classes
    assignments = (
        db.query(SubjectAssignment, Subject.name.label("subject_name"))
        .join(Subject, SubjectAssignment.subject_id == Subject.id)
        .filter(SubjectAssignment.lecturer_id == lec.id)
        .all()
    )

    assigned_sections = list(set(a.SubjectAssignment.section for a in assignments))
    assigned_subject_ids = list(set(a.SubjectAssignment.subject_id for a in assignments))

    # Students taught by this lecturer (by assigned sections)
    students = (
        db.query(Student)
        .filter(Student.section.in_(assigned_sections))
        .all()
    ) if assigned_sections else []

    total_students = len(students)
    metrics_map = batch_compute_students_metrics(students, db)
    student_metrics = [metrics_map[s.id] for s in students if s.id in metrics_map]

    fast_learners = [s for s in student_metrics if s["category"] == "Fast Learner"]
    avg_learners = [s for s in student_metrics if s["category"] == "Average Learner"]
    slow_learners = [s for s in student_metrics if s["category"] == "Slow Learner"]

    # Pending proof verifications for lecturer's subjects/sections
    pending_proofs_count = (
        db.query(StudyProof)
        .join(Student, StudyProof.student_id == Student.id)
        .filter(
            StudyProof.subject_id.in_(assigned_subject_ids),
            Student.section.in_(assigned_sections),
            StudyProof.status == "Pending"
        )
        .count()
    ) if assigned_subject_ids else 0

    # Pending doubts
    pending_doubts_count = (
        db.query(Doubt)
        .filter(
            Doubt.subject_id.in_(assigned_subject_ids),
            Doubt.section.in_(assigned_sections),
            Doubt.status == "Pending"
        )
        .count()
    ) if assigned_subject_ids else 0

    # Recent test attempts in lecturer's subjects
    recent_attempts = (
        db.query(StudentTestAttempt, Student.name.label("student_name"), Student.usn, OnlineTest.title.label("test_title"))
        .join(Student, StudentTestAttempt.student_id == Student.id)
        .join(OnlineTest, StudentTestAttempt.test_id == OnlineTest.id)
        .filter(OnlineTest.subject_id.in_(assigned_subject_ids))
        .order_by(StudentTestAttempt.submitted_at.desc())
        .limit(5)
        .all()
    ) if assigned_subject_ids else []

    assigned_sub_names = [a.subject_name for a in assignments]
    active_tests_count = db.query(OnlineTest).filter(OnlineTest.is_active == True).count()

    stats_data = {
        "total_students": total_students,
        "fast_learners": len(fast_learners),
        "fast_learners_count": len(fast_learners),
        "average_learners": len(avg_learners),
        "average_learners_count": len(avg_learners),
        "slow_learners": len(slow_learners),
        "slow_learners_count": len(slow_learners),
        "pending_proofs": pending_proofs_count,
        "pending_doubts": pending_doubts_count,
        "assigned_classes_count": len(assignments),
        "active_tests": active_tests_count
    }

    result = {
        "lecturer": {
            "name": lec.user.name,
            "department": lec.department,
            "employee_id": lec.employee_id,
            "qualification": lec.qualification,
            "picture": lec.user.picture,
            "is_verified": lec.is_verified,
            "assigned_subjects": assigned_sub_names,
            "assigned_sections": assigned_sections
        },
        "stats": stats_data,
        "kpi": stats_data,
        "assigned_sections": assigned_sections,
        "assigned_subjects": assigned_sub_names,
        "recent_test_submissions": [
            {
                "id": a.StudentTestAttempt.id,
                "student_name": a.student_name,
                "usn": a.usn,
                "test_title": a.test_title,
                "score": a.StudentTestAttempt.score,
                "total_marks": a.StudentTestAttempt.total_marks,
                "passed": a.StudentTestAttempt.passed,
                "submitted_at": a.StudentTestAttempt.submitted_at.strftime("%b %d, %H:%M")
            }
            for a in recent_attempts
        ]
    }
    cache.set(cache_key, result, ttl=180)
    return result

# ----------------------------------------------------
# 2. CLICKABLE LEARNER CLASSIFICATION (MOST IMPORTANT)
# ----------------------------------------------------
@router.get("/learner-classification")
def get_learner_classification(
    category: Optional[str] = Query("All"),
    section: Optional[str] = Query(None),
    subject: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns classified students for clickable Fast, Average, and Slow learner cards.
    Supports sorting, subject strengths/weaknesses, search, and detailed metrics.
    """
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_sections = list(set(a.section for a in assignments))

    # Query students in assigned sections
    query = db.query(Student)
    if assigned_sections and "All" not in assigned_sections:
        query = query.filter(Student.section.in_(assigned_sections))

    if section and section != "All":
        query = query.filter(Student.section == section)

    students = query.all()
    metrics_map = batch_compute_students_metrics(students, db)
    all_data = [metrics_map[s.id] for s in students if s.id in metrics_map]

    # Category filtering (Fast, Average, Slow, or All)
    cat_lower = (category or "All").lower()
    if "fast" in cat_lower:
        filtered = [s for s in all_data if s["category"] == "Fast Learner"]
    elif "average" in cat_lower:
        filtered = [s for s in all_data if s["category"] == "Average Learner"]
    elif "slow" in cat_lower:
        filtered = [s for s in all_data if s["category"] == "Slow Learner"]
    else:
        filtered = all_data

    # Search filtering
    if search:
        s_query = search.strip().lower()
        filtered = [
            s for s in filtered
            if s_query in s["name"].lower() or s_query in s["usn"].lower()
        ]

    # Fast, Average, Slow summary counts for the cards
    fast_c = sum(1 for s in all_data if s["category"] == "Fast Learner")
    avg_c = sum(1 for s in all_data if s["category"] == "Average Learner")
    slow_c = sum(1 for s in all_data if s["category"] == "Slow Learner")
    total_c = len(all_data)

    summary = {
        "fast": fast_c,
        "fast_learners": fast_c,
        "fast_learners_count": fast_c,
        "average": avg_c,
        "average_learners": avg_c,
        "average_learners_count": avg_c,
        "slow": slow_c,
        "slow_learners": slow_c,
        "slow_learners_count": slow_c,
        "total": total_c,
        "total_students": total_c
    }

    return {
        "summary": summary,
        "selected_category": category,
        "students": filtered
    }

# ----------------------------------------------------
# 3. ASSIGNED CLASSES & STUDENT MARKS ENTRY
# ----------------------------------------------------
@router.get("/assigned-classes")
def get_assigned_classes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = (
        db.query(SubjectAssignment, Subject.name.label("subject_name"), Subject.code.label("subject_code"))
        .join(Subject, SubjectAssignment.subject_id == Subject.id)
        .filter(SubjectAssignment.lecturer_id == lec.id)
        .all()
    )
    return [
        {
            "assignment_id": a.SubjectAssignment.id,
            "subject_id": a.SubjectAssignment.subject_id,
            "subject_name": a.subject_name,
            "subject_code": a.subject_code,
            "section": a.SubjectAssignment.section
        }
        for a in assignments
    ]

@router.get("/students")
def get_lecturer_students(
    section: Optional[str] = Query(None),
    subject_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_sections = list(set(a.section for a in assignments))

    query = db.query(Student).filter(Student.section.in_(assigned_sections))
    if section and section != "All" and section in assigned_sections:
        query = query.filter(Student.section == section)

    students = query.all()
    return [get_student_calculated(s, db) for s in students]

@router.post("/marks")
def enter_student_marks(
    student_id: int,
    subject: str,
    test: str,
    score: float,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not (0.0 <= score <= 100.0):
        raise HTTPException(status_code=400, detail="Score must be between 0 and 100.")

    sub = db.query(Subject).filter(Subject.name == subject).first()
    ass = db.query(Assessment).filter(Assessment.name == test).first()
    stu = db.query(Student).filter(Student.id == student_id).first()

    if not sub or not ass or not stu:
        raise HTTPException(status_code=404, detail="Student, Subject, or Assessment not found.")

    if current_user.role != "admin":
        lec = get_lecturer_profile(current_user, db)
        allowed = db.query(SubjectAssignment).filter(
            SubjectAssignment.lecturer_id == lec.id,
            SubjectAssignment.subject_id == sub.id,
            SubjectAssignment.section == stu.section
        ).first()
        if not allowed:
            raise HTTPException(status_code=403, detail="You are not assigned to enter marks for this subject/section.")

    mark = (
        db.query(Mark)
        .filter(Mark.student_id == stu.id, Mark.subject_id == sub.id, Mark.assessment_id == ass.id)
        .first()
    )
    if mark:
        mark.score = score
    else:
        db.add(Mark(student_id=stu.id, subject_id=sub.id, assessment_id=ass.id, score=score))

    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Updated Marks",
        details=f"Updated {subject} ({test}) for {stu.name} ({stu.usn}) to {score}%."
    ))

    db.commit()
    cache.clear()
    return {"message": "Mark updated successfully.", "score": score}

# ----------------------------------------------------
# 4. STUDY PROOF VERIFICATION
# ----------------------------------------------------
@router.get("/proofs")
def get_study_proofs(
    status_filter: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_subject_ids = list(set(a.subject_id for a in assignments))
    assigned_sections = list(set(a.section for a in assignments))

    if not assigned_subject_ids or not assigned_sections:
        return []

    query = (
        db.query(StudyProof)
        .join(Student, StudyProof.student_id == Student.id)
        .filter(
            StudyProof.subject_id.in_(assigned_subject_ids),
            Student.section.in_(assigned_sections)
        )
    )
    if status_filter and status_filter != "All":
        if status_filter in ["Rejected", "Resubmission Required"]:
            query = query.filter(StudyProof.status.in_(["Rejected", "Resubmission Required"]))
        elif status_filter in ["Approved", "Verified"]:
            query = query.filter(StudyProof.status.in_(["Approved", "Verified"]))
        else:
            query = query.filter(StudyProof.status == status_filter)

    proofs = query.order_by(StudyProof.created_at.desc()).all()
    return [
        {
            "id": p.id,
            "student_id": p.student_id,
            "student_name": p.student.name if p.student else "Student",
            "usn": p.student.usn if p.student else "",
            "section": p.student.section if p.student else "",
            "subject_id": p.subject_id,
            "subject_name": p.subject.name if p.subject else "",
            "subject_code": p.subject.code if p.subject else "",
            "title": p.title,
            "description": p.description,
            "file_url": p.file_url,
            "file_type": p.file_type,
            "study_duration_minutes": p.study_duration_minutes,
            "status": p.status,
            "feedback": p.feedback,
            "verified_by_name": p.verifier.user.name if (p.verifier and p.verifier.user) else None,
            "submitted_at": p.created_at.strftime("%b %d, %Y %H:%M"),
            "updated_at": p.updated_at.strftime("%b %d, %Y %H:%M") if p.updated_at else p.created_at.strftime("%b %d, %Y %H:%M")
        }
        for p in proofs
    ]

@router.post("/proofs/{id}/verify")
@router.put("/proofs/{id}/verify")
def verify_study_proof(
    id: int,
    req: StudyProofVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    proof = db.query(StudyProof).filter(StudyProof.id == id).first()
    if not proof:
        raise HTTPException(status_code=404, detail="Study proof not found.")

    stu_section = proof.student.section if proof.student else None
    lec = verify_lecturer_assignment(current_user, db, subject_id=proof.subject_id, section=stu_section)

    normalized_status = req.status.strip()
    if normalized_status == "Approved":
        normalized_status = "Verified"

    if normalized_status not in ["Verified", "Approved", "Rejected", "Resubmission Required"]:
        raise HTTPException(status_code=400, detail="Invalid verification status.")

    reason_text = (req.feedback or "").strip()
    if normalized_status in ["Rejected", "Resubmission Required"] and not reason_text:
        raise HTTPException(status_code=400, detail="Please provide a clear rejection/resubmission reason.")

    proof.status = normalized_status
    proof.feedback = reason_text or "Verified by faculty."
    proof.verified_by = lec.id
    proof.verified_at = datetime.utcnow()
    proof.updated_at = datetime.utcnow()

    if proof.student and proof.student.user_id:
        db.add(Notification(
            user_id=proof.student.user_id,
            title=f"Study Proof {normalized_status}",
            message=f"Your submission '{proof.title}' was marked {normalized_status}. {reason_text}".strip(),
            link="/student/proofs",
            is_read=False,
            created_at=datetime.utcnow()
        ))

    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action=f"Study Proof {normalized_status}",
        details=f"Evaluated study proof '{proof.title}' for {proof.student.name if proof.student else 'Student'}."
    ))

    db.commit()
    cache.clear()
    return {
        "message": f"Proof marked as '{normalized_status}'.",
        "status": proof.status,
        "feedback": proof.feedback
    }

# ----------------------------------------------------
# 5. DOUBT MANAGEMENT
# ----------------------------------------------------
@router.get("/doubts")
def get_lecturer_doubts(
    status_filter: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_subject_ids = list(set(a.subject_id for a in assignments))
    assigned_sections = list(set(a.section for a in assignments))

    query = (
        db.query(Doubt)
        .filter(
            Doubt.subject_id.in_(assigned_subject_ids),
            Doubt.section.in_(assigned_sections)
        )
    )
    if status_filter and status_filter != "All":
        query = query.filter(Doubt.status == status_filter)

    doubts = query.order_by(Doubt.created_at.desc()).all()
    result = []
    for d in doubts:
        result.append({
            "id": d.id,
            "student_id": d.student_id,
            "student_name": d.student.name if d.student else "Student",
            "usn": d.student.usn if d.student else "",
            "section": d.section,
            "subject_name": d.subject.name if d.subject else "",
            "title": d.title,
            "description": d.description,
            "file_url": d.file_url,
            "status": d.status,
            "created_at": d.created_at.strftime("%b %d, %Y %H:%M"),
            "replies": [
                {
                    "id": r.id,
                    "user_name": r.user.name if r.user else "User",
                    "role": r.user.role if r.user else "",
                    "message": r.message,
                    "file_url": r.file_url,
                    "created_at": r.created_at.strftime("%b %d, %H:%M")
                }
                for r in d.replies
            ]
        })
    return result

@router.post("/doubts/{id}/reply")
def reply_to_doubt(
    id: int,
    req: DoubtReplyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    doubt = db.query(Doubt).filter(Doubt.id == id).first()
    if not doubt:
        raise HTTPException(status_code=404, detail="Doubt not found.")

    reply = DoubtReply(
        doubt_id=doubt.id,
        user_id=current_user.id,
        message=req.message.strip(),
        file_url=req.file_url,
        created_at=datetime.utcnow()
    )
    db.add(reply)

    if req.mark_resolved:
        doubt.status = "Resolved"
    else:
        doubt.status = "Answered"

    db.commit()
    return {"message": "Reply posted successfully.", "status": doubt.status}

# ----------------------------------------------------
# 6. STUDY MATERIALS (CATEGORIZED: FAST, AVG, SLOW)
# ----------------------------------------------------
@router.get("/materials")
def get_lecturer_materials(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_sub_ids = list(set(a.subject_id for a in assignments))

    query = db.query(StudyMaterial)
    if assigned_sub_ids:
        query = query.filter(
            (StudyMaterial.uploaded_by == current_user.id) | (StudyMaterial.subject_id.in_(assigned_sub_ids))
        )
    materials = query.order_by(StudyMaterial.created_at.desc()).all()
    return [
        {
            "id": m.id,
            "title": m.title,
            "subject_id": m.subject_id,
            "subject_name": m.subject.name if m.subject else "",
            "subject_code": m.subject.code if m.subject else "",
            "section": m.section,
            "learner_category": m.learner_category,
            "material_type": m.material_type,
            "module": m.module or "General",
            "file_url": m.file_url,
            "description": m.description,
            "uploader_name": m.uploader.name if m.uploader else "Faculty",
            "created_at": m.created_at.strftime("%b %d, %Y"),
            **get_file_metadata(m.file_url, getattr(m, "original_filename", None))
        }
        for m in materials
    ]

@router.post("/materials")
def create_lecturer_material(
    data: StudyMaterialCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    if current_user.role != "admin":
        assigned_sub_ids = {a.subject_id for a in db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()}
        if data.subject_id not in assigned_sub_ids:
            raise HTTPException(status_code=403, detail="You can only publish materials for your assigned subjects.")

    mat = StudyMaterial(
        title=data.title.strip(),
        subject_id=data.subject_id,
        section=data.section,
        learner_category=data.learner_category,
        material_type=data.material_type,
        module=(data.module or "General").strip(),
        file_url=data.file_url,
        description=data.description,
        uploaded_by=current_user.id,
        created_at=datetime.utcnow()
    )
    db.add(mat)
    db.commit()
    cache.clear()
    return {"message": f"Material published for {data.learner_category} learners.", "id": mat.id}

@router.put("/materials/{material_id}")
def update_lecturer_material(
    material_id: int,
    data: StudyMaterialUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    mat = db.query(StudyMaterial).filter(StudyMaterial.id == material_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Study material not found.")

    if current_user.role != "admin":
        assigned_sub_ids = {a.subject_id for a in db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()}
        if mat.subject_id not in assigned_sub_ids and mat.uploaded_by != current_user.id:
            raise HTTPException(status_code=403, detail="You can only update materials for your assigned subjects.")
        if data.subject_id is not None and data.subject_id not in assigned_sub_ids:
            raise HTTPException(status_code=403, detail="Cannot reassign material to an unassigned subject.")

    for field in ("title", "subject_id", "section", "learner_category", "material_type", "module", "file_url", "description"):
        val = getattr(data, field)
        if val is not None:
            setattr(mat, field, val.strip() if isinstance(val, str) else val)

    db.commit()
    cache.clear()
    return {"message": "Study material updated successfully.", "id": mat.id}

@router.delete("/materials/{material_id}")
def delete_lecturer_material(
    material_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    mat = db.query(StudyMaterial).filter(StudyMaterial.id == material_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Study material not found.")

    if current_user.role != "admin":
        assigned_sub_ids = {a.subject_id for a in db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()}
        if mat.subject_id not in assigned_sub_ids and mat.uploaded_by != current_user.id:
            raise HTTPException(status_code=403, detail="You can only delete materials for your assigned subjects.")

    db.delete(mat)
    db.commit()
    cache.clear()
    return {"message": "Study material deleted successfully."}

# ----------------------------------------------------
# 7. ONLINE TESTS & ATTEMPTS (STRICT SUBJECT SCOPE)
# ----------------------------------------------------
@router.get("/tests")
def get_lecturer_tests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_sub_ids = list({a.subject_id for a in assignments})

    query = db.query(OnlineTest)
    if current_user.role != "admin":
        if assigned_sub_ids:
            query = query.filter((OnlineTest.created_by == lec.id) | (OnlineTest.subject_id.in_(assigned_sub_ids)))
        else:
            query = query.filter(OnlineTest.created_by == lec.id)

    tests = query.order_by(OnlineTest.created_at.desc()).all()
    result = []
    for t in tests:
        attempts = db.query(StudentTestAttempt).filter(StudentTestAttempt.test_id == t.id).all()
        avg_score = round(sum(a.score for a in attempts) / len(attempts), 1) if attempts else 0.0
        result.append({
            "id": t.id,
            "title": t.title,
            "subject_id": t.subject_id,
            "subject_name": t.subject.name if t.subject else "",
            "subject_code": t.subject.code if t.subject else "",
            "section": t.section,
            "learner_category": normalize_learner_category(getattr(t, "learner_category", "All"), allow_all=True),
            "duration_minutes": t.duration_minutes,
            "total_marks": t.total_marks,
            "passing_marks": t.passing_marks,
            "is_active": t.is_active,
            "questions_count": len(t.questions),
            "attempts_count": len(attempts),
            "average_score": avg_score,
            "created_at": t.created_at.strftime("%b %d, %Y")
        })
    return result

@router.post("/tests")
def create_online_test(
    data: TestCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not data.questions:
        raise HTTPException(status_code=400, detail="Add at least one MCQ question to publish a test.")

    sec = (data.section or "All").strip()
    if sec != "All":
        sec = sec.upper()
    lec = verify_lecturer_assignment(current_user, db, subject_id=data.subject_id, section=sec)
    target_cat = normalize_learner_category(data.learner_category, allow_all=True)

    computed_total = sum((q.marks or 2.0) for q in data.questions)
    new_test = OnlineTest(
        title=data.title.strip(),
        subject_id=data.subject_id,
        section=sec,
        learner_category=target_cat,
        created_by=lec.id,
        duration_minutes=data.duration_minutes,
        total_marks=computed_total if computed_total > 0 else data.total_marks,
        passing_marks=data.passing_marks,
        is_active=True,
        created_at=datetime.utcnow()
    )
    db.add(new_test)
    db.flush()

    for q in data.questions:
        db.add(TestQuestion(
            test_id=new_test.id,
            question_text=q.question_text.strip(),
            option_a=q.option_a.strip(),
            option_b=q.option_b.strip(),
            option_c=q.option_c.strip(),
            option_d=q.option_d.strip(),
            correct_option=q.correct_option.strip().upper(),
            explanation=q.explanation,
            marks=q.marks
        ))

    db.commit()
    cache.clear()
    return {"message": f"Online test published for {target_cat}.", "id": new_test.id, "learner_category": target_cat}

@router.delete("/tests/{test_id}")
def delete_lecturer_test(
    test_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    t = db.query(OnlineTest).filter(OnlineTest.id == test_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Test not found.")
    if current_user.role != "admin" and t.created_by != lec.id:
        raise HTTPException(status_code=403, detail="You can only delete tests you created.")
    db.delete(t)
    db.commit()
    cache.clear()
    return {"message": "Online test deleted successfully."}

# ----------------------------------------------------
# 8. LECTURER TEACHING TIMETABLE (MON-SAT)
# ----------------------------------------------------
@router.get("/timetable")
def get_lecturer_timetable(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_pairs = {(a.subject_id, a.section) for a in assignments}

    entries = db.query(Timetable).all()
    day_order = {"Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6}

    # Include lecturer's own assigned lectures/labs PLUS shared Break/Lunch slots once per day for grid alignment
    seen_breaks = set()
    teaching_entries = []
    for e in sorted(entries, key=lambda x: (day_order.get(x.day_of_week, 7), x.period_number or 1, x.start_time)):
        if (e.slot_type or "Lecture") in ["Break", "Lunch"]:
            key = (e.day_of_week, e.period_number, e.slot_type)
            if key not in seen_breaks:
                seen_breaks.add(key)
                teaching_entries.append({
                    "id": e.id,
                    "section": "All",
                    "day_of_week": e.day_of_week,
                    "period_number": e.period_number or 1,
                    "slot_type": e.slot_type,
                    "start_time": e.start_time,
                    "end_time": e.end_time,
                    "subject_id": None,
                    "subject_name": e.slot_type,
                    "subject_code": "",
                    "lecturer_name": "",
                    "room_number": e.room_number
                })
        elif (e.subject_id, e.section) in assigned_pairs or (lec.user and e.lecturer_name == lec.user.name):
            teaching_entries.append({
                "id": e.id,
                "section": e.section,
                "day_of_week": e.day_of_week,
                "period_number": e.period_number or 1,
                "slot_type": e.slot_type or "Lecture",
                "start_time": e.start_time,
                "end_time": e.end_time,
                "subject_id": e.subject_id,
                "subject_name": e.subject.name if e.subject else "",
                "subject_code": e.subject.code if e.subject else "",
                "lecturer_name": e.lecturer_name or "",
                "room_number": e.room_number
            })

    return {
        "lecturer_name": lec.user.name if lec.user else "Lecturer",
        "entries": teaching_entries
    }

# ----------------------------------------------------
# 9. SUBJECT-WISE ATTENDANCE MANAGEMENT
# ----------------------------------------------------
def _recalculate_student_attendance(student_ids: List[int], db: Session):
    for sid in student_ids:
        records = db.query(AttendanceRecord).filter(AttendanceRecord.student_id == sid).all()
        if records:
            attended = sum(1 for r in records if r.status in ["Present", "On Duty"])
            pct = round((attended / len(records)) * 100.0, 1)
            stu = db.query(Student).filter(Student.id == sid).first()
            if stu:
                stu.attendance = pct

@router.get("/attendance/roster")
def get_attendance_roster(
    subject_id: int,
    section: str,
    attendance_date: str,
    session_label: str = "Period 1",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    sec = section.strip().upper()
    if current_user.role != "admin":
        allowed = db.query(SubjectAssignment).filter(
            SubjectAssignment.lecturer_id == lec.id,
            SubjectAssignment.subject_id == subject_id,
            SubjectAssignment.section == sec
        ).first()
        if not allowed:
            raise HTTPException(status_code=403, detail="You are not assigned to mark attendance for this subject/section.")

    try:
        dt = date.fromisoformat(attendance_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")

    students = db.query(Student).filter(Student.section == sec).order_by(Student.usn).all()
    existing_session = db.query(AttendanceRecord).filter(
        AttendanceRecord.subject_id == subject_id,
        AttendanceRecord.section == sec,
        AttendanceRecord.attendance_date == dt,
        AttendanceRecord.session_label == session_label
    ).all()
    existing_map = {r.student_id: r for r in existing_session}

    # Pre-aggregate student subject attendance percentages
    stu_ids = [s.id for s in students]
    sub_records = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_id.in_(stu_ids),
        AttendanceRecord.subject_id == subject_id
    ).all() if stu_ids else []
    sub_stats: Dict[int, List[int]] = {}  # stu_id -> [attended, total]
    for r in sub_records:
        pair = sub_stats.setdefault(r.student_id, [0, 0])
        pair[1] += 1
        if r.status in ["Present", "On Duty"]:
            pair[0] += 1

    roster = []
    for s in students:
        att_pair = sub_stats.get(s.id, [0, 0])
        sub_pct = round((att_pair[0] / att_pair[1] * 100), 1) if att_pair[1] > 0 else 100.0
        ex = existing_map.get(s.id)
        roster.append({
            "student_id": s.id,
            "usn": s.usn,
            "name": s.name,
            "section": s.section,
            "status": ex.status if ex else "Present",
            "remarks": ex.remarks if ex else "",
            "subject_conducted": att_pair[1],
            "subject_attended": att_pair[0],
            "subject_percentage": sub_pct,
            "overall_attendance": s.attendance,
            "low_attendance_warning": sub_pct < 75.0 or (s.attendance or 0) < 75.0
        })

    return {
        "already_marked": len(existing_session) > 0,
        "marked_count": len(existing_session),
        "subject_id": subject_id,
        "section": sec,
        "attendance_date": dt.isoformat(),
        "session_label": session_label,
        "roster": roster
    }

@router.post("/attendance")
def mark_section_attendance(
    payload: AttendanceBatchMarkRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    sec = payload.section.strip().upper()
    if current_user.role != "admin":
        allowed = db.query(SubjectAssignment).filter(
            SubjectAssignment.lecturer_id == lec.id,
            SubjectAssignment.subject_id == payload.subject_id,
            SubjectAssignment.section == sec
        ).first()
        if not allowed:
            raise HTTPException(status_code=403, detail="You are not assigned to this subject and section.")

    try:
        dt = date.fromisoformat(payload.attendance_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")

    valid_statuses = {"Present", "Absent", "On Duty"}
    existing_records = db.query(AttendanceRecord).filter(
        AttendanceRecord.subject_id == payload.subject_id,
        AttendanceRecord.section == sec,
        AttendanceRecord.attendance_date == dt,
        AttendanceRecord.session_label == payload.session_label.strip()
    ).all()

    if existing_records and not payload.allow_update:
        raise HTTPException(
            status_code=409,
            detail=f"Duplicate attendance detected for Section {sec}, {dt.isoformat()} ({payload.session_label}). Enable update mode to modify existing session records."
        )

    existing_by_stu = {r.student_id: r for r in existing_records}
    affected_student_ids = []

    for item in payload.records:
        st_status = item.status.strip()
        if st_status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Invalid status '{st_status}'. Must be Present, Absent, or On Duty.")

        if item.student_id in existing_by_stu:
            rec = existing_by_stu[item.student_id]
            rec.status = st_status
            rec.remarks = item.remarks
            rec.lecturer_id = lec.id
            rec.updated_at = datetime.utcnow()
        else:
            db.add(AttendanceRecord(
                student_id=item.student_id,
                subject_id=payload.subject_id,
                lecturer_id=lec.id,
                section=sec,
                attendance_date=dt,
                session_label=payload.session_label.strip(),
                status=st_status,
                remarks=item.remarks
            ))
        affected_student_ids.append(item.student_id)

    db.flush()
    _recalculate_student_attendance(affected_student_ids, db)

    sub = db.query(Subject).filter(Subject.id == payload.subject_id).first()
    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Recorded Attendance",
        details=f"Marked {len(payload.records)} students in {sub.code if sub else ''} Section {sec} on {dt.isoformat()} ({payload.session_label})."
    ))
    db.commit()
    cache.clear()
    return {
        "success": True,
        "message": f"Attendance saved for {len(payload.records)} students in Section {sec}.",
        "updated": len(existing_records) > 0
    }

@router.get("/attendance")
def get_lecturer_attendance(
    subject_id: Optional[int] = Query(None),
    section: Optional[str] = Query(None),
    view: str = Query("monthly"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = get_lecturer_profile(current_user, db)
    assignments = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    assigned_pairs = {(a.subject_id, a.section) for a in assignments}
    assigned_sub_ids = list({a.subject_id for a in assignments})
    assigned_sections = list({a.section for a in assignments})

    if not assigned_pairs and current_user.role != "admin":
        return {"student_summary": [], "records": [], "low_attendance_students": []}

    query = db.query(AttendanceRecord)
    if current_user.role != "admin":
        query = query.filter(
            AttendanceRecord.subject_id.in_(assigned_sub_ids),
            AttendanceRecord.section.in_(assigned_sections)
        )
    if subject_id:
        query = query.filter(AttendanceRecord.subject_id == subject_id)
    if section and section != "All":
        query = query.filter(AttendanceRecord.section == section.upper())

    all_records = query.order_by(AttendanceRecord.attendance_date.desc(), AttendanceRecord.id.desc()).all()
    if current_user.role != "admin":
        all_records = [r for r in all_records if (r.subject_id, r.section) in assigned_pairs]

    # View filter for logs
    latest_date = all_records[0].attendance_date if all_records else date.today()
    filtered = all_records
    if view == "daily":
        filtered = [r for r in filtered if r.attendance_date == latest_date]
    elif view == "weekly":
        cutoff = date.today() - timedelta(days=7)
        filtered = [r for r in filtered if r.attendance_date >= cutoff]
    elif view == "monthly":
        cutoff = date.today() - timedelta(days=30)
        filtered = [r for r in filtered if r.attendance_date >= cutoff]

    # Aggregate student summary across matched records
    stu_map: Dict[int, Dict[str, Any]] = {}
    for r in all_records:
        if not r.student:
            continue
        entry = stu_map.setdefault(r.student_id, {
            "student_id": r.student_id,
            "usn": r.student.usn,
            "name": r.student.name,
            "section": r.student.section,
            "conducted": 0,
            "present": 0,
            "on_duty": 0,
            "absent": 0,
            "attended": 0,
            "missed": 0,
            "percentage": 0.0,
            "low_attendance_warning": False
        })
        entry["conducted"] += 1
        if r.status == "Present":
            entry["present"] += 1
            entry["attended"] += 1
        elif r.status == "On Duty":
            entry["on_duty"] += 1
            entry["attended"] += 1
        else:
            entry["absent"] += 1
            entry["missed"] += 1

    student_summary = []
    for item in stu_map.values():
        pct = round((item["attended"] / item["conducted"] * 100), 1) if item["conducted"] > 0 else 0.0
        item["percentage"] = pct
        item["low_attendance_warning"] = pct < 75.0
        student_summary.append(item)
    student_summary.sort(key=lambda x: (x["percentage"], x["usn"]))

    low_attendance = [s for s in student_summary if s["low_attendance_warning"]]

    return {
        "view": view,
        "total_records": len(filtered),
        "low_attendance_count": len(low_attendance),
        "student_summary": student_summary,
        "low_attendance_students": low_attendance,
        "records": [
            {
                "id": r.id,
                "student_id": r.student_id,
                "student_name": r.student.name if r.student else "",
                "usn": r.student.usn if r.student else "",
                "section": r.section,
                "subject_id": r.subject_id,
                "subject_name": r.subject.name if r.subject else "",
                "subject_code": r.subject.code if r.subject else "",
                "attendance_date": r.attendance_date.isoformat(),
                "session_label": r.session_label,
                "status": r.status,
                "remarks": r.remarks
            }
            for r in filtered[:200]
        ]
    }


# ----------------------------------------------------
# 10. STUDY TIMETABLES (PER CATEGORY, ASSIGNED SUBJECT & SECTION)
# ----------------------------------------------------
def _serialize_study_timetable(entry: StudyTimetable) -> Dict[str, Any]:
    mat = entry.material
    return {
        "id": entry.id,
        "lecturer_id": entry.lecturer_id,
        "lecturer_name": entry.lecturer.user.name if entry.lecturer and entry.lecturer.user else "Faculty",
        "subject_id": entry.subject_id,
        "subject_name": entry.subject.name if entry.subject else "",
        "subject_code": entry.subject.code if entry.subject else "",
        "section": entry.section,
        "learner_category": entry.learner_category,
        "day_of_week": entry.day_of_week,
        "time_slot": entry.time_slot,
        "topic": entry.topic,
        "activity": entry.activity,
        "material_id": entry.material_id,
        "material_title": mat.title if mat else None,
        "material_url": entry.material_url,
        "created_at": entry.created_at.isoformat() if entry.created_at else None,
    }


def _validate_study_category(cat: str) -> str:
    norm = normalize_learner_category(cat, allow_all=False)
    if norm not in LEARNER_CATEGORIES:
        raise HTTPException(status_code=400, detail="Learner category must be Slow Learner, Average Learner, or Fast Learner.")
    return norm


@router.get("/study-timetables")
def get_lecturer_study_timetables(
    subject_id: Optional[int] = Query(None),
    section: Optional[str] = Query(None),
    learner_category: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = verify_lecturer_assignment(current_user, db)
    if subject_id or (section and section != "All"):
        verify_lecturer_assignment(current_user, db, subject_id=subject_id, section=section)

    query = db.query(StudyTimetable)
    if current_user.role != "admin":
        assigns = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
        allowed_sub_ids = {a.subject_id for a in assigns}
        query = query.filter(StudyTimetable.lecturer_id == lec.id)
        if allowed_sub_ids:
            query = query.filter(StudyTimetable.subject_id.in_(allowed_sub_ids))

    if subject_id:
        query = query.filter(StudyTimetable.subject_id == subject_id)
    if section and section != "All":
        query = query.filter(StudyTimetable.section == section.strip().upper())
    if learner_category and learner_category != "All":
        query = query.filter(StudyTimetable.learner_category == normalize_learner_category(learner_category, allow_all=False))

    entries = query.order_by(StudyTimetable.subject_id, StudyTimetable.section, StudyTimetable.learner_category, StudyTimetable.id).all()
    return {"entries": [_serialize_study_timetable(e) for e in entries]}


@router.post("/study-timetables", status_code=status.HTTP_201_CREATED)
def create_lecturer_study_timetable(
    payload: StudyTimetableCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sec = payload.section.strip().upper()
    if sec not in ("A", "B", "C"):
        raise HTTPException(status_code=400, detail="Section must be A, B, or C.")
    lec = verify_lecturer_assignment(current_user, db, subject_id=payload.subject_id, section=sec)
    cat = _validate_study_category(payload.learner_category)

    if payload.material_id is not None:
        mat = db.query(StudyMaterial).filter(StudyMaterial.id == payload.material_id).first()
        if not mat:
            raise HTTPException(status_code=404, detail="Selected study material not found.")

    entry = StudyTimetable(
        lecturer_id=lec.id,
        subject_id=payload.subject_id,
        section=sec,
        learner_category=cat,
        day_of_week=payload.day_of_week.strip(),
        time_slot=payload.time_slot.strip(),
        topic=payload.topic.strip(),
        activity=payload.activity.strip(),
        material_id=payload.material_id,
        material_url=(payload.material_url or "").strip() or None,
    )
    db.add(entry)
    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Created Study Timetable Entry",
        details=f"Subject ID {payload.subject_id}, Sec {sec}, {cat}: {entry.topic}"
    ))
    db.commit()
    db.refresh(entry)
    return {"success": True, "entry": _serialize_study_timetable(entry)}


@router.put("/study-timetables/{entry_id}")
def update_lecturer_study_timetable(
    entry_id: int,
    payload: StudyTimetableUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    entry = db.query(StudyTimetable).filter(StudyTimetable.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Study timetable entry not found.")

    lec = verify_lecturer_assignment(current_user, db)
    if current_user.role != "admin" and entry.lecturer_id != lec.id:
        raise HTTPException(status_code=403, detail="You can only modify your own study timetable entries.")

    target_subject = payload.subject_id if payload.subject_id is not None else entry.subject_id
    target_section = payload.section.strip().upper() if payload.section is not None else entry.section
    if target_section not in ("A", "B", "C"):
        raise HTTPException(status_code=400, detail="Section must be A, B, or C.")
    verify_lecturer_assignment(current_user, db, subject_id=target_subject, section=target_section)

    entry.subject_id = target_subject
    entry.section = target_section
    if payload.learner_category is not None:
        entry.learner_category = _validate_study_category(payload.learner_category)
    if payload.day_of_week is not None:
        entry.day_of_week = payload.day_of_week.strip()
    if payload.time_slot is not None:
        entry.time_slot = payload.time_slot.strip()
    if payload.topic is not None:
        entry.topic = payload.topic.strip()
    if payload.activity is not None:
        entry.activity = payload.activity.strip()
    if payload.material_id is not None:
        mat = db.query(StudyMaterial).filter(StudyMaterial.id == payload.material_id).first()
        if not mat:
            raise HTTPException(status_code=404, detail="Selected study material not found.")
        entry.material_id = payload.material_id
    elif payload.material_id is None and "material_id" in getattr(payload, "model_fields_set", set()):
        entry.material_id = None
    if payload.material_url is not None:
        entry.material_url = payload.material_url.strip() or None
    entry.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(entry)
    return {"success": True, "entry": _serialize_study_timetable(entry)}


@router.delete("/study-timetables/{entry_id}")
def delete_lecturer_study_timetable(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    entry = db.query(StudyTimetable).filter(StudyTimetable.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Study timetable entry not found.")

    lec = verify_lecturer_assignment(current_user, db, subject_id=entry.subject_id, section=entry.section)
    if current_user.role != "admin" and entry.lecturer_id != lec.id:
        raise HTTPException(status_code=403, detail="You can only delete your own study timetable entries.")

    db.delete(entry)
    db.commit()
    return {"success": True, "message": "Study timetable entry deleted."}


# ----------------------------------------------------
# 11. CATEGORY-WISE ASSIGNMENTS & SUBMISSION GRADING
# ----------------------------------------------------
def _parse_assignment_due_date(raw: str) -> datetime:
    s = (raw or "").strip()
    if not s:
        raise HTTPException(status_code=400, detail="Due date is required.")
    try:
        if len(s) == 10:
            return datetime.strptime(s, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        if s.endswith("Z"):
            s = s[:-1]
        return datetime.fromisoformat(s)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid due date format. Use YYYY-MM-DD or ISO datetime.")


def _compute_assignment_roster(
    item: CategoryAssignment,
    lec: Lecturer,
    current_user: User,
    db: Session,
    all_students_cache: Optional[List[Student]] = None,
    subject_marks_cache: Optional[Dict[int, Dict[int, List[float]]]] = None,
    lecturer_assigns_cache: Optional[List[SubjectAssignment]] = None,
):
    """Computes Submitted vs Not Submitted students & Slow/Average/Fast breakdown for an assignment."""
    if item.section and item.section != "All":
        target_sections = [item.section.strip().upper()]
    elif current_user.role == "admin":
        target_sections = ["A", "B", "C"]
    else:
        assigns = (
            [a for a in lecturer_assigns_cache if a.subject_id == item.subject_id]
            if lecturer_assigns_cache is not None
            else db.query(SubjectAssignment).filter(
                SubjectAssignment.lecturer_id == lec.id,
                SubjectAssignment.subject_id == item.subject_id,
            ).all()
        )
        secs = {a.section for a in assigns}
        target_sections = ["A", "B", "C"] if ("All" in secs or not secs) else sorted(secs)

    if all_students_cache is not None:
        students = [s for s in all_students_cache if s.section in target_sections]
    else:
        students = (
            db.query(Student)
            .filter(Student.section.in_(target_sections))
            .order_by(Student.section, Student.usn)
            .all()
        )

    if subject_marks_cache is not None and item.subject_id in subject_marks_cache:
        marks_by_student = subject_marks_cache[item.subject_id]
    else:
        marks_rows = db.query(Mark.student_id, Mark.score).filter(Mark.subject_id == item.subject_id).all()
        marks_by_student: Dict[int, List[float]] = {}
        for m in marks_rows:
            marks_by_student.setdefault(m.student_id, []).append(float(m.score))
        if subject_marks_cache is not None:
            subject_marks_cache[item.subject_id] = marks_by_student

    subs_by_sid = {s.student_id: s for s in (item.submissions or [])}
    submitted_students = []
    not_submitted_students = []
    seen_sids = set()
    by_category = {
        cat: {"submitted": 0, "not_submitted": 0, "total": 0}
        for cat in LEARNER_CATEGORIES
    }

    for stu in students:
        scores = marks_by_student.get(stu.id, [])
        cat = classify_subject_learner(scores)
        avg = round(sum(scores) / len(scores), 1) if scores else None
        sub = subs_by_sid.get(stu.id)
        if item.learner_category != "All" and cat != item.learner_category and sub is None:
            continue

        seen_sids.add(stu.id)
        bucket = by_category.setdefault(cat, {"submitted": 0, "not_submitted": 0, "total": 0})
        bucket["total"] += 1
        if sub is not None:
            bucket["submitted"] += 1
            submitted_students.append({
                "id": sub.id,
                "student_id": stu.id,
                "student_name": stu.name,
                "usn": stu.usn,
                "section": stu.section,
                "learner_category": cat,
                "subject_average": avg,
                "submission_text": sub.submission_text,
                "file_url": sub.file_url,
                "file_type": sub.file_type,
                "marks": sub.marks,
                "remarks": sub.remarks,
                "status": sub.status,
                "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
                "graded_at": sub.graded_at.isoformat() if sub.graded_at else None,
            })
        else:
            bucket["not_submitted"] += 1
            not_submitted_students.append({
                "student_id": stu.id,
                "student_name": stu.name,
                "usn": stu.usn,
                "section": stu.section,
                "learner_category": cat,
                "subject_average": avg,
                "status": "Not Submitted",
            })

    # Include any submission from a student outside target_sections
    for sid, sub in subs_by_sid.items():
        if sid not in seen_sids and sub.student:
            stu = sub.student
            scores = marks_by_student.get(stu.id, [])
            cat = classify_subject_learner(scores)
            avg = round(sum(scores) / len(scores), 1) if scores else None
            bucket = by_category.setdefault(cat, {"submitted": 0, "not_submitted": 0, "total": 0})
            bucket["total"] += 1
            bucket["submitted"] += 1
            submitted_students.append({
                "id": sub.id,
                "student_id": stu.id,
                "student_name": stu.name,
                "usn": stu.usn,
                "section": stu.section,
                "learner_category": cat,
                "subject_average": avg,
                "submission_text": sub.submission_text,
                "file_url": sub.file_url,
                "file_type": sub.file_type,
                "marks": sub.marks,
                "remarks": sub.remarks,
                "status": sub.status,
                "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
                "graded_at": sub.graded_at.isoformat() if sub.graded_at else None,
            })

    submitted_students.sort(key=lambda x: x.get("submitted_at") or "", reverse=True)
    return {
        "submitted_students": submitted_students,
        "not_submitted_students": not_submitted_students,
        "by_category": by_category,
        "summary": {
            "total_students": len(submitted_students) + len(not_submitted_students),
            "submitted_count": len(submitted_students),
            "not_submitted_count": len(not_submitted_students),
            "graded_count": sum(1 for s in submitted_students if s.get("status") == "Graded"),
            "by_category": by_category,
        },
    }


@router.get("/assignments")
def get_lecturer_assignments(
    subject_id: Optional[int] = Query(None),
    learner_category: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lec = verify_lecturer_assignment(current_user, db)
    assigns = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    query = db.query(CategoryAssignment)
    if current_user.role != "admin":
        sub_ids = {a.subject_id for a in assigns}
        query = query.filter(CategoryAssignment.lecturer_id == lec.id)
        if sub_ids:
            query = query.filter(CategoryAssignment.subject_id.in_(sub_ids))

    if subject_id:
        query = query.filter(CategoryAssignment.subject_id == subject_id)
    if learner_category and learner_category != "Everything":
        query = query.filter(CategoryAssignment.learner_category == normalize_learner_category(learner_category, allow_all=True))

    assignments = query.order_by(CategoryAssignment.created_at.desc()).all()
    all_students_cache = db.query(Student).order_by(Student.section, Student.usn).all()
    subject_marks_cache: Dict[int, Dict[int, List[float]]] = {}

    items = []
    for a in assignments:
        roster = _compute_assignment_roster(
            a, lec, current_user, db,
            all_students_cache=all_students_cache,
            subject_marks_cache=subject_marks_cache,
            lecturer_assigns_cache=assigns,
        )
        summary = roster["summary"]
        items.append({
            "id": a.id,
            "title": a.title,
            "subject_id": a.subject_id,
            "subject_name": a.subject.name if a.subject else "",
            "subject_code": a.subject.code if a.subject else "",
            "section": a.section,
            "learner_category": a.learner_category,
            "questions": a.questions,
            "max_marks": a.max_marks,
            "due_date": a.due_date.isoformat() if a.due_date else None,
            "created_at": a.created_at.isoformat() if a.created_at else None,
            "submissions_count": summary["submitted_count"],
            "not_submitted_count": summary["not_submitted_count"],
            "target_students_count": summary["total_students"],
            "graded_count": summary["graded_count"],
            "category_breakdown": summary["by_category"],
        })
    return {"assignments": items}


@router.get("/assignments/tracker")
def get_assignments_submission_tracker(
    subject_id: Optional[int] = Query(None),
    section: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Lists every submitted and non-submitted student across all three
    Slow Learner, Average Learner, and Fast Learner assignment portals.
    """
    lec = verify_lecturer_assignment(current_user, db)
    assigns = db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).all()
    query = db.query(CategoryAssignment)
    if current_user.role != "admin":
        sub_ids = {a.subject_id for a in assigns}
        query = query.filter(CategoryAssignment.lecturer_id == lec.id)
        if sub_ids:
            query = query.filter(CategoryAssignment.subject_id.in_(sub_ids))

    if subject_id:
        query = query.filter(CategoryAssignment.subject_id == subject_id)
    if section and section != "All":
        sec_clean = section.strip().upper()
        query = query.filter(CategoryAssignment.section.in_(["All", sec_clean]))

    assignments = query.order_by(CategoryAssignment.created_at.desc()).all()
    all_students_cache = db.query(Student).order_by(Student.section, Student.usn).all()
    subject_marks_cache: Dict[int, Dict[int, List[float]]] = {}

    portals: Dict[str, Dict[str, Any]] = {
        cat: {
            "category": cat,
            "submitted": [],
            "not_submitted": [],
            "submitted_count": 0,
            "not_submitted_count": 0,
            "graded_count": 0,
            "assignments_count": 0,
        }
        for cat in LEARNER_CATEGORIES
    }

    for a in assignments:
        roster = _compute_assignment_roster(
            a, lec, current_user, db,
            all_students_cache=all_students_cache,
            subject_marks_cache=subject_marks_cache,
            lecturer_assigns_cache=assigns,
        )
        sec_filter = section.strip().upper() if (section and section != "All") else None

        if a.learner_category in portals:
            portals[a.learner_category]["assignments_count"] += 1
        elif a.learner_category == "All":
            for cat in LEARNER_CATEGORIES:
                portals[cat]["assignments_count"] += 1

        common_meta = {
            "assignment_id": a.id,
            "assignment_title": a.title,
            "assignment_category": a.learner_category,
            "subject_id": a.subject_id,
            "subject_name": a.subject.name if a.subject else "",
            "subject_code": a.subject.code if a.subject else "",
            "max_marks": a.max_marks,
            "due_date": a.due_date.isoformat() if a.due_date else None,
        }

        for row in roster["submitted_students"]:
            if sec_filter and row["section"] != sec_filter:
                continue
            cat_key = row["learner_category"] if row["learner_category"] in portals else "Average Learner"
            portals[cat_key]["submitted"].append({**common_meta, **row, "submission_id": row["id"]})

        for row in roster["not_submitted_students"]:
            if sec_filter and row["section"] != sec_filter:
                continue
            cat_key = row["learner_category"] if row["learner_category"] in portals else "Average Learner"
            portals[cat_key]["not_submitted"].append({**common_meta, **row})

    for cat, pdata in portals.items():
        pdata["submitted_count"] = len(pdata["submitted"])
        pdata["not_submitted_count"] = len(pdata["not_submitted"])
        pdata["graded_count"] = sum(1 for r in pdata["submitted"] if r.get("status") == "Graded")

    return {"portals": portals}


@router.post("/assignments", status_code=status.HTTP_201_CREATED)
def create_lecturer_assignment(
    payload: CategoryAssignmentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sec = (payload.section or "All").strip()
    if sec != "All":
        sec = sec.upper()
        if sec not in ("A", "B", "C"):
            raise HTTPException(status_code=400, detail="Section must be A, B, C, or All.")

    lec = verify_lecturer_assignment(current_user, db, subject_id=payload.subject_id, section=sec)
    cat = normalize_learner_category(payload.learner_category, allow_all=True)
    due_dt = _parse_assignment_due_date(payload.due_date)
    if payload.max_marks <= 0:
        raise HTTPException(status_code=400, detail="Maximum marks must be positive.")

    item = CategoryAssignment(
        lecturer_id=lec.id,
        subject_id=payload.subject_id,
        section=sec,
        learner_category=cat,
        title=payload.title.strip(),
        questions=payload.questions.strip(),
        max_marks=payload.max_marks,
        due_date=due_dt,
    )
    db.add(item)
    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Created Category Assignment",
        details=f"'{item.title}' for {cat} (Sec {sec})"
    ))
    db.commit()
    db.refresh(item)
    return {
        "success": True,
        "assignment": {
            "id": item.id,
            "title": item.title,
            "subject_id": item.subject_id,
            "subject_name": item.subject.name if item.subject else "",
            "subject_code": item.subject.code if item.subject else "",
            "section": item.section,
            "learner_category": item.learner_category,
            "questions": item.questions,
            "max_marks": item.max_marks,
            "due_date": item.due_date.isoformat(),
        }
    }


@router.delete("/assignments/{assignment_id}")
def delete_lecturer_assignment(
    assignment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(CategoryAssignment).filter(CategoryAssignment.id == assignment_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    lec = verify_lecturer_assignment(current_user, db, subject_id=item.subject_id, section=item.section)
    if current_user.role != "admin" and item.lecturer_id != lec.id:
        raise HTTPException(status_code=403, detail="You can only delete assignments you created.")
    db.delete(item)
    db.commit()
    return {"success": True, "message": "Assignment deleted."}


@router.get("/assignments/{assignment_id}/submissions")
def get_assignment_submissions(
    assignment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(CategoryAssignment).filter(CategoryAssignment.id == assignment_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    lec = verify_lecturer_assignment(current_user, db, subject_id=item.subject_id, section=item.section)
    if current_user.role != "admin" and item.lecturer_id != lec.id:
        raise HTTPException(status_code=403, detail="Access denied for this assignment's submissions.")

    roster = _compute_assignment_roster(item, lec, current_user, db)
    return {
        "assignment": {
            "id": item.id,
            "title": item.title,
            "subject_name": item.subject.name if item.subject else "",
            "subject_code": item.subject.code if item.subject else "",
            "section": item.section,
            "learner_category": item.learner_category,
            "max_marks": item.max_marks,
            "due_date": item.due_date.isoformat() if item.due_date else None,
        },
        "summary": roster["summary"],
        "submissions": roster["submitted_students"],
        "submitted_students": roster["submitted_students"],
        "not_submitted_students": roster["not_submitted_students"],
    }


@router.put("/assignments/submissions/{submission_id}/grade")
def grade_assignment_submission(
    submission_id: int,
    payload: AssignmentGradeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sub = db.query(AssignmentSubmission).filter(AssignmentSubmission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")
    item = sub.assignment
    if not item:
        raise HTTPException(status_code=404, detail="Parent assignment not found.")
    lec = verify_lecturer_assignment(current_user, db, subject_id=item.subject_id, section=item.section)
    if current_user.role != "admin" and item.lecturer_id != lec.id:
        raise HTTPException(status_code=403, detail="You can only grade submissions for your own assignments.")

    if payload.marks < 0 or payload.marks > (item.max_marks or 20.0):
        raise HTTPException(
            status_code=400,
            detail=f"Marks must be between 0 and {item.max_marks}."
        )

    sub.marks = round(float(payload.marks), 2)
    sub.remarks = (payload.remarks or "").strip() or None
    sub.status = "Graded"
    sub.graded_by = lec.id
    sub.graded_at = datetime.utcnow()
    db.commit()
    db.refresh(sub)

    return {
        "success": True,
        "submission": {
            "id": sub.id,
            "marks": sub.marks,
            "remarks": sub.remarks,
            "status": sub.status,
            "graded_at": sub.graded_at.isoformat(),
        }
    }

