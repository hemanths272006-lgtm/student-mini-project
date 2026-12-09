import os
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from cache import cache
from models import (
    User, Lecturer, SubjectAssignment, Student, Subject, Assessment, Mark,
    StudyProof, Doubt, DoubtReply, StudyMaterial, PreviousYearPaper,
    Timetable, AttendanceRecord, OnlineTest, StudentTestAttempt, ActivityLog
)
from schemas import (
    LecturerCreateRequest, LecturerUpdateRequest, LecturerVerifyRequest,
    StudyMaterialCreateRequest, StudyMaterialUpdateRequest, PreviousYearPaperCreate,
    DoubtReplyRequest, TimetableSlotCreate, TimetableSlotUpdate, AttendanceBatchMarkRequest
)
from auth import require_roles, hash_password
from analysis import (
    classify_learner, calculate_learning_trend, compute_student_metrics,
    batch_compute_students_metrics
)
from material_utils import get_file_metadata

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin Portal"],
    dependencies=[Depends(require_roles(["admin"]))]
)

# Helper for student calculated data
def get_student_metrics(student: Student, db: Session):
    marks_query = (
        db.query(Mark.score, Subject.name.label("subject_name"), Assessment.name.label("assessment_name"))
        .join(Subject, Mark.subject_id == Subject.id)
        .join(Assessment, Mark.assessment_id == Assessment.id)
        .filter(Mark.student_id == student.id)
        .all()
    )
    marks_list = [{"subject_name": m.subject_name, "assessment_name": m.assessment_name, "score": m.score} for m in marks_query]
    return compute_student_metrics(marks_list, student.attendance)

# ----------------------------------------------------
# 1. ADMIN DASHBOARD
# ----------------------------------------------------
@router.get("/dashboard")
def get_admin_dashboard(db: Session = Depends(get_db)):
    cached_dash = cache.get("admin_dashboard")
    if cached_dash:
        return cached_dash

    students = db.query(Student).all()
    lecturers = db.query(Lecturer).all()
    subjects = db.query(Subject).all()

    total_students = len(students)
    total_lecturers = len(lecturers)
    total_subjects = len(subjects)
    total_sections = 3

    # Calculate student metrics using high-performance batch query (1 round-trip instead of 360)
    metrics_map = batch_compute_students_metrics(students, db)
    all_student_metrics = [metrics_map[s.id] for s in students if s.id in metrics_map]

    fast_count = sum(1 for m in all_student_metrics if m["category"] == "Fast Learner")
    avg_count = sum(1 for m in all_student_metrics if m["category"] == "Average Learner")
    slow_count = sum(1 for m in all_student_metrics if m["category"] == "Slow Learner")

    improving_count = sum(1 for m in all_student_metrics if m["trend"] == "Improving")
    declining_count = sum(1 for m in all_student_metrics if m["trend"] == "Declining")
    consistent_count = sum(1 for m in all_student_metrics if m["trend"] == "Consistent")

    overall_avg = round(sum(m["overall_average"] for m in all_student_metrics) / total_students, 2) if total_students else 0.0
    avg_attendance = round(sum(s.attendance for s in students) / total_students, 1) if total_students else 0.0

    # Verification counts
    pending_lecturer_verifications = db.query(Lecturer).filter(Lecturer.is_verified == False).count()
    pending_proof_verifications = db.query(StudyProof).filter(StudyProof.status == "Pending").count()
    pending_doubts = db.query(Doubt).filter(Doubt.status == "Pending").count()

    # Recent activities
    recent_activities = (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )

    # Section comparisons
    section_performance = []
    for sec in ["A", "B", "C"]:
        sec_students = [s for s in students if s.section == sec]
        sec_total = len(sec_students)
        if sec_total > 0:
            sec_metrics = [metrics_map[s.id] for s in sec_students if s.id in metrics_map]
            sec_avg = round(sum(m["overall_average"] for m in sec_metrics) / sec_total, 2)
            sec_att = round(sum(s.attendance for s in sec_students) / sec_total, 1)
            section_performance.append({
                "section": f"Section {sec}",
                "total": sec_total,
                "average": sec_avg,
                "fast_count": sum(1 for m in sec_metrics if m["category"] == "Fast Learner"),
                "avg_count": sum(1 for m in sec_metrics if m["category"] == "Average Learner"),
                "slow_count": sum(1 for m in sec_metrics if m["category"] == "Slow Learner"),
                "attendance": sec_att
            })

    # Subject performance
    subject_performance = []
    for subj in subjects:
        scores = [m.score for m in db.query(Mark.score).filter(Mark.subject_id == subj.id).all()]
        if scores:
            subject_performance.append({
                "subject": subj.name,
                "average": round(sum(scores) / len(scores), 2),
                "highest": round(max(scores), 1),
                "lowest": round(min(scores), 1)
            })

    kpi_data = {
        "total_students": total_students,
        "total_lecturers": total_lecturers,
        "total_subjects": total_subjects,
        "total_sections": total_sections,
        "fast_learners": fast_count,
        "average_learners": avg_count,
        "slow_learners": slow_count,
        "overall_average": overall_avg,
        "average_attendance": avg_attendance,
        "improving_count": improving_count,
        "declining_count": declining_count,
        "consistent_count": consistent_count,
        "pending_lecturer_verifications": pending_lecturer_verifications,
        "pending_proof_verifications": pending_proof_verifications,
        "pending_study_proofs": pending_proof_verifications,
        "pending_doubts": pending_doubts,
    }

    learner_dist = [
        {"name": "Fast Learner", "count": fast_count, "color": "#10B981", "percentage": round(fast_count / total_students * 100, 1) if total_students else 0},
        {"name": "Average Learner", "count": avg_count, "color": "#3B82F6", "percentage": round(avg_count / total_students * 100, 1) if total_students else 0},
        {"name": "Slow Learner", "count": slow_count, "color": "#EF4444", "percentage": round(slow_count / total_students * 100, 1) if total_students else 0},
    ]

    sec_averages = [
        {"section": f"Section {s['section']}", "average": s["average"], "attendance": s["attendance"]}
        for s in section_performance
    ]

    res = {
        "kpi": kpi_data,
        "kpis": kpi_data,
        "learner_distribution": learner_dist,
        "section_averages": sec_averages,
        "charts": {
            "learner_distribution": learner_dist,
            "section_comparison": section_performance,
            "subject_performance": subject_performance,
            "trend_distribution": {
                "Improving": improving_count,
                "Consistent": consistent_count,
                "Declining": declining_count
            }
        },
        "recent_activities": [
            {
                "id": a.id,
                "user_name": a.user_name,
                "action": a.action,
                "details": a.details,
                "time": a.created_at.strftime("%b %d, %H:%M"),
                "created_at": a.created_at.isoformat()
            }
            for a in recent_activities
        ]
    }
    cache.set("admin_dashboard", res, ttl=180)
    return res

# ----------------------------------------------------
# 2. LECTURER MANAGEMENT
# ----------------------------------------------------
@router.get("/lecturers")
def get_all_lecturers(db: Session = Depends(get_db)):
    lecturers = db.query(Lecturer).all()
    result = []
    for lec in lecturers:
        assignments = (
            db.query(SubjectAssignment, Subject.name.label("subject_name"), Subject.code.label("subject_code"))
            .join(Subject, SubjectAssignment.subject_id == Subject.id)
            .filter(SubjectAssignment.lecturer_id == lec.id)
            .all()
        )
        # Check lecturer review activity
        proofs_reviewed = db.query(StudyProof).filter(StudyProof.verified_by == lec.id).count()
        doubts_answered = db.query(DoubtReply).filter(DoubtReply.user_id == lec.user_id).count()
        tests_created = db.query(OnlineTest).filter(OnlineTest.created_by == lec.id).count()

        result.append({
            "id": lec.id,
            "user_id": lec.user_id,
            "name": lec.user.name,
            "email": lec.user.email,
            "picture": lec.user.picture,
            "employee_id": lec.employee_id,
            "department": lec.department,
            "qualification": lec.qualification,
            "phone": lec.phone,
            "is_verified": lec.is_verified,
            "is_active": lec.is_active,
            "assignments": [
                {
                    "subject_id": a.SubjectAssignment.subject_id,
                    "subject_name": a.subject_name,
                    "subject_code": a.subject_code,
                    "section": a.SubjectAssignment.section
                }
                for a in assignments
            ],
            "activity": {
                "proofs_reviewed": proofs_reviewed,
                "doubts_answered": doubts_answered,
                "tests_created": tests_created
            }
        })
    return result

@router.get("/lecturers/{id}")
def get_lecturer_detail(id: int, db: Session = Depends(get_db)):
    lec = db.query(Lecturer).filter(Lecturer.id == id).first()
    if not lec:
        raise HTTPException(status_code=404, detail="Lecturer not found.")

    assignments = (
        db.query(SubjectAssignment, Subject.name.label("subject_name"), Subject.code.label("subject_code"))
        .join(Subject, SubjectAssignment.subject_id == Subject.id)
        .filter(SubjectAssignment.lecturer_id == lec.id)
        .all()
    )
    assigned_pairs = {(a.SubjectAssignment.subject_id, a.SubjectAssignment.section) for a in assignments}
    assigned_sections = sorted(list({a.SubjectAssignment.section for a in assignments}))
    assigned_students_count = db.query(Student).filter(Student.section.in_(assigned_sections)).count() if assigned_sections else 0
    tests_created = db.query(OnlineTest).filter(OnlineTest.created_by == lec.id).count()
    materials_uploaded = db.query(StudyMaterial).filter(StudyMaterial.uploaded_by == lec.user_id).count()
    proofs_reviewed = db.query(StudyProof).filter(StudyProof.verified_by == lec.id).count()
    attendance_sessions = db.query(AttendanceRecord).filter(AttendanceRecord.lecturer_id == lec.id).count()

    # Lecturer's timetable entries
    day_order = {"Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6}
    tt_rows = [
        e for e in db.query(Timetable).all()
        if (e.subject_id, e.section) in assigned_pairs or (lec.user and e.lecturer_name == lec.user.name)
    ]
    tt_rows.sort(key=lambda x: (day_order.get(x.day_of_week, 7), x.period_number or 1))

    return {
        "id": lec.id,
        "user_id": lec.user_id,
        "name": lec.user.name,
        "email": lec.user.email,
        "picture": lec.user.picture,
        "employee_id": lec.employee_id,
        "department": lec.department,
        "qualification": lec.qualification,
        "phone": lec.phone,
        "is_verified": lec.is_verified,
        "is_active": lec.is_active,
        "assignments": [
            {
                "subject_id": a.SubjectAssignment.subject_id,
                "subject_name": a.subject_name,
                "subject_code": a.subject_code,
                "section": a.SubjectAssignment.section
            }
            for a in assignments
        ],
        "stats": {
            "assigned_students": assigned_students_count,
            "assigned_sections": assigned_sections,
            "tests_created": tests_created,
            "materials_uploaded": materials_uploaded,
            "proofs_reviewed": proofs_reviewed,
            "attendance_records_marked": attendance_sessions
        },
        "timetable": [
            {
                "id": t.id,
                "section": t.section,
                "day_of_week": t.day_of_week,
                "period_number": t.period_number or 1,
                "start_time": t.start_time,
                "end_time": t.end_time,
                "subject_name": t.subject.name if t.subject else "",
                "subject_code": t.subject.code if t.subject else "",
                "room_number": t.room_number
            }
            for t in tt_rows
        ]
    }

@router.post("/lecturers")
def create_lecturer(data: LecturerCreateRequest, db: Session = Depends(get_db)):
    # Check email uniqueness
    existing_user = db.query(User).filter(User.email == data.email.strip().lower()).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="User with this email already exists.")

    user = User(
        email=data.email.strip().lower(),
        name=data.name.strip(),
        role="lecturer",
        password_hash=hash_password("lecturer123"),
        is_active=True,
        created_at=datetime.utcnow()
    )
    db.add(user)
    db.flush()

    lec = Lecturer(
        user_id=user.id,
        employee_id=data.employee_id.strip().upper(),
        department=data.department.strip(),
        qualification=data.qualification.strip(),
        phone=data.phone,
        is_verified=True,
        is_active=True,
        created_at=datetime.utcnow()
    )
    db.add(lec)
    db.flush()

    sub_map = {s.name.lower(): s.id for s in db.query(Subject).all()}
    for asgn in data.assignments:
        s_id = sub_map.get(asgn.subject_name.lower())
        if s_id:
            db.add(SubjectAssignment(
                lecturer_id=lec.id,
                subject_id=s_id,
                section=asgn.section.upper()
            ))

    db.add(ActivityLog(
        user_name="Admin",
        action="Added Lecturer",
        details=f"Registered lecturer {data.name} ({data.employee_id})."
    ))

    db.commit()
    return {"message": f"Lecturer '{data.name}' registered successfully.", "id": lec.id}

@router.put("/lecturers/{id}")
def update_lecturer(id: int, data: LecturerUpdateRequest, db: Session = Depends(get_db)):
    lec = db.query(Lecturer).filter(Lecturer.id == id).first()
    if not lec:
        raise HTTPException(status_code=404, detail="Lecturer not found.")

    if data.name:
        lec.user.name = data.name.strip()
    if data.department:
        lec.department = data.department.strip()
    if data.qualification:
        lec.qualification = data.qualification.strip()
    if data.phone is not None:
        lec.phone = data.phone
    if data.is_active is not None:
        lec.is_active = data.is_active
        lec.user.is_active = data.is_active

    if data.assignments is not None:
        # Re-assign
        db.query(SubjectAssignment).filter(SubjectAssignment.lecturer_id == lec.id).delete()
        sub_map = {s.name.lower(): s.id for s in db.query(Subject).all()}
        for asgn in data.assignments:
            s_id = sub_map.get(asgn.subject_name.lower())
            if s_id:
                db.add(SubjectAssignment(
                    lecturer_id=lec.id,
                    subject_id=s_id,
                    section=asgn.section.upper()
                ))

    db.commit()
    return {"message": "Lecturer details updated successfully."}

@router.post("/lecturers/{id}/verify")
@router.put("/lecturers/{id}/verify")
def verify_lecturer(id: int, req: LecturerVerifyRequest, db: Session = Depends(get_db)):
    lec = db.query(Lecturer).filter(Lecturer.id == id).first()
    if not lec:
        raise HTTPException(status_code=404, detail="Lecturer not found.")

    lec_name = lec.user.name if (lec.user and lec.user.name) else f"Employee {lec.employee_id}"
    if req.action in ["approve", "verify"]:
        lec.is_verified = True
        db.add(ActivityLog(
            user_name="Admin",
            action="Approved Lecturer",
            details=f"Approved verification for {lec_name}."
        ))
        msg = f"Verification approved for {lec_name}."
    else:
        lec.is_verified = False
        db.add(ActivityLog(
            user_name="Admin",
            action="Revoked Lecturer Verification",
            details=f"Revoked verification for {lec_name}."
        ))
        msg = f"Verification revoked for {lec_name}."

    db.commit()
    return {"message": msg, "is_verified": lec.is_verified}

@router.delete("/lecturers/{id}")
def delete_lecturer(id: int, db: Session = Depends(get_db)):
    lec = db.query(Lecturer).filter(Lecturer.id == id).first()
    if not lec:
        raise HTTPException(status_code=404, detail="Lecturer not found.")

    user = lec.user
    db.delete(lec)
    if user:
        db.delete(user)
    db.commit()
    return {"message": "Lecturer deleted successfully."}

# ----------------------------------------------------
# 3. SECTION MANAGEMENT
# ----------------------------------------------------
@router.get("/sections/{sec}")
def get_section_details(sec: str, db: Session = Depends(get_db)):
    section_code = sec.strip().upper()
    if section_code not in ["A", "B", "C"]:
        raise HTTPException(status_code=400, detail="Section must be A, B, or C.")

    cache_key = f"admin_section_{section_code}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    students = db.query(Student).filter(Student.section == section_code).all()
    total = len(students)

    metrics_map = batch_compute_students_metrics(students, db)
    all_data = []
    for s in students:
        metrics = metrics_map.get(s.id, {})
        all_data.append({
            "id": s.id,
            "student_id": s.student_id,
            "usn": s.usn,
            "name": s.name,
            "section": s.section,
            "attendance": s.attendance,
            "overall_average": metrics.get("overall_average", 0.0),
            "category": metrics.get("category", "Average Learner"),
            "trend": metrics.get("trend", "Consistent"),
            "highest_subject": metrics.get("highest_subject", ""),
            "lowest_subject": metrics.get("lowest_subject", ""),
            "subject_averages": metrics.get("subject_averages", {})
        })

    avg_score = round(sum(d["overall_average"] for d in all_data) / total, 2) if total else 0.0
    avg_att = round(sum(d["attendance"] for d in all_data) / total, 1) if total else 0.0

    fast_count = sum(1 for d in all_data if d["category"] == "Fast Learner")
    avg_count = sum(1 for d in all_data if d["category"] == "Average Learner")
    slow_count = sum(1 for d in all_data if d["category"] == "Slow Learner")

    res = {
        "section": f"Section {section_code}",
        "total_students": total,
        "average_score": avg_score,
        "average_attendance": avg_att,
        "fast_learners": fast_count,
        "average_learners": avg_count,
        "slow_learners": slow_count,
        "students": all_data
    }
    cache.set(cache_key, res, ttl=180)
    return res

# ----------------------------------------------------
# 4. DOUBT MANAGEMENT (ADMIN VIEW & MODERATION)
# ----------------------------------------------------
@router.get("/doubts")
def get_admin_doubts(
    section: Optional[str] = Query(None),
    subject_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Doubt)
    if section and section != "All":
        query = query.filter(Doubt.section == section.upper())
    if subject_id:
        query = query.filter(Doubt.subject_id == subject_id)
    if status and status != "All":
        query = query.filter(Doubt.status == status)

    doubts = query.order_by(Doubt.created_at.desc()).all()
    result = []
    for d in doubts:
        replies_list = [
            {
                "id": r.id,
                "user_name": r.user.name if (r.user and r.user.name) else "Faculty/Admin",
                "user_role": r.user.role if (r.user and r.user.role) else "Admin",
                "message": r.message,
                "file_url": r.file_url,
                "created_at": r.created_at.isoformat()
            }
            for r in d.replies
        ]
        result.append({
            "id": d.id,
            "student_name": d.student.name if (d.student and d.student.name) else "Student",
            "usn": d.student.usn if (d.student and d.student.usn) else "",
            "section": d.section,
            "subject_name": d.subject.name if (d.subject and d.subject.name) else "",
            "title": d.title,
            "description": d.description,
            "file_url": d.file_url,
            "status": d.status,
            "replies": replies_list,
            "replies_count": len(replies_list),
            "created_at": d.created_at.isoformat()
        })
    return result

@router.post("/doubts/{id}/reply")
def reply_admin_doubt(id: int, req: DoubtReplyRequest, db: Session = Depends(get_db)):
    d = db.query(Doubt).filter(Doubt.id == id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Doubt not found.")

    admin_user = db.query(User).filter(User.role == "admin").first()
    u_id = admin_user.id if admin_user else 1

    reply = DoubtReply(
        doubt_id=d.id,
        user_id=u_id,
        message=req.message,
        file_url=req.file_url,
        created_at=datetime.utcnow()
    )
    db.add(reply)
    if req.mark_resolved:
        d.status = "Resolved"
    else:
        d.status = "Answered"
    db.commit()
    return {"message": "Response submitted successfully."}

@router.delete("/doubts/{id}")
def delete_doubt(id: int, db: Session = Depends(get_db)):
    d = db.query(Doubt).filter(Doubt.id == id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Doubt not found.")
    db.delete(d)
    db.commit()
    return {"message": "Doubt removed successfully."}

# ----------------------------------------------------
# 5. ACADEMIC MATERIALS & PREVIOUS PAPERS
# ----------------------------------------------------
@router.get("/materials")
def get_all_materials(db: Session = Depends(get_db)):
    materials = db.query(StudyMaterial).order_by(StudyMaterial.created_at.desc()).all()
    papers = db.query(PreviousYearPaper).order_by(PreviousYearPaper.created_at.desc()).all()

    return {
        "study_materials": [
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
                "uploaded_by": m.uploader.name if m.uploader else "Faculty",
                "created_at": m.created_at.strftime("%b %d, %Y"),
                **get_file_metadata(m.file_url, getattr(m, "original_filename", None))
            }
            for m in materials
        ],
        "previous_year_papers": [
            {
                "id": p.id,
                "title": p.title,
                "subject_id": p.subject_id,
                "subject_name": p.subject.name if p.subject else "",
                "subject_code": p.subject.code if p.subject else "",
                "semester": p.semester,
                "academic_year": p.academic_year,
                "file_url": p.file_url,
                "created_at": p.created_at.strftime("%b %d, %Y"),
                **get_file_metadata(p.file_url)
            }
            for p in papers
        ]
    }

@router.post("/materials")
def create_material(data: StudyMaterialCreateRequest, db: Session = Depends(get_db)):
    mat = StudyMaterial(
        title=data.title.strip(),
        subject_id=data.subject_id,
        section=data.section,
        learner_category=data.learner_category,
        material_type=data.material_type,
        module=(data.module or "General").strip(),
        file_url=data.file_url,
        description=data.description,
        created_at=datetime.utcnow()
    )
    db.add(mat)
    db.commit()
    cache.clear()
    return {"message": "Study material published successfully.", "id": mat.id}

@router.put("/materials/{id}")
def update_material(id: int, data: StudyMaterialUpdateRequest, db: Session = Depends(get_db)):
    mat = db.query(StudyMaterial).filter(StudyMaterial.id == id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Material not found.")
    for field in ("title", "subject_id", "section", "learner_category", "material_type", "module", "file_url", "description"):
        val = getattr(data, field)
        if val is not None:
            setattr(mat, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    cache.clear()
    return {"message": "Study material updated successfully.", "id": mat.id}

@router.delete("/materials/{id}")
def delete_material(id: int, db: Session = Depends(get_db)):
    mat = db.query(StudyMaterial).filter(StudyMaterial.id == id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Material not found.")
    db.delete(mat)
    db.commit()
    cache.clear()
    return {"message": "Study material deleted successfully."}

# ----------------------------------------------------
# 6. ADMIN TIMETABLE MANAGEMENT (MON-SAT)
# ----------------------------------------------------
@router.get("/timetable")
def get_admin_timetable(section: Optional[str] = Query(None), db: Session = Depends(get_db)):
    query = db.query(Timetable)
    if section and section != "All":
        query = query.filter(Timetable.section == section.upper())
    entries = query.all()
    day_order = {"Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6}
    entries.sort(key=lambda x: (x.section, day_order.get(x.day_of_week, 7), x.period_number or 1, x.start_time))

    return {
        "section": section or "All",
        "entries": [
            {
                "id": e.id,
                "section": e.section,
                "day_of_week": e.day_of_week,
                "period_number": e.period_number or 1,
                "slot_type": e.slot_type or "Lecture",
                "start_time": e.start_time,
                "end_time": e.end_time,
                "subject_id": e.subject_id,
                "subject_name": e.subject.name if e.subject else (e.slot_type or "Break"),
                "subject_code": e.subject.code if e.subject else "",
                "lecturer_name": e.lecturer_name or "",
                "room_number": e.room_number
            }
            for e in entries
        ]
    }

@router.post("/timetable")
def create_timetable_slot(data: TimetableSlotCreate, db: Session = Depends(get_db)):
    slot = Timetable(
        section=data.section.strip().upper(),
        day_of_week=data.day_of_week.strip(),
        period_number=data.period_number,
        slot_type=data.slot_type.strip(),
        start_time=data.start_time.strip(),
        end_time=data.end_time.strip(),
        subject_id=data.subject_id if data.slot_type not in ["Break", "Lunch"] else None,
        lecturer_name=(data.lecturer_name or "").strip(),
        room_number=(data.room_number or "CR-501").strip()
    )
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return {"message": "Timetable slot added successfully.", "id": slot.id}

@router.put("/timetable/{slot_id}")
def update_timetable_slot(slot_id: int, data: TimetableSlotUpdate, db: Session = Depends(get_db)):
    slot = db.query(Timetable).filter(Timetable.id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Timetable slot not found.")

    if data.section is not None:
        slot.section = data.section.strip().upper()
    if data.day_of_week is not None:
        slot.day_of_week = data.day_of_week.strip()
    if data.period_number is not None:
        slot.period_number = data.period_number
    if data.slot_type is not None:
        slot.slot_type = data.slot_type.strip()
    if data.start_time is not None:
        slot.start_time = data.start_time.strip()
    if data.end_time is not None:
        slot.end_time = data.end_time.strip()
    if slot.slot_type in ["Break", "Lunch"]:
        slot.subject_id = None
        slot.lecturer_name = ""
    else:
        if data.subject_id is not None:
            slot.subject_id = data.subject_id
        if data.lecturer_name is not None:
            slot.lecturer_name = data.lecturer_name.strip()
    if data.room_number is not None:
        slot.room_number = data.room_number.strip()

    db.commit()
    return {"message": "Timetable slot updated successfully.", "id": slot.id}

@router.delete("/timetable/{slot_id}")
def delete_timetable_slot(slot_id: int, db: Session = Depends(get_db)):
    slot = db.query(Timetable).filter(Timetable.id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Timetable slot not found.")
    db.delete(slot)
    db.commit()
    return {"message": "Timetable slot deleted successfully."}

# ----------------------------------------------------
# 7. ADMIN ATTENDANCE OVERVIEW & MANAGEMENT
# ----------------------------------------------------
@router.get("/attendance")
def get_admin_attendance(
    section: Optional[str] = Query(None),
    subject_id: Optional[int] = Query(None),
    view: str = Query("monthly"),
    db: Session = Depends(get_db)
):
    query = db.query(AttendanceRecord)
    if section and section != "All":
        query = query.filter(AttendanceRecord.section == section.upper())
    if subject_id:
        query = query.filter(AttendanceRecord.subject_id == subject_id)

    all_records = query.order_by(AttendanceRecord.attendance_date.desc(), AttendanceRecord.id.desc()).all()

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

    sec_stats: Dict[str, Dict[str, Any]] = {}
    stu_stats: Dict[int, Dict[str, Any]] = {}
    for r in all_records:
        sec_entry = sec_stats.setdefault(r.section, {"section": r.section, "conducted": 0, "attended": 0, "absent": 0})
        sec_entry["conducted"] += 1
        if r.status in ["Present", "On Duty"]:
            sec_entry["attended"] += 1
        else:
            sec_entry["absent"] += 1

        if r.student:
            st_entry = stu_stats.setdefault(r.student_id, {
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
            st_entry["conducted"] += 1
            if r.status == "Present":
                st_entry["present"] += 1
                st_entry["attended"] += 1
            elif r.status == "On Duty":
                st_entry["on_duty"] += 1
                st_entry["attended"] += 1
            else:
                st_entry["absent"] += 1
                st_entry["missed"] += 1

    section_summary = []
    for s_val in sorted(sec_stats.values(), key=lambda x: x["section"]):
        pct = round((s_val["attended"] / s_val["conducted"] * 100), 1) if s_val["conducted"] else 0.0
        section_summary.append({**s_val, "percentage": pct})

    student_summary = []
    for st_val in stu_stats.values():
        pct = round((st_val["attended"] / st_val["conducted"] * 100), 1) if st_val["conducted"] else 0.0
        st_val["percentage"] = pct
        st_val["low_attendance_warning"] = pct < 75.0
        student_summary.append(st_val)
    student_summary.sort(key=lambda x: (x["percentage"], x["usn"]))

    low_attendance = [s for s in student_summary if s["low_attendance_warning"]]

    return {
        "view": view,
        "total_records": len(all_records),
        "low_attendance_count": len(low_attendance),
        "section_summary": section_summary,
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
                "lecturer_name": r.lecturer.user.name if (r.lecturer and r.lecturer.user) else "Admin / Faculty",
                "attendance_date": r.attendance_date.isoformat(),
                "session_label": r.session_label,
                "status": r.status,
                "remarks": r.remarks
            }
            for r in filtered[:200]
        ]
    }

@router.post("/attendance")
def admin_mark_attendance(payload: AttendanceBatchMarkRequest, db: Session = Depends(get_db)):
    sec = payload.section.strip().upper()
    try:
        dt = date.fromisoformat(payload.attendance_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")

    existing = db.query(AttendanceRecord).filter(
        AttendanceRecord.subject_id == payload.subject_id,
        AttendanceRecord.section == sec,
        AttendanceRecord.attendance_date == dt,
        AttendanceRecord.session_label == payload.session_label.strip()
    ).all()
    if existing and not payload.allow_update:
        raise HTTPException(
            status_code=409,
            detail=f"Duplicate attendance detected for Section {sec}, {dt.isoformat()} ({payload.session_label}). Enable update mode to modify."
        )

    existing_map = {r.student_id: r for r in existing}
    affected_ids = []
    for item in payload.records:
        if item.status not in {"Present", "Absent", "On Duty"}:
            raise HTTPException(status_code=400, detail="Invalid attendance status.")
        if item.student_id in existing_map:
            rec = existing_map[item.student_id]
            rec.status = item.status
            rec.remarks = item.remarks
            rec.updated_at = datetime.utcnow()
        else:
            db.add(AttendanceRecord(
                student_id=item.student_id,
                subject_id=payload.subject_id,
                section=sec,
                attendance_date=dt,
                session_label=payload.session_label.strip(),
                status=item.status,
                remarks=item.remarks
            ))
        affected_ids.append(item.student_id)

    db.flush()
    for sid in affected_ids:
        recs = db.query(AttendanceRecord).filter(AttendanceRecord.student_id == sid).all()
        if recs:
            att = sum(1 for r in recs if r.status in ["Present", "On Duty"])
            st = db.query(Student).filter(Student.id == sid).first()
            if st:
                st.attendance = round((att / len(recs)) * 100.0, 1)

    db.commit()
    cache.clear()
    return {"success": True, "message": f"Attendance updated for {len(payload.records)} students in Section {sec}."}

