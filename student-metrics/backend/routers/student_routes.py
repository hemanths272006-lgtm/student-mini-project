import json
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import (
    User, Student, Subject, Assessment, Mark, StudyProof, Doubt, DoubtReply,
    StudyMaterial, PreviousYearPaper, Timetable, StudyTimetable, CategoryAssignment, AssignmentSubmission,
    OnlineTest, TestQuestion, StudentTestAttempt, AttendanceRecord, Notification, ActivityLog
)
from schemas import (
    StudyProofCreate, StudyProofUpdateRequest, DoubtCreateRequest, DoubtReplyRequest,
    TestSubmitRequest, AssignmentSubmissionCreateRequest
)
from auth import require_roles, get_current_user
from analysis import (
    classify_learner, calculate_learning_trend, compute_student_metrics,
    generate_improvement_suggestions, get_student_subject_categories,
    get_student_category_for_subject, normalize_learner_category
)
from material_utils import get_file_metadata

router = APIRouter(
    prefix="/api/student",
    tags=["Student Portal"],
    dependencies=[Depends(require_roles(["student", "admin"]))]
)

def get_student_for_user(current_user: User, db: Session) -> Student:
    """Resolve the Student model record associated with the current user."""
    # 1. Direct foreign key link
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if student:
        return student

    # 2. Match USN from email prefix ONLY if unassigned (prevents email-prefix hijack of linked students)
    email_prefix = current_user.email.split("@")[0].upper()
    student = db.query(Student).filter(Student.usn == email_prefix, Student.user_id == None).first()
    if student:
        student.user_id = current_user.id
        db.commit()
        return student

    # 3. Fallback ONLY for admin preview; block cross-student data leaks for student accounts
    if current_user.role == "admin":
        student = db.query(Student).first()
        if student:
            return student

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Your login account is not linked to an enrolled student profile. Contact Administrator."
    )

def compute_student_full_profile(student: Student, db: Session) -> Dict[str, Any]:
    """Calculate marks, averages, trend, and suggestions for a single student."""
    marks_query = (
        db.query(
            Mark.score,
            Subject.name.label("subject_name"),
            Assessment.name.label("assessment_name"),
            Assessment.order_num.label("assessment_order")
        )
        .join(Subject, Mark.subject_id == Subject.id)
        .join(Assessment, Mark.assessment_id == Assessment.id)
        .filter(Mark.student_id == student.id)
        .order_by(Assessment.order_num)
    )
    marks_records = marks_query.all()
    marks_list = [
        {"subject_name": m.subject_name, "assessment_name": m.assessment_name, "score": m.score}
        for m in marks_records
    ]
    metrics = compute_student_metrics(marks_list, student.attendance)

    # Detailed marks matrix structured by subject (with PER-SUBJECT category)
    subjects = db.query(Subject).all()
    assessments = db.query(Assessment).order_by(Assessment.order_num).all()
    subject_categories = get_student_subject_categories(student.id, db)

    marks_lookup = {(m.subject_name, m.assessment_name): m.score for m in marks_records}
    marks_matrix = []
    for sub in subjects:
        sub_cat_info = subject_categories.get(sub.id, {})
        sub_row = {
            "subject_id": sub.id,
            "subject_name": sub.name,
            "subject_code": sub.code,
            "tests": {},
            "subject_average": metrics["subject_averages"].get(sub.name, 0.0),
            "subject_category": sub_cat_info.get("category", "Average Learner"),
            "has_marks": sub_cat_info.get("has_marks", False),
        }
        for ass in assessments:
            sub_row["tests"][ass.name] = marks_lookup.get((sub.name, ass.name), 0.0)
        marks_matrix.append(sub_row)

    return {
        "id": student.id,
        "student_id": student.student_id,
        "usn": student.usn,
        "name": student.name,
        "section": student.section,
        "semester": student.semester,
        "attendance": student.attendance,
        "overall_average": metrics["overall_average"],
        "category": metrics["category"],
        "subject_categories": subject_categories,
        "trend": metrics["trend"],
        "highest_subject": metrics["highest_subject"],
        "highest_score": metrics["highest_score"],
        "lowest_subject": metrics["lowest_subject"],
        "lowest_score": metrics["lowest_score"],
        "subject_averages": metrics["subject_averages"],
        "test_averages": metrics["test_averages"],
        "suggestions": metrics["suggestions"],
        "marks_matrix": marks_matrix
    }

# ====================================================
# 1. STUDENT DASHBOARD
# ====================================================

@router.get("/dashboard")
def get_student_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    profile = compute_student_full_profile(student, db)

    # Available Online Tests (strictly filtered by section & PER-SUBJECT learner category)
    subject_categories = profile.get("subject_categories", {})
    raw_tests = db.query(OnlineTest).filter(
        OnlineTest.is_active == True,
        OnlineTest.section.in_(["All", student.section])
    ).all()
    tests_query = [
        t for t in raw_tests
        if normalize_learner_category(getattr(t, "learner_category", "All"), allow_all=True)
        in (subject_categories.get(t.subject_id, {}).get("category", "Average Learner"), "All")
    ]

    attempts = db.query(StudentTestAttempt).filter(StudentTestAttempt.student_id == student.id).all()
    attempts_by_test = {att.test_id: att for att in attempts}

    online_tests_summary = []
    for t in tests_query:
        att = attempts_by_test.get(t.id)
        online_tests_summary.append({
            "id": t.id,
            "title": t.title,
            "subject_name": t.subject.name if t.subject else "General",
            "learner_category": normalize_learner_category(getattr(t, "learner_category", "All"), allow_all=True),
            "duration_minutes": t.duration_minutes,
            "total_marks": t.total_marks,
            "passing_marks": t.passing_marks,
            "has_attempted": att is not None,
            "score": att.score if att else None,
            "passed": att.passed if att else None,
            "submitted_at": att.submitted_at.isoformat() if att else None
        })

    # Study Proofs summary
    proofs = db.query(StudyProof).filter(StudyProof.student_id == student.id).order_by(StudyProof.created_at.desc()).all()
    proofs_summary = {
        "total": len(proofs),
        "verified": sum(1 for p in proofs if p.status in ["Verified", "Approved"]),
        "pending": sum(1 for p in proofs if p.status == "Pending"),
        "rejected": sum(1 for p in proofs if p.status in ["Rejected", "Resubmission Required"]),
        "recent": [
            {
                "id": p.id,
                "title": p.title,
                "subject_name": p.subject.name if p.subject else "General",
                "study_duration_minutes": p.study_duration_minutes,
                "status": p.status,
                "feedback": p.feedback,
                "file_url": p.file_url,
                "created_at": p.created_at.isoformat()
            }
            for p in proofs[:5]
        ]
    }

    # Doubts summary
    doubts = db.query(Doubt).filter(Doubt.student_id == student.id).order_by(Doubt.created_at.desc()).all()
    doubts_summary = {
        "total": len(doubts),
        "pending": sum(1 for d in doubts if d.status == "Pending"),
        "answered": sum(1 for d in doubts if d.status in ["Answered", "Resolved"]),
        "recent": [
            {
                "id": d.id,
                "title": d.title,
                "subject_name": d.subject.name if d.subject else "General",
                "status": d.status,
                "replies_count": len(d.replies),
                "created_at": d.created_at.isoformat()
            }
            for d in doubts[:5]
        ]
    }

    # Recommended Materials filtered per-subject by the student's PER-SUBJECT category (+ All)
    subject_categories = profile.get("subject_categories", {})
    enrolled_subject_ids = [s.id for s in db.query(Subject.id).all()]
    candidate_materials = db.query(StudyMaterial).filter(
        StudyMaterial.section.in_([student.section, "All"]),
        StudyMaterial.subject_id.in_(enrolled_subject_ids),
        StudyMaterial.is_available == True,
    ).order_by(StudyMaterial.created_at.desc()).all()

    rec_materials = []
    for m in candidate_materials:
        sub_cat = subject_categories.get(m.subject_id, {}).get("category", "Average Learner")
        mat_cat = normalize_learner_category(m.learner_category, allow_all=True)
        if mat_cat in (sub_cat, "All"):
            rec_materials.append(m)
            if len(rec_materials) >= 6:
                break

    materials_list = [
        {
            "id": m.id,
            "title": m.title,
            "subject_id": m.subject_id,
            "subject_name": m.subject.name if m.subject else "General",
            "subject_code": m.subject.code if m.subject else "",
            "module": m.module or "General",
            "material_type": m.material_type,
            "learner_category": m.learner_category,
            "file_url": m.file_url,
            "description": m.description,
            "uploader_name": m.uploader.name if m.uploader else "Faculty",
            "created_at": m.created_at.isoformat(),
            **get_file_metadata(m.file_url, getattr(m, "original_filename", None))
        }
        for m in rec_materials
    ]

    # Subject-wise Test Performance summary
    subj_perf_map: Dict[int, Dict[str, Any]] = {}
    for att in attempts:
        t_obj = att.test
        if not t_obj or not t_obj.subject:
            continue
        sid = t_obj.subject_id
        entry = subj_perf_map.setdefault(sid, {
            "subject_id": sid,
            "subject_name": t_obj.subject.name,
            "subject_code": t_obj.subject.code,
            "attempts": 0,
            "avg_percentage": 0.0,
            "best_percentage": 0.0,
            "_pcts": []
        })
        pct = round((att.score / att.total_marks * 100), 1) if att.total_marks > 0 else 0.0
        entry["_pcts"].append(pct)
        entry["attempts"] += 1
    subject_test_performance = []
    for entry in subj_perf_map.values():
        pcts = entry.pop("_pcts")
        entry["avg_percentage"] = round(sum(pcts) / len(pcts), 1)
        entry["best_percentage"] = max(pcts)
        subject_test_performance.append(entry)

    # Attendance summary
    att_rows = db.query(AttendanceRecord).filter(AttendanceRecord.student_id == student.id).all()
    att_conducted = len(att_rows)
    att_attended = sum(1 for r in att_rows if r.status in ["Present", "On Duty"])
    att_pct = round((att_attended / att_conducted * 100), 1) if att_conducted > 0 else profile["attendance"]

    # Weekly Timetable for Section
    day_order = {"Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6}
    tt_records = db.query(Timetable).filter(Timetable.section == student.section).all()
    tt_records.sort(key=lambda x: (day_order.get(x.day_of_week, 7), x.period_number or 1, x.start_time))

    timetable_list = [
        {
            "id": tt.id,
            "day_of_week": tt.day_of_week,
            "period_number": tt.period_number or 1,
            "slot_type": tt.slot_type or "Lecture",
            "start_time": tt.start_time,
            "end_time": tt.end_time,
            "subject_name": tt.subject.name if tt.subject else (tt.slot_type or "Break"),
            "subject_code": tt.subject.code if tt.subject else "",
            "lecturer_name": tt.lecturer_name or "",
            "room_number": tt.room_number
        }
        for tt in tt_records
    ]

    return {
        "student": profile,
        "kpi": {
            "overall_average": profile["overall_average"],
            "attendance": att_pct if att_conducted > 0 else profile["attendance"],
            "classes_conducted": att_conducted,
            "classes_attended": att_attended,
            "classes_missed": max(0, att_conducted - att_attended),
            "low_attendance_warning": (att_pct < 75.0) if att_conducted > 0 else (profile["attendance"] < 75.0),
            "category": profile["category"],
            "trend": profile["trend"],
            "tests_completed": len({a.test_id for a in attempts}),
            "total_test_attempts": len(attempts),
            "total_tests_available": len(tests_query),
            "proofs_verified": proofs_summary["verified"],
            "proofs_pending": proofs_summary["pending"],
            "doubts_total": doubts_summary["total"],
            "doubts_answered": doubts_summary["answered"]
        },
        "online_tests": online_tests_summary,
        "subject_test_performance": subject_test_performance,
        "proofs": proofs_summary,
        "doubts": doubts_summary,
        "recommended_materials": materials_list,
        "timetable": timetable_list
    }

# ====================================================
# 2. ONLINE TESTS & ATTEMPTS
# ====================================================

def _check_student_test_access(test: OnlineTest, student: Student, db: Session):
    if not test.is_active or test.section not in ["All", student.section]:
        raise HTTPException(status_code=403, detail="You do not have access to this test for your section.")
    test_cat = normalize_learner_category(getattr(test, "learner_category", "All"), allow_all=True)
    if test_cat != "All":
        stu_sub_cat = get_student_category_for_subject(student.id, test.subject_id, db)
        if stu_sub_cat != test_cat:
            raise HTTPException(
                status_code=403,
                detail=f"Access denied: this test is assigned to {test_cat} in this subject (your category is {stu_sub_cat})."
            )


@router.get("/tests")
def get_student_tests(
    subject_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    subject_categories = get_student_subject_categories(student.id, db)
    query = db.query(OnlineTest).filter(
        OnlineTest.is_active == True,
        OnlineTest.section.in_(["All", student.section])
    )
    if subject_id:
        query = query.filter(OnlineTest.subject_id == subject_id)

    all_tests = query.order_by(OnlineTest.created_at.desc()).all()
    tests = [
        t for t in all_tests
        if normalize_learner_category(getattr(t, "learner_category", "All"), allow_all=True)
        in (subject_categories.get(t.subject_id, {}).get("category", "Average Learner"), "All")
    ]

    attempts = (
        db.query(StudentTestAttempt)
        .filter(StudentTestAttempt.student_id == student.id)
        .order_by(StudentTestAttempt.submitted_at.desc())
        .all()
    )
    attempts_by_test: Dict[int, List[StudentTestAttempt]] = {}
    for att in attempts:
        attempts_by_test.setdefault(att.test_id, []).append(att)

    result = []
    for t in tests:
        att_list = attempts_by_test.get(t.id, [])
        latest = att_list[0] if att_list else None
        best = max(att_list, key=lambda a: a.score) if att_list else None
        result.append({
            "id": t.id,
            "title": t.title,
            "subject_id": t.subject_id,
            "subject_name": t.subject.name if t.subject else "General",
            "subject_code": t.subject.code if t.subject else "",
            "section": t.section,
            "learner_category": normalize_learner_category(getattr(t, "learner_category", "All"), allow_all=True),
            "duration_minutes": t.duration_minutes,
            "total_marks": t.total_marks,
            "passing_marks": t.passing_marks,
            "question_count": len(t.questions),
            "has_attempted": latest is not None,
            "attempts_count": len(att_list),
            "score": latest.score if latest else None,
            "best_score": best.score if best else None,
            "passed": latest.passed if latest else None,
            "percentage": round((latest.score / latest.total_marks * 100), 1) if (latest and latest.total_marks > 0) else None,
            "submitted_at": latest.submitted_at.isoformat() if latest else None
        })

    return result

@router.get("/tests/history")
def get_student_test_history(
    subject_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns full chronological test attempt history + subject-wise test performance."""
    student = get_student_for_user(current_user, db)
    attempts = (
        db.query(StudentTestAttempt)
        .join(OnlineTest, StudentTestAttempt.test_id == OnlineTest.id)
        .filter(StudentTestAttempt.student_id == student.id)
    )
    if subject_id:
        attempts = attempts.filter(OnlineTest.subject_id == subject_id)
    attempts = attempts.order_by(StudentTestAttempt.submitted_at.desc()).all()

    history = []
    subj_map: Dict[int, Dict[str, Any]] = {}
    for att in attempts:
        t = att.test
        sub_name = t.subject.name if (t and t.subject) else "General"
        sub_code = t.subject.code if (t and t.subject) else ""
        pct = round((att.score / att.total_marks * 100), 1) if att.total_marks > 0 else 0.0
        history.append({
            "attempt_id": att.id,
            "test_id": att.test_id,
            "test_title": t.title if t else f"Test #{att.test_id}",
            "subject_id": t.subject_id if t else None,
            "subject_name": sub_name,
            "subject_code": sub_code,
            "score": att.score,
            "total_marks": att.total_marks,
            "percentage": pct,
            "passed": att.passed,
            "submitted_at": att.submitted_at.isoformat()
        })
        if t and t.subject_id:
            s_entry = subj_map.setdefault(t.subject_id, {
                "subject_id": t.subject_id,
                "subject_name": sub_name,
                "subject_code": sub_code,
                "attempts": 0,
                "best_percentage": 0.0,
                "_sum_pct": 0.0
            })
            s_entry["attempts"] += 1
            s_entry["_sum_pct"] += pct
            s_entry["best_percentage"] = max(s_entry["best_percentage"], pct)

    subject_summary = []
    for entry in subj_map.values():
        avg_p = round(entry["_sum_pct"] / entry["attempts"], 1) if entry["attempts"] > 0 else 0.0
        subject_summary.append({
            "subject_id": entry["subject_id"],
            "subject_name": entry["subject_name"],
            "subject_code": entry["subject_code"],
            "attempts": entry["attempts"],
            "avg_percentage": avg_p,
            "best_percentage": entry["best_percentage"]
        })

    return {"history": history, "subject_summary": subject_summary}

@router.get("/tests/{test_id}")
def get_test_for_taking(
    test_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    test = db.query(OnlineTest).filter(OnlineTest.id == test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found.")
    _check_student_test_access(test, student, db)

    # Check if student already attempted
    attempts_count = db.query(StudentTestAttempt).filter(
        StudentTestAttempt.test_id == test_id,
        StudentTestAttempt.student_id == student.id
    ).count()

    # Hide correct answers from active test questions
    questions = []
    for q in test.questions:
        questions.append({
            "id": q.id,
            "question_text": q.question_text,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "marks": q.marks
        })

    return {
        "id": test.id,
        "title": test.title,
        "subject_id": test.subject_id,
        "subject_name": test.subject.name if test.subject else "General",
        "subject_code": test.subject.code if test.subject else "",
        "section": test.section,
        "learner_category": normalize_learner_category(getattr(test, "learner_category", "All"), allow_all=True),
        "duration_minutes": test.duration_minutes,
        "total_marks": test.total_marks,
        "passing_marks": test.passing_marks,
        "has_attempted": attempts_count > 0,
        "attempts_count": attempts_count,
        "questions": questions
    }

@router.post("/tests/{test_id}/submit")
def submit_test_attempt(
    test_id: int,
    payload: TestSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    test = db.query(OnlineTest).filter(OnlineTest.id == test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found.")
    _check_student_test_access(test, student, db)

    # Auto-grade
    earned_score = 0.0
    total_marks = 0.0
    correct_count = 0
    incorrect_count = 0
    breakdown = []

    for q in test.questions:
        q_marks = q.marks or 2.0
        total_marks += q_marks
        user_choice = payload.answers.get(str(q.id), "").strip().upper()
        is_correct = (user_choice == q.correct_option.strip().upper()) if user_choice else False
        if is_correct:
            correct_count += 1
        else:
            incorrect_count += 1
        points_awarded = q_marks if is_correct else 0.0
        earned_score += points_awarded

        breakdown.append({
            "question_id": q.id,
            "question_text": q.question_text,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "chosen_option": user_choice,
            "correct_option": q.correct_option,
            "is_correct": is_correct,
            "marks_awarded": points_awarded,
            "max_marks": q_marks,
            "explanation": q.explanation
        })

    passed = earned_score >= test.passing_marks
    percentage = round((earned_score / total_marks * 100), 1) if total_marks > 0 else 0.0

    # Record a new attempt row to preserve complete student attempt history
    attempt = StudentTestAttempt(
        test_id=test_id,
        student_id=student.id,
        score=earned_score,
        total_marks=total_marks,
        passed=passed,
        answers_json=json.dumps(payload.answers),
        submitted_at=datetime.utcnow()
    )
    db.add(attempt)

    # Activity log
    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Completed Online Test",
        details=f"Test '{test.title}' scored {earned_score}/{total_marks} ({percentage}%)"
    ))

    db.commit()
    db.refresh(attempt)

    return {
        "success": True,
        "attempt_id": attempt.id,
        "test_id": test.id,
        "title": test.title,
        "subject_name": test.subject.name if test.subject else "General",
        "subject_code": test.subject.code if test.subject else "",
        "score": earned_score,
        "total_marks": total_marks,
        "percentage": percentage,
        "correct_count": correct_count,
        "incorrect_count": incorrect_count,
        "total_questions": len(test.questions),
        "passed": passed,
        "passing_marks": test.passing_marks,
        "submitted_at": attempt.submitted_at.isoformat(),
        "breakdown": breakdown
    }

@router.get("/tests/{test_id}/results")
def get_test_results(
    test_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    test = db.query(OnlineTest).filter(OnlineTest.id == test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found.")
    _check_student_test_access(test, student, db)

    attempts = (
        db.query(StudentTestAttempt)
        .filter(
            StudentTestAttempt.test_id == test_id,
            StudentTestAttempt.student_id == student.id
        )
        .order_by(StudentTestAttempt.submitted_at.desc())
        .all()
    )

    if not attempts:
        raise HTTPException(status_code=404, detail="No attempt found for this test.")

    attempt = attempts[0]
    answers = json.loads(attempt.answers_json or "{}")
    breakdown = []
    correct_count = 0
    incorrect_count = 0
    for q in test.questions:
        q_marks = q.marks or 2.0
        user_choice = answers.get(str(q.id), "").strip().upper()
        is_correct = (user_choice == q.correct_option.strip().upper()) if user_choice else False
        if is_correct:
            correct_count += 1
        else:
            incorrect_count += 1
        breakdown.append({
            "question_id": q.id,
            "question_text": q.question_text,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "chosen_option": user_choice,
            "correct_option": q.correct_option,
            "is_correct": is_correct,
            "marks_awarded": q_marks if is_correct else 0.0,
            "max_marks": q_marks,
            "explanation": q.explanation
        })

    percentage = round((attempt.score / attempt.total_marks * 100), 1) if attempt.total_marks > 0 else 0.0

    return {
        "test_id": test.id,
        "title": test.title,
        "subject_name": test.subject.name if test.subject else "General",
        "subject_code": test.subject.code if test.subject else "",
        "score": attempt.score,
        "total_marks": attempt.total_marks,
        "percentage": percentage,
        "correct_count": correct_count,
        "incorrect_count": incorrect_count,
        "total_questions": len(test.questions),
        "passed": attempt.passed,
        "passing_marks": test.passing_marks,
        "submitted_at": attempt.submitted_at.isoformat(),
        "attempt_history": [
            {
                "id": a.id,
                "score": a.score,
                "total_marks": a.total_marks,
                "percentage": round((a.score / a.total_marks * 100), 1) if a.total_marks > 0 else 0.0,
                "passed": a.passed,
                "submitted_at": a.submitted_at.isoformat()
            }
            for a in attempts
        ],
        "breakdown": breakdown
    }

# ====================================================
# 3. STUDY PROOFS
# ====================================================

@router.get("/proofs")
def get_student_study_proofs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    proofs = db.query(StudyProof).filter(
        StudyProof.student_id == student.id
    ).order_by(StudyProof.created_at.desc()).all()

    return [
        {
            "id": p.id,
            "title": p.title,
            "subject_id": p.subject_id,
            "subject_name": p.subject.name if p.subject else "General",
            "subject_code": p.subject.code if p.subject else "",
            "description": p.description,
            "file_url": p.file_url,
            "file_type": p.file_type,
            "study_duration_minutes": p.study_duration_minutes,
            "status": p.status,
            "feedback": p.feedback,
            "verified_by_name": p.verifier.user.name if (p.verifier and p.verifier.user) else None,
            "verified_at": p.verified_at.isoformat() if p.verified_at else None,
            "created_at": p.created_at.isoformat(),
            "updated_at": p.updated_at.isoformat() if p.updated_at else p.created_at.isoformat()
        }
        for p in proofs
    ]

@router.post("/proofs")
def submit_study_proof(
    payload: StudyProofCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    subj = db.query(Subject).filter(Subject.id == payload.subject_id).first()
    if not subj:
        raise HTTPException(status_code=404, detail="Selected subject not found.")
    if not payload.file_url or not payload.file_url.strip():
        raise HTTPException(status_code=400, detail="Please attach a file or provide a valid proof URL.")

    proof = StudyProof(
        student_id=student.id,
        subject_id=payload.subject_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        file_url=payload.file_url.strip(),
        file_type=payload.file_type,
        study_duration_minutes=payload.study_duration_minutes,
        status="Pending",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(proof)

    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Uploaded Study Proof",
        details=f"Submitted proof '{payload.title}' ({payload.study_duration_minutes} mins)"
    ))

    db.commit()
    db.refresh(proof)

    return {
        "success": True,
        "message": "Study proof submitted successfully. Pending lecturer verification.",
        "proof_id": proof.id
    }

@router.put("/proofs/{proof_id}")
def resubmit_study_proof(
    proof_id: int,
    payload: StudyProofUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Allow a student to edit & resubmit their rejected / pending study proof."""
    student = get_student_for_user(current_user, db)
    proof = db.query(StudyProof).filter(
        StudyProof.id == proof_id,
        StudyProof.student_id == student.id
    ).first()
    if not proof:
        raise HTTPException(status_code=404, detail="Study proof not found for your account.")
    if proof.status in ["Verified", "Approved"]:
        raise HTTPException(status_code=400, detail="Already approved proofs cannot be modified.")

    if payload.subject_id is not None:
        subj = db.query(Subject).filter(Subject.id == payload.subject_id).first()
        if not subj:
            raise HTTPException(status_code=404, detail="Selected subject not found.")
        proof.subject_id = payload.subject_id
    if payload.title is not None and payload.title.strip():
        proof.title = payload.title.strip()
    if payload.description is not None and payload.description.strip():
        proof.description = payload.description.strip()
    if payload.file_url is not None and payload.file_url.strip():
        proof.file_url = payload.file_url.strip()
    if payload.file_type is not None:
        proof.file_type = payload.file_type
    if payload.study_duration_minutes is not None:
        proof.study_duration_minutes = payload.study_duration_minutes

    proof.status = "Pending"
    proof.feedback = None
    proof.verified_by = None
    proof.verified_at = None
    proof.updated_at = datetime.utcnow()

    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Resubmitted Study Proof",
        details=f"Corrected & resubmitted proof '{proof.title}' for verification."
    ))
    db.commit()
    db.refresh(proof)

    return {
        "success": True,
        "message": "Study proof corrected and resubmitted for verification.",
        "proof_id": proof.id,
        "status": proof.status
    }

# ====================================================
# 4. STUDY MATERIALS & PAPERS
# ====================================================

@router.get("/materials")
def get_student_materials(
    category: Optional[str] = Query(None),
    subject_id: Optional[int] = Query(None),
    module: Optional[str] = Query(None),
    all_levels: bool = Query(False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    profile = compute_student_full_profile(student, db)

    query = db.query(StudyMaterial)

    # Strictly enforce backend PER-SUBJECT learner-category, section & subject restrictions for students
    subject_categories = profile.get("subject_categories", {})
    enrolled_subject_ids = [s.id for s in db.query(Subject.id).all()]
    if current_user.role == "student":
        query = query.filter(
            StudyMaterial.section.in_([student.section, "All"]),
            StudyMaterial.subject_id.in_(enrolled_subject_ids),
        )
    else:
        if not all_levels:
            query = query.filter(StudyMaterial.section.in_([student.section, "All"]))
        if category:
            query = query.filter(StudyMaterial.learner_category == category)

    if subject_id:
        query = query.filter(StudyMaterial.subject_id == subject_id)
    if module and module != "All":
        query = query.filter(StudyMaterial.module == module)

    raw_materials = query.order_by(StudyMaterial.subject_id, StudyMaterial.module, StudyMaterial.created_at.desc()).all()
    if current_user.role == "student":
        materials = []
        for m in raw_materials:
            sub_cat = subject_categories.get(m.subject_id, {}).get("category", "Average Learner")
            mat_cat = normalize_learner_category(m.learner_category, allow_all=True)
            if mat_cat not in (sub_cat, "All"):
                continue
            if category and normalize_learner_category(category, allow_all=True) != mat_cat:
                continue
            materials.append(m)
    elif not all_levels and not category:
        materials = [
            m for m in raw_materials
            if normalize_learner_category(m.learner_category, allow_all=True)
            in (subject_categories.get(m.subject_id, {}).get("category", "Average Learner"), "All")
        ]
    else:
        materials = raw_materials

    return {
        "student_category": profile["category"],
        "subject_categories": subject_categories,
        "student_section": student.section,
        "materials": [
            {
                "id": m.id,
                "title": m.title,
                "subject_id": m.subject_id,
                "subject_name": m.subject.name if m.subject else "General",
                "subject_code": m.subject.code if m.subject else "",
                "section": m.section,
                "learner_category": m.learner_category,
                "material_type": m.material_type,
                "module": m.module or "General",
                "file_url": m.file_url,
                "description": m.description,
                "uploader_name": m.uploader.name if m.uploader else "Faculty",
                "created_at": m.created_at.isoformat(),
                **get_file_metadata(m.file_url, getattr(m, "original_filename", None))
            }
            for m in materials
        ]
    }

@router.get("/previous-papers")
def get_previous_year_papers(
    subject_id: Optional[int] = Query(None),
    academic_year: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(PreviousYearPaper)
    if subject_id:
        query = query.filter(PreviousYearPaper.subject_id == subject_id)
    if academic_year:
        query = query.filter(PreviousYearPaper.academic_year == academic_year)

    papers = query.order_by(PreviousYearPaper.academic_year.desc(), PreviousYearPaper.title).all()

    return [
        {
            "id": p.id,
            "title": p.title,
            "subject_id": p.subject_id,
            "subject_name": p.subject.name if p.subject else "General",
            "semester": p.semester,
            "academic_year": p.academic_year,
            "file_url": p.file_url,
            "uploader_name": p.uploader.name if p.uploader else "Academic Dept",
            "created_at": p.created_at.isoformat()
        }
        for p in papers
    ]

# ====================================================
# 5. WEEKLY TIMETABLE
# ====================================================

@router.get("/timetable")
def get_student_timetable(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    entries = db.query(Timetable).filter(
        Timetable.section == student.section
    ).all()

    day_order = {"Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6}
    sorted_entries = sorted(entries, key=lambda x: (day_order.get(x.day_of_week, 7), x.period_number or 1, x.start_time))

    return {
        "section": student.section,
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
            for e in sorted_entries
        ]
    }

# ====================================================
# 5B. STUDENT ATTENDANCE VIEW (READ-ONLY OWN RECORDS)
# ====================================================

@router.get("/attendance")
def get_student_attendance(
    view: str = Query("monthly"),  # "daily", "weekly", "monthly", "all"
    subject_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    all_records = (
        db.query(AttendanceRecord)
        .filter(AttendanceRecord.student_id == student.id)
        .order_by(AttendanceRecord.attendance_date.desc(), AttendanceRecord.id.desc())
        .all()
    )

    total_conducted = len(all_records)
    present_count = sum(1 for r in all_records if r.status == "Present")
    on_duty_count = sum(1 for r in all_records if r.status == "On Duty")
    absent_count = sum(1 for r in all_records if r.status == "Absent")
    attended_count = present_count + on_duty_count
    overall_pct = round((attended_count / total_conducted * 100), 1) if total_conducted > 0 else float(student.attendance or 0.0)

    # Subject-wise breakdown
    sub_map: Dict[int, Dict[str, Any]] = {}
    for r in all_records:
        s_name = r.subject.name if r.subject else f"Subject {r.subject_id}"
        s_code = r.subject.code if r.subject else ""
        entry = sub_map.setdefault(r.subject_id, {
            "subject_id": r.subject_id,
            "subject_name": s_name,
            "subject_code": s_code,
            "conducted": 0,
            "present": 0,
            "on_duty": 0,
            "absent": 0,
            "attended": 0,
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

    subject_summary = []
    for item in sub_map.values():
        pct = round((item["attended"] / item["conducted"] * 100), 1) if item["conducted"] > 0 else 0.0
        item["percentage"] = pct
        item["missed"] = item["absent"]
        item["low_attendance_warning"] = pct < 75.0
        subject_summary.append(item)
    subject_summary.sort(key=lambda x: x["subject_code"])

    # Filter records for daily / weekly / monthly view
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

    if subject_id:
        filtered = [r for r in filtered if r.subject_id == subject_id]

    return {
        "student": {
            "id": student.id,
            "name": student.name,
            "usn": student.usn,
            "section": student.section
        },
        "overall": {
            "total_conducted": total_conducted,
            "attended": attended_count,
            "missed": absent_count,
            "present": present_count,
            "on_duty": on_duty_count,
            "absent": absent_count,
            "percentage": overall_pct,
            "low_attendance_warning": overall_pct < 75.0
        },
        "subject_summary": subject_summary,
        "view": view,
        "records": [
            {
                "id": r.id,
                "attendance_date": r.attendance_date.isoformat(),
                "session_label": r.session_label,
                "subject_id": r.subject_id,
                "subject_name": r.subject.name if r.subject else "",
                "subject_code": r.subject.code if r.subject else "",
                "lecturer_name": r.lecturer.user.name if (r.lecturer and r.lecturer.user) else "Faculty",
                "status": r.status,
                "remarks": r.remarks
            }
            for r in filtered[:120]
        ]
    }

# ====================================================
# 6. DOUBTS & FORUM
# ====================================================

@router.get("/doubts")
def get_student_doubts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    doubts = db.query(Doubt).filter(
        Doubt.student_id == student.id
    ).order_by(Doubt.created_at.desc()).all()

    result = []
    for d in doubts:
        replies = [
            {
                "id": r.id,
                "user_name": r.user.name if r.user else "User",
                "user_role": r.user.role if r.user else "User",
                "message": r.message,
                "file_url": r.file_url,
                "created_at": r.created_at.isoformat()
            }
            for r in d.replies
        ]
        result.append({
            "id": d.id,
            "title": d.title,
            "subject_id": d.subject_id,
            "subject_name": d.subject.name if d.subject else "General",
            "section": d.section,
            "description": d.description,
            "file_url": d.file_url,
            "status": d.status,
            "created_at": d.created_at.isoformat(),
            "replies": replies
        })

    return result

@router.post("/doubts")
def create_student_doubt(
    payload: DoubtCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)

    doubt = Doubt(
        student_id=student.id,
        subject_id=payload.subject_id,
        section=student.section,
        title=payload.title,
        description=payload.description,
        file_url=payload.file_url,
        status="Pending",
        created_at=datetime.utcnow()
    )
    db.add(doubt)

    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Asked Academic Doubt",
        details=f"Submitted doubt: '{payload.title}'"
    ))

    db.commit()
    db.refresh(doubt)

    return {
        "success": True,
        "message": "Doubt submitted successfully. Faculty will respond shortly.",
        "doubt_id": doubt.id
    }

@router.post("/doubts/{doubt_id}/reply")
def reply_to_doubt(
    doubt_id: int,
    payload: DoubtReplyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    doubt = db.query(Doubt).filter(
        Doubt.id == doubt_id,
        Doubt.student_id == student.id
    ).first()

    if not doubt:
        raise HTTPException(status_code=404, detail="Doubt thread not found or unauthorized.")

    reply = DoubtReply(
        doubt_id=doubt_id,
        user_id=current_user.id,
        message=payload.message,
        file_url=payload.file_url,
        created_at=datetime.utcnow()
    )
    db.add(reply)
    db.commit()

    return {"success": True, "message": "Reply added successfully."}


# ====================================================
# 8. PERSONALIZED STUDY TIMETABLES (PER SUBJECT CATEGORY)
# ====================================================

@router.get("/study-timetables")
def get_student_study_timetables(
    subject_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    subject_categories = get_student_subject_categories(student.id, db)

    query = db.query(StudyTimetable).filter(StudyTimetable.section == student.section)
    if subject_id:
        query = query.filter(StudyTimetable.subject_id == subject_id)

    raw_entries = query.order_by(StudyTimetable.subject_id, StudyTimetable.day_of_week, StudyTimetable.id).all()

    DAY_ORDER = {d: i for i, d in enumerate(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"])}
    filtered_entries = []
    for e in raw_entries:
        student_sub_cat = subject_categories.get(e.subject_id, {}).get("category", "Average Learner")
        if normalize_learner_category(e.learner_category, allow_all=False) == student_sub_cat:
            mat = e.material
            filtered_entries.append({
                "id": e.id,
                "subject_id": e.subject_id,
                "subject_name": e.subject.name if e.subject else "",
                "subject_code": e.subject.code if e.subject else "",
                "section": e.section,
                "learner_category": e.learner_category,
                "day_of_week": e.day_of_week,
                "time_slot": e.time_slot,
                "topic": e.topic,
                "activity": e.activity,
                "material_id": e.material_id,
                "material_title": mat.title if mat else None,
                "material_url": e.material_url,
                "lecturer_name": e.lecturer.user.name if e.lecturer and e.lecturer.user else "Faculty",
            })

    filtered_entries.sort(key=lambda x: (DAY_ORDER.get(x["day_of_week"], 99), x["subject_code"], x["id"]))
    return {
        "student": {"name": student.name, "usn": student.usn, "section": student.section},
        "subject_categories": subject_categories,
        "entries": filtered_entries,
    }


# ====================================================
# 9. CATEGORY-WISE ASSIGNMENTS & SUBMISSIONS
# ====================================================

def _check_student_assignment_access(item: CategoryAssignment, student: Student, db: Session):
    if item.section not in ("All", student.section):
        raise HTTPException(status_code=403, detail="Access denied: assignment does not belong to your section.")
    item_cat = normalize_learner_category(item.learner_category, allow_all=True)
    if item_cat != "All":
        stu_sub_cat = get_student_category_for_subject(student.id, item.subject_id, db)
        if stu_sub_cat != item_cat:
            raise HTTPException(
                status_code=403,
                detail=f"Access denied: this assignment is for {item_cat} learners in this subject."
            )


@router.get("/assignments")
def get_student_assignments(
    subject_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    subject_categories = get_student_subject_categories(student.id, db)

    query = db.query(CategoryAssignment).filter(CategoryAssignment.section.in_(["All", student.section]))
    if subject_id:
        query = query.filter(CategoryAssignment.subject_id == subject_id)

    all_items = query.order_by(CategoryAssignment.due_date.asc()).all()
    subs = db.query(AssignmentSubmission).filter(AssignmentSubmission.student_id == student.id).all()
    sub_by_assign = {s.assignment_id: s for s in subs}

    now = datetime.utcnow()
    visible = []
    for a in all_items:
        stu_sub_cat = subject_categories.get(a.subject_id, {}).get("category", "Average Learner")
        item_cat = normalize_learner_category(a.learner_category, allow_all=True)
        if item_cat not in (stu_sub_cat, "All"):
            continue
        sub = sub_by_assign.get(a.id)
        visible.append({
            "id": a.id,
            "title": a.title,
            "subject_id": a.subject_id,
            "subject_name": a.subject.name if a.subject else "",
            "subject_code": a.subject.code if a.subject else "",
            "section": a.section,
            "learner_category": item_cat,
            "questions": a.questions,
            "max_marks": a.max_marks,
            "due_date": a.due_date.isoformat() if a.due_date else None,
            "is_past_due": bool(a.due_date and now > a.due_date),
            "lecturer_name": a.lecturer.user.name if a.lecturer and a.lecturer.user else "Faculty",
            "submission": {
                "id": sub.id,
                "submission_text": sub.submission_text,
                "file_url": sub.file_url,
                "file_type": sub.file_type,
                "marks": sub.marks,
                "remarks": sub.remarks,
                "status": sub.status,
                "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
                "graded_at": sub.graded_at.isoformat() if sub.graded_at else None,
            } if sub else None,
        })

    return {
        "student": {"name": student.name, "usn": student.usn, "section": student.section},
        "subject_categories": subject_categories,
        "assignments": visible,
    }


@router.post("/assignments/{assignment_id}/submit")
def submit_student_assignment(
    assignment_id: int,
    payload: AssignmentSubmissionCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student = get_student_for_user(current_user, db)
    item = db.query(CategoryAssignment).filter(CategoryAssignment.id == assignment_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Assignment not found.")

    _check_student_assignment_access(item, student, db)

    if item.due_date and datetime.utcnow() > item.due_date:
        raise HTTPException(status_code=400, detail="Submission deadline has passed for this assignment.")

    clean_text = (payload.submission_text or "").strip() or None
    clean_file = (payload.file_url or "").strip() or None
    if not clean_text and not clean_file:
        raise HTTPException(status_code=400, detail="Provide text answers or upload a PDF/image file.")

    sub = (
        db.query(AssignmentSubmission)
        .filter(
            AssignmentSubmission.assignment_id == assignment_id,
            AssignmentSubmission.student_id == student.id,
        )
        .first()
    )
    if sub and sub.status == "Graded":
        raise HTTPException(status_code=400, detail="Graded assignment submissions cannot be modified.")

    if sub:
        sub.submission_text = clean_text
        sub.file_url = clean_file
        sub.file_type = payload.file_type or sub.file_type
        sub.updated_at = datetime.utcnow()
        sub.submitted_at = datetime.utcnow()
    else:
        sub = AssignmentSubmission(
            assignment_id=assignment_id,
            student_id=student.id,
            submission_text=clean_text,
            file_url=clean_file,
            file_type=payload.file_type,
            status="Submitted",
            submitted_at=datetime.utcnow(),
        )
        db.add(sub)

    db.add(ActivityLog(
        user_id=current_user.id,
        user_name=current_user.name,
        action="Submitted Assignment",
        details=f"Submitted work for '{item.title}'"
    ))
    db.commit()
    db.refresh(sub)

    return {
        "success": True,
        "message": "Assignment submitted successfully.",
        "submission": {
            "id": sub.id,
            "status": sub.status,
            "submitted_at": sub.submitted_at.isoformat(),
        }
    }

# ====================================================
# 7. PRIVATE OFFICIAL REPORT CARD
# ====================================================

@router.get("/report-card")
def get_private_report_card(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns private report card exclusively for the logged-in student.
    Strictly blocked for other students.
    """
    student = get_student_for_user(current_user, db)
    profile = compute_student_full_profile(student, db)

    # Academic metadata
    return {
        "institution_name": "Autonomous Institute of Engineering & Technology",
        "department": "Department of Computer Science & Engineering",
        "academic_year": "2025 - 2026",
        "student": profile,
        "generated_at": datetime.utcnow().strftime("%B %d, %Y at %I:%M %p"),
        "signature_title": "Dean of Academics & Controller of Examinations"
    }
