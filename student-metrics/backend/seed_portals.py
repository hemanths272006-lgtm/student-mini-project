from datetime import datetime, timedelta, date
import json
import random
from sqlalchemy.orm import Session
from models import (
    User, Lecturer, SubjectAssignment, OnlineTest, TestQuestion,
    StudentTestAttempt, StudyProof, Doubt, DoubtReply, StudyMaterial,
    PreviousYearPaper, Timetable, AttendanceRecord, Notification, ActivityLog,
    Student, Subject, Assessment, Mark,
    StudyTimetable, CategoryAssignment, AssignmentSubmission
)
from auth import hash_password

def seed_portals_data(db: Session):
    """
    Safely seeds users, lecturers, test MCQs, doubts, study proofs,
    materials, and timetables without duplicating records on backend restart.
    """
    user_count = db.query(User).count()
    if user_count > 0:
        print(f"Users and portal data already present ({user_count} users). Running incremental VTU upgrade check...")
        ensure_vtu_upgrade_data(db)
        return

    print("Seeding Users, Lecturers, VTU V-Sem Tests, Proofs, Doubts, and Study Materials...")

    # Fetch VTU V-Semester CSE subjects
    subjects = {s.name: s for s in db.query(Subject).all()}
    se_sub = subjects.get("Software Engineering & Project Management")
    cn_sub = subjects.get("Computer Networks")
    toc_sub = subjects.get("Theory of Computation")
    wt_sub = subjects.get("Web Technology Lab")
    pec_sub = subjects.get("Professional Elective Course")
    mp_sub = subjects.get("Mini Project")
    rm_sub = subjects.get("Research Methodology and IPR")
    es_sub = subjects.get("Environmental Studies and E-waste Management")
    mc_sub = subjects.get("NSS / Physical Education / Yoga")

    # ====================================================
    # 2. CREATE ADMIN USER
    # ====================================================
    admin_user = User(
        email="admin@studentmetrics.edu",
        name="Dr. S. K. Sharma",
        picture="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
        role="admin",
        password_hash=hash_password("admin123"),
        is_active=True,
        created_at=datetime.utcnow()
    )
    db.add(admin_user)
    db.flush()

    # ====================================================
    # 3. CREATE LECTURERS (5 Verified + 1 Pending)
    # ====================================================
    lecturers_def = [
        {
            "email": "vikram.hegde@studentmetrics.edu",
            "name": "Dr. Vikram Hegde",
            "picture": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
            "emp_id": "LEC001",
            "dept": "Computer Science & Engineering",
            "qual": "Ph.D. in Computer Science",
            "phone": "+91 98450 11223",
            "verified": True,
            "assignments": [
                ("Software Engineering & Project Management", "A"),
                ("Software Engineering & Project Management", "B"),
                ("Software Engineering & Project Management", "C"),
                ("Web Technology Lab", "A"),
            ]
        },
        {
            "email": "anitha.rao@studentmetrics.edu",
            "name": "Prof. Anitha Rao",
            "picture": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150",
            "emp_id": "LEC002",
            "dept": "Computer Science & Engineering",
            "qual": "M.Tech, Ph.D in Theoretical CS",
            "phone": "+91 98450 22334",
            "verified": True,
            "assignments": [
                ("Theory of Computation", "A"),
                ("Theory of Computation", "B"),
                ("Theory of Computation", "C"),
            ]
        },
        {
            "email": "sunita.nair@studentmetrics.edu",
            "name": "Prof. Sunita Nair",
            "picture": "https://images.unsplash.com/photo-1580894732526-704f147e050b?w=150",
            "emp_id": "LEC003",
            "dept": "Computer Science & Engineering",
            "qual": "M.Tech, Ph.D in Computer Networks",
            "phone": "+91 98450 33445",
            "verified": True,
            "assignments": [
                ("Computer Networks", "A"),
                ("Computer Networks", "B"),
                ("Computer Networks", "C"),
            ]
        },
        {
            "email": "rajesh.k@studentmetrics.edu",
            "name": "Prof. Rajesh Kulkarni",
            "picture": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
            "emp_id": "LEC004",
            "dept": "Humanities & Research",
            "qual": "Ph.D. in Research Methodology & IPR",
            "phone": "+91 98450 44556",
            "verified": True,
            "assignments": [
                ("Research Methodology and IPR", "A"),
                ("Research Methodology and IPR", "C"),
            ]
        },
        {
            "email": "meera.shenoy@studentmetrics.edu",
            "name": "Prof. Meera Shenoy",
            "picture": "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150",
            "emp_id": "LEC005",
            "dept": "Environmental Science & Management",
            "qual": "M.Sc, Ph.D in Environmental Engineering",
            "phone": "+91 98450 55667",
            "verified": True,
            "assignments": [
                ("Environmental Studies and E-waste Management", "A"),
                ("Environmental Studies and E-waste Management", "B"),
            ]
        },
        {
            "email": "chetan.joshi@studentmetrics.edu",
            "name": "Dr. Chetan Joshi",
            "picture": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150",
            "emp_id": "LEC006",
            "dept": "Computer Science & Engineering",
            "qual": "Ph.D. in Distributed Systems",
            "phone": "+91 98450 66778",
            "verified": False,
            "assignments": [
                ("Professional Elective Course", "B"),
                ("Mini Project", "B"),
            ]
        }
    ]

    lecturer_objs = {}
    for l_data in lecturers_def:
        user = User(
            email=l_data["email"],
            name=l_data["name"],
            picture=l_data["picture"],
            role="lecturer",
            password_hash=hash_password("lecturer123"),
            is_active=True,
            created_at=datetime.utcnow()
        )
        db.add(user)
        db.flush()

        lec = Lecturer(
            user_id=user.id,
            employee_id=l_data["emp_id"],
            department=l_data["dept"],
            qualification=l_data["qual"],
            phone=l_data["phone"],
            is_verified=l_data["verified"],
            is_active=True,
            created_at=datetime.utcnow()
        )
        db.add(lec)
        db.flush()
        lecturer_objs[l_data["emp_id"]] = lec

        for sub_name, sec in l_data["assignments"]:
            if sub_name in subjects:
                assignment = SubjectAssignment(
                    lecturer_id=lec.id,
                    subject_id=subjects[sub_name].id,
                    section=sec
                )
                db.add(assignment)

    db.commit()

    # ====================================================
    # 4. CREATE STUDENT USERS & LINK TO STUDENTS
    # ====================================================
    all_db_students = db.query(Student).order_by(Student.id).all()
    demo_student_configs = [
        {"usn": "1MS24CS001", "email": "aarav.sharma@studentmetrics.edu", "pic": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150"},
        {"usn": "1MS24CS002", "email": "pooja.hegde@studentmetrics.edu", "pic": "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150"},
        {"usn": "1MS24CS015", "email": "rohan.verma@studentmetrics.edu", "pic": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150"},
        {"usn": "1MS24CS061", "email": "secb.student@studentmetrics.edu", "pic": "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150"},
        {"usn": "1MS24CS121", "email": "secc.student@studentmetrics.edu", "pic": "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150"},
    ]

    student_objs = {}
    for cfg in demo_student_configs:
        st_match = next((s for s in all_db_students if s.usn == cfg["usn"]), None)
        if st_match:
            user = User(
                email=cfg["email"],
                name=st_match.name,
                picture=cfg["pic"],
                role="student",
                password_hash=hash_password("student123"),
                is_active=True,
                created_at=datetime.utcnow()
            )
            db.add(user)
            db.flush()
            st_match.user_id = user.id
            student_objs[cfg["usn"]] = st_match

    db.commit()

    sample_student_1 = student_objs.get("1MS24CS001") or all_db_students[0]
    sample_student_2 = student_objs.get("1MS24CS002") or all_db_students[1]
    sample_student_3 = student_objs.get("1MS24CS015") or all_db_students[2]

    primary_lecturer = lecturer_objs["LEC001"]  # Dr. Vikram Hegde

    # ====================================================
    # 5. CREATE ONLINE TESTS & MCQS (VTU V-SEM)
    # ====================================================
    test_1 = OnlineTest(
        title="BCS501: Software Engineering & Project Management Quiz 1",
        subject_id=se_sub.id,
        section="All",
        created_by=primary_lecturer.id,
        duration_minutes=20,
        total_marks=10.0,
        passing_marks=5.0,
        is_active=True,
        created_at=datetime.utcnow() - timedelta(days=5)
    )
    db.add(test_1)
    db.flush()

    q_data_1 = [
        {
            "q": "Which software process model uses short iterative sprints with continuous stakeholder feedback?",
            "a": "Waterfall Model", "b": "Agile Scrum Model", "c": "V-Model", "d": "Spiral Static Model", "ans": "B",
            "exp": "Agile Scrum uses time-boxed iterations (sprints) to deliver increments and incorporate feedback."
        },
        {
            "q": "In Software Project Management, what does the Critical Path Method (CPM) identify?",
            "a": "Shortest sequence of tasks", "b": "Longest sequence of dependent tasks determining minimum project duration", "c": "Tasks with highest budget", "d": "Optional testing tasks", "ans": "B",
            "exp": "The critical path has zero slack and determines the minimum time needed to complete the project."
        },
        {
            "q": "Which UML diagram captures dynamic object interactions arranged in time sequence?",
            "a": "Sequence Diagram", "b": "Class Diagram", "c": "Component Diagram", "d": "Deployment Diagram", "ans": "A",
            "exp": "Sequence diagrams depict time-ordered messages exchanged between objects/lifelines."
        },
        {
            "q": "Which testing level validates the entire integrated system against Software Requirements Specification (SRS)?",
            "a": "Unit Testing", "b": "System Testing", "c": "Alpha Syntax Check", "d": "Code Review", "ans": "B",
            "exp": "System testing verifies end-to-end compliance with functional and non-functional requirements."
        },
        {
            "q": "What metric measures the size and complexity of a software system from the user's functional perspective?",
            "a": "Lines of Code (LOC)", "b": "Function Points (FP)", "c": "Cyclomatic Loops", "d": "CPU Cycles", "ans": "B",
            "exp": "Function Point analysis estimates software size based on inputs, outputs, inquiries, and files."
        }
    ]

    for q in q_data_1:
        db.add(TestQuestion(
            test_id=test_1.id,
            question_text=q["q"],
            option_a=q["a"],
            option_b=q["b"],
            option_c=q["c"],
            option_d=q["d"],
            correct_option=q["ans"],
            explanation=q["exp"],
            marks=2.0
        ))

    test_2 = OnlineTest(
        title="BCS503: Theory of Computation - Automata & Regular Languages",
        subject_id=toc_sub.id,
        section="A",
        created_by=lecturer_objs["LEC002"].id,
        duration_minutes=25,
        total_marks=10.0,
        passing_marks=5.0,
        is_active=True,
        created_at=datetime.utcnow() - timedelta(days=2)
    )
    db.add(test_2)
    db.flush()

    q_data_2 = [
        {
            "q": "Which class of formal languages is accepted by a Deterministic Finite Automaton (DFA)?",
            "a": "Regular Languages", "b": "Context-Free Languages", "c": "Context-Sensitive Languages", "d": "Recursively Enumerable Languages", "ans": "A",
            "exp": "DFAs, NFAs, and Regular Expressions all recognize exactly the class of Regular Languages."
        },
        {
            "q": "What additional memory structure gives a Pushdown Automaton (PDA) more power than a Finite Automaton?",
            "a": "Stack", "b": "Queue", "c": "Two-way Tape", "d": "Hash Table", "ans": "A",
            "exp": "A PDA uses an unbounded LIFO stack to recognize Context-Free Languages."
        },
        {
            "q": "According to the Pumping Lemma, regular languages are primarily checked for:",
            "a": "Non-regularity proofs by contradiction", "b": "Time complexity optimization", "c": "Turing completeness", "d": "Deadlock detection", "ans": "A",
            "exp": "The Pumping Lemma provides a necessary condition used to prove a language is NOT regular."
        },
        {
            "q": "Which computing model defines the Church-Turing Thesis for algorithmic computability?",
            "a": "Mealy Machine", "b": "Turing Machine", "c": "Moore Machine", "d": "Linear Bounded Automaton", "ans": "B",
            "exp": "A Turing Machine captures the mathematical definition of any effective computable procedure."
        },
        {
            "q": "Is the Halting Problem for arbitrary Turing Machines decidable?",
            "a": "No, it is undecidable", "b": "Yes, in polynomial time", "c": "Yes, using a PDA", "d": "Only for finite alphabets", "ans": "A",
            "exp": "Alan Turing proved via diagonalization that no general algorithm can solve the Halting Problem."
        }
    ]

    for q in q_data_2:
        db.add(TestQuestion(
            test_id=test_2.id,
            question_text=q["q"],
            option_a=q["a"],
            option_b=q["b"],
            option_c=q["c"],
            option_d=q["d"],
            correct_option=q["ans"],
            explanation=q["exp"],
            marks=2.0
        ))

    db.commit()

    db.add(StudentTestAttempt(
        test_id=test_1.id,
        student_id=sample_student_1.id,
        score=10.0,
        total_marks=10.0,
        passed=True,
        answers_json=json.dumps({"1": "B", "2": "B", "3": "A", "4": "B", "5": "B"}),
        submitted_at=datetime.utcnow() - timedelta(days=3)
    ))
    db.add(StudentTestAttempt(
        test_id=test_1.id,
        student_id=sample_student_2.id,
        score=8.0,
        total_marks=10.0,
        passed=True,
        answers_json=json.dumps({"1": "B", "2": "B", "3": "A", "4": "A", "5": "B"}),
        submitted_at=datetime.utcnow() - timedelta(days=2)
    ))

    # ====================================================
    # 6. CREATE STUDY PROOFS
    # ====================================================
    proofs_data = [
        {
            "student": sample_student_1,
            "subject": se_sub,
            "title": "BCS501: COCOMO Cost Estimation & Sprint Velocity Notes",
            "desc": "Handwritten derivations for Basic/Intermediate COCOMO effort models and Agile burn-down charts.",
            "url": "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800",
            "type": "image",
            "duration": 90,
            "status": "Verified",
            "feedback": "Clear breakdown of COCOMO cost drivers and sprint tracking metrics.",
            "verifier": primary_lecturer
        },
        {
            "student": sample_student_2,
            "subject": toc_sub,
            "title": "BCS503: NFA to DFA Subset Construction Practice",
            "desc": "Completed 10 conversion exercises including epsilon-closure minimization tables.",
            "url": "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800",
            "type": "image",
            "duration": 60,
            "status": "Pending",
            "feedback": None,
            "verifier": None
        },
        {
            "student": sample_student_3,
            "subject": cn_sub,
            "title": "BCS502: TCP Three-Way Handshake & Subnetting Lab Log",
            "desc": "Wireshark packet capture summary and CIDR subnet mask calculations.",
            "url": "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800",
            "type": "image",
            "duration": 45,
            "status": "Resubmission Required",
            "feedback": "Please attach the CIDR broadcast address calculations and resubmit.",
            "verifier": lecturer_objs["LEC003"]
        }
    ]

    for p in proofs_data:
        db.add(StudyProof(
            student_id=p["student"].id,
            subject_id=p["subject"].id,
            title=p["title"],
            description=p["desc"],
            file_url=p["url"],
            file_type=p["type"],
            study_duration_minutes=p["duration"],
            status=p["status"],
            feedback=p["feedback"],
            verified_by=p["verifier"].id if p["verifier"] else None,
            verified_at=datetime.utcnow() - timedelta(days=1) if p["status"] == "Verified" else None,
            created_at=datetime.utcnow() - timedelta(days=2)
        ))

    # ====================================================
    # 7. CREATE DOUBTS & REPLIES
    # ====================================================
    d1 = Doubt(
        student_id=sample_student_1.id,
        subject_id=se_sub.id,
        section=sample_student_1.section,
        title="Difference between Coupling and Cohesion in Software Architecture (BCS501)",
        description="Why is high cohesion and low coupling preferred when designing modular microservices?",
        file_url=None,
        status="Answered",
        created_at=datetime.utcnow() - timedelta(days=3)
    )
    db.add(d1)
    db.flush()

    db.add(DoubtReply(
        doubt_id=d1.id,
        user_id=primary_lecturer.user_id,
        message="High cohesion keeps closely related responsibilities inside one module, while low coupling minimizes dependencies between modules so changes remain isolated and easy to test.",
        created_at=datetime.utcnow() - timedelta(days=2)
    ))

    d2 = Doubt(
        student_id=sample_student_2.id,
        subject_id=toc_sub.id,
        section=sample_student_2.section,
        title="Converting Context-Free Grammar (CFG) to Chomsky Normal Form (BCS503)",
        description="In what exact order should we eliminate epsilon productions, unit productions, and useless symbols?",
        file_url=None,
        status="Pending",
        created_at=datetime.utcnow() - timedelta(hours=8)
    )
    db.add(d2)

    # ====================================================
    # 8. CREATE STUDY MATERIALS FOR FAST, AVERAGE & SLOW
    # ====================================================
    materials_data = [
        {
            "title": "BCS501: Software Architecture & Agile Metrics Advanced Guide",
            "subj": se_sub, "sec": "All", "cat": "Fast Learner", "type": "Notes",
            "desc": "Covers architectural patterns, COCOMO-II estimation, and automated CI/CD quality gates.",
            "url": "https://example.com/materials/bcs501-advanced.pdf"
        },
        {
            "title": "BCS503: Advanced Automata, Turing Reducibility & P vs NP",
            "subj": toc_sub, "sec": "All", "cat": "Fast Learner", "type": "Exercise",
            "desc": "Rice's theorem proofs, polynomial-time reductions, and decidability problem sets.",
            "url": "https://example.com/materials/bcs503-advanced.pdf"
        },
        {
            "title": "BCS502: Computer Networks Question Bank & TCP/IP Solutions",
            "subj": cn_sub, "sec": "All", "cat": "Average Learner", "type": "Question Paper",
            "desc": "Solved problems on Subnetting, Dijkstra Link-State routing, and Congestion Control.",
            "url": "https://example.com/materials/bcs502-question-bank.pdf"
        },
        {
            "title": "BCSL504: Web Technology Lab HTML5, CSS3 & REST API Guide",
            "subj": wt_sub, "sec": "All", "cat": "Average Learner", "type": "Study Schedule",
            "desc": "Step-by-step lab manual for responsive layouts, DOM events, and Node/React integration.",
            "url": "https://example.com/materials/bcsl504-lab-manual.pdf"
        },
        {
            "title": "BCS501: Software Engineering Simplified Foundations & Diagrams",
            "subj": se_sub, "sec": "All", "cat": "Slow Learner", "type": "Notes",
            "desc": "Clear diagrams for SDLC phases, DFD levels, and black-box/white-box testing examples.",
            "url": "https://example.com/materials/bcs501-foundations.pdf"
        },
        {
            "title": "BCS503: Theory of Computation Step-by-Step Solved Examples",
            "subj": toc_sub, "sec": "All", "cat": "Slow Learner", "type": "Exercise",
            "desc": "Solved DFA/NFA constructions, CFG derivations, and PDA transitions.",
            "url": "https://example.com/materials/bcs503-remedial.pdf"
        }
    ]

    for m in materials_data:
        if m["subj"]:
            db.add(StudyMaterial(
                title=m["title"],
                subject_id=m["subj"].id,
                section=m["sec"],
                learner_category=m["cat"],
                material_type=m["type"],
                file_url=m["url"],
                description=m["desc"],
                uploaded_by=primary_lecturer.user_id,
                created_at=datetime.utcnow() - timedelta(days=4)
            ))

    # ====================================================
    # 9. CREATE PREVIOUS YEAR QUESTION PAPERS (VTU V-SEM)
    # ====================================================
    papers_data = [
        {"title": "BCS501 Software Engineering & Project Management - VTU Exam 2025", "subj": se_sub, "year": "2025"},
        {"title": "BCS502 Computer Networks - VTU Exam 2025", "subj": cn_sub, "year": "2025"},
        {"title": "BCS503 Theory of Computation - VTU Exam 2025", "subj": toc_sub, "year": "2025"},
        {"title": "BRMK557 Research Methodology and IPR - VTU Exam 2024", "subj": rm_sub, "year": "2024"},
        {"title": "BCS508 Environmental Studies and E-waste Management - VTU Exam 2024", "subj": es_sub, "year": "2024"},
        {"title": "BCS515x Professional Elective Course - VTU Model Paper 2025", "subj": pec_sub, "year": "2025"},
    ]

    for p in papers_data:
        if p["subj"]:
            db.add(PreviousYearPaper(
                title=p["title"],
                subject_id=p["subj"].id,
                semester=5,
                academic_year=p["year"],
                file_url=f"https://example.com/papers/{p['subj'].code.lower()}_{p['year']}.pdf",
                uploaded_by=admin_user.id,
                created_at=datetime.utcnow() - timedelta(days=10)
            ))

    # ====================================================
    # 10. CREATE WEEKLY TIMETABLE FOR SECTIONS A, B, C
    # ====================================================
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    periods = [
        ("09:00 AM", "10:00 AM", se_sub, "Dr. Vikram Hegde", "CR-501"),
        ("10:00 AM", "11:00 AM", cn_sub, "Prof. Sunita Nair", "CR-501"),
        ("11:15 AM", "12:15 PM", toc_sub, "Prof. Anitha Rao", "CR-501"),
        ("01:15 PM", "02:15 PM", wt_sub, "Dr. Vikram Hegde", "Web-Lab-2"),
        ("02:15 PM", "03:15 PM", rm_sub, "Prof. Rajesh Kulkarni", "CR-501"),
        ("03:15 PM", "04:15 PM", es_sub, "Prof. Meera Shenoy", "CR-501"),
    ]

    for sec in ["A", "B", "C"]:
        for d in days:
            for p in periods:
                if p[2]:
                    db.add(Timetable(
                        section=sec,
                        day_of_week=d,
                        start_time=p[0],
                        end_time=p[1],
                        subject_id=p[2].id,
                        lecturer_name=p[3],
                        room_number=p[4]
                    ))

    # ====================================================
    # 11. CREATE NOTIFICATIONS & ACTIVITY LOGS
    # ====================================================
    db.add(Notification(
        user_id=sample_student_1.user_id,
        title="Assessment Scheduled",
        message="BCS501 Software Engineering & Project Management Quiz 1 is now live!",
        link="/student/tests",
        is_read=False,
        created_at=datetime.utcnow() - timedelta(hours=5)
    ))
    db.add(Notification(
        user_id=sample_student_1.user_id,
        title="Study Proof Approved",
        message="Dr. Vikram Hegde has verified your BCS501 COCOMO notes.",
        link="/student/proofs",
        is_read=True,
        created_at=datetime.utcnow() - timedelta(days=1)
    ))
    db.add(Notification(
        user_id=primary_lecturer.user_id,
        title="Pending Study Proofs",
        message="You have new study proofs awaiting verification.",
        link="/lecturer/proofs",
        is_read=False,
        created_at=datetime.utcnow() - timedelta(hours=2)
    ))
    db.add(Notification(
        user_id=admin_user.id,
        title="Lecturer Verification Request",
        message="Dr. Chetan Joshi (LEC006) submitted verification documents.",
        link="/admin/lecturers",
        is_read=False,
        created_at=datetime.utcnow() - timedelta(hours=3)
    ))

    db.add(ActivityLog(
        user_id=admin_user.id,
        user_name="Dr. S. K. Sharma (Admin)",
        action="Curriculum Configured",
        details="Configured VTU V Semester B.E. CSE (2022 Scheme) subjects across Sections A, B, and C.",
        created_at=datetime.utcnow() - timedelta(days=5)
    ))
    db.add(ActivityLog(
        user_id=primary_lecturer.user_id,
        user_name="Dr. Vikram Hegde (Lecturer)",
        action="Created Online Test",
        details="Published BCS501 Software Engineering Quiz 1 (5 Questions, 10 Marks).",
        created_at=datetime.utcnow() - timedelta(days=5)
    ))
    db.add(ActivityLog(
        user_id=sample_student_1.user_id,
        user_name="Aarav Sharma (Student)",
        action="Completed Assessment",
        details="Scored 10/10 in BCS501 Software Engineering Quiz 1.",
        created_at=datetime.utcnow() - timedelta(days=3)
    ))

    db.commit()
    ensure_vtu_upgrade_data(db)
    print("Portal seed data successfully initialized!")


def ensure_vtu_upgrade_data(db: Session):
    """
    Idempotently upgrades an existing or newly seeded DB with:
    1. Individual User accounts for every student (no shared student account).
    2. All 6 real attached BCS501 PDFs & real PDF files for other VTU subjects + modules.
    3. Full Monday-Saturday timetable with Periods, Morning Break & Lunch Break.
    4. Strictly subject-specific Online Tests across BCS501, BCS502, BCS503, BCSL504, BRMK557.
    5. Subject-wise AttendanceRecord history aligned with Student.attendance.
    """
    subjects = {s.name: s for s in db.query(Subject).all()}
    se_sub = subjects.get("Software Engineering & Project Management")
    cn_sub = subjects.get("Computer Networks")
    toc_sub = subjects.get("Theory of Computation")
    wt_sub = subjects.get("Web Technology Lab")
    pec_sub = subjects.get("Professional Elective Course")
    mp_sub = subjects.get("Mini Project")
    rm_sub = subjects.get("Research Methodology and IPR")
    es_sub = subjects.get("Environmental Studies and E-waste Management")
    mc_sub = subjects.get("NSS / Physical Education / Yoga")

    lecs = {l.employee_id: l for l in db.query(Lecturer).all()}
    lec_primary = lecs.get("LEC001") or db.query(Lecturer).first()
    lec_toc = lecs.get("LEC002") or lec_primary
    lec_cn = lecs.get("LEC003") or lec_primary
    lec_rm = lecs.get("LEC004") or lec_primary
    lec_es = lecs.get("LEC005") or lec_primary
    lec_pec = lecs.get("LEC006") or lec_primary
    admin_user = db.query(User).filter(User.role == "admin").first()
    uploader_uid = lec_primary.user_id if lec_primary else (admin_user.id if admin_user else None)

    if lec_primary:
        changed_lec = False
        if not lec_primary.is_verified:
            lec_primary.is_verified = True
            changed_lec = True
        if not lec_primary.is_active:
            lec_primary.is_active = True
            changed_lec = True
        if lec_primary.user and lec_primary.user.name == "Google Student Account":
            lec_primary.user.name = "Dr. Vikram Hegde"
            changed_lec = True
        if changed_lec:
            db.commit()

    # ----------------------------------------------------
    # 1. INDIVIDUAL STUDENT ACCOUNTS FOR ALL STUDENTS
    # ----------------------------------------------------
    unlinked_students = db.query(Student).filter(Student.user_id == None).order_by(Student.id).all()
    if unlinked_students:
        existing_emails = {r[0].lower() for r in db.query(User.email).all() if r[0]}
        default_pw_hash = hash_password("student123")
        created_count = 0
        for st in unlinked_students:
            email_addr = f"{st.usn.lower()}@studentmetrics.edu"
            if email_addr in existing_emails:
                existing_u = db.query(User).filter(User.email == email_addr).first()
                if existing_u:
                    st.user_id = existing_u.id
                continue
            u = User(
                email=email_addr,
                name=st.name,
                role="student",
                password_hash=default_pw_hash,
                is_active=True,
                created_at=datetime.utcnow()
            )
            db.add(u)
            db.flush()
            st.user_id = u.id
            existing_emails.add(email_addr)
            created_count += 1
        if created_count > 0:
            db.commit()
            print(f"Provisioned {created_count} individual student login accounts.")

    # ----------------------------------------------------
    # 2. REAL STUDY MATERIALS (INCLUDING ALL 6 ATTACHED BCS501 PDFs) + PAPERS
    # ----------------------------------------------------
    legacy_url_fixes = {
        "https://example.com/materials/bcs501-advanced.pdf": ("/uploads/materials/BCS501_Module_3_Pressman_Ch3_Ch4.pdf", "Module 3"),
        "https://example.com/materials/bcs501-foundations.pdf": ("/uploads/materials/BCS501_Module_1_Intro_and_Process_Models.pdf", "Module 1"),
        "https://example.com/materials/bcs502-question-bank.pdf": ("/uploads/materials/BCS502_Module_1_Network_Layers_and_Subnetting.pdf", "Module 1"),
        "https://example.com/materials/bcs503-advanced.pdf": ("/uploads/materials/BCS503_Module_1_Automata_and_Formal_Languages.pdf", "Module 2"),
        "https://example.com/materials/bcs503-remedial.pdf": ("/uploads/materials/BCS503_Module_1_Automata_and_Formal_Languages.pdf", "Module 1"),
        "https://example.com/materials/bcsl504-lab-manual.pdf": ("/uploads/materials/BCSL504_Web_Technology_Lab_Manual.pdf", "Module 1"),
    }
    mat_updated = False
    for mat in db.query(StudyMaterial).all():
        if mat.file_url in legacy_url_fixes:
            new_url, new_mod = legacy_url_fixes[mat.file_url]
            mat.file_url = new_url
            mat.module = new_mod
            mat_updated = True
        elif not mat.module:
            mat.module = "General"
            mat_updated = True
    if mat_updated:
        db.commit()

    real_materials_catalog = [
        # All 6 Attached BCS501 PDFs
        {
            "title": "BCS501 Module 1 Notes: Introduction & Software Process Models",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "/uploads/materials/BCS501_Module_1_Intro_and_Process_Models.pdf",
            "desc": "Comprehensive VTU BCS501 Module 1 lecture notes covering software engineering fundamentals, process frameworks, Waterfall, Incremental, Evolutionary, Spiral, and Concurrent process models."
        },
        {
            "title": "BCS501 Module 1 Textbook: Software & Process Models (Pressman Ch 1-2)",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Textbook", "module": "Module 1",
            "url": "/uploads/materials/BCS501_Module_1_Pressman_Ch1_Ch2.pdf",
            "desc": "Official Pressman reference textbook chapters for BCS501 Module 1: The Nature of Software, Software Engineering Practice, and Generic Process Models."
        },
        {
            "title": "BCS501 Module 2 Notes: Understanding Requirements & Analysis Classes",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 2",
            "url": "/uploads/materials/BCS501_Module_2_Requirements_and_Classes.pdf",
            "desc": "VTU BCS501 Module 2 notes covering Requirements Engineering tasks, Elicitation, SRS, Scenario-based modeling, Use Cases, Data & Class modeling."
        },
        {
            "title": "BCS501 Module 2 Textbook: Requirements Modeling & Flow (Pressman Ch 5-7)",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Textbook", "module": "Module 2",
            "url": "/uploads/materials/BCS501_Module_2_Pressman_Ch5_to_Ch7.pdf",
            "desc": "Detailed Pressman textbook chapters (Chapters 5, 6, and 7) covering Requirements Validation, Scenario/Class modeling, Flow/Behavioral models, and WebApp requirements."
        },
        {
            "title": "BCS501 Module 3 Notes: Agile Development & Engineering Principles",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 3",
            "url": "/uploads/materials/BCS501_Module_3_Agile_and_Principles.pdf",
            "desc": "VTU BCS501 Module 3 lecture notes covering Agility, Extreme Programming (XP), Scrum sprints, Kanban, and Core Software Engineering Practice Principles."
        },
        {
            "title": "BCS501 Module 3 Textbook: Agile Process & Principles (Pressman Ch 3-4)",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Textbook", "module": "Module 3",
            "url": "/uploads/materials/BCS501_Module_3_Pressman_Ch3_Ch4.pdf",
            "desc": "Pressman reference textbook chapters 3 & 4 covering Agile Manifesto, Agile Process Models (XP, ASD, Scrum, DSDM, Crystal), and Principles that Guide Practice."
        },
        # Supporting VTU V-Sem Materials
        {
            "title": "BCS502 Module 1-2 Notes: OSI/TCP-IP, Subnetting & Routing Protocols",
            "subj": cn_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "/uploads/materials/BCS502_Module_1_Network_Layers_and_Subnetting.pdf",
            "desc": "Unit-wise Computer Networks guide covering IPv4 CIDR subnetting, framing, CRC, Distance Vector & Link-State routing, and TCP congestion control."
        },
        {
            "title": "BCS503 Module 1 Workbook: DFA, NFA, Pumping Lemma & CFG",
            "subj": toc_sub, "sec": "All", "cat": "All", "type": "Exercise", "module": "Module 1",
            "url": "/uploads/materials/BCS503_Module_1_Automata_and_Formal_Languages.pdf",
            "desc": "Worked examples on NFA to DFA subset construction, Regular Expressions, Context-Free Grammars, CNF conversion, and PDA transitions."
        },
        {
            "title": "BCSL504 Practical Lab Manual: HTML5, CSS3, DOM & REST APIs",
            "subj": wt_sub, "sec": "All", "cat": "All", "type": "Study Schedule", "module": "Module 1",
            "url": "/uploads/materials/BCSL504_Web_Technology_Lab_Manual.pdf",
            "desc": "Complete VTU Web Technology Lab experiment manual with structured exercises for responsive web layouts, JS DOM events, and REST APIs."
        },
        {
            "title": "BRMK557 Module 1 Notes: Research Design, Ethics & IPR Patents",
            "subj": rm_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "/uploads/materials/BRMK557_Module_1_Research_Methodology_and_IPR.pdf",
            "desc": "Module 1 notes on engineering research formulation, hypothesis testing, publication ethics, patents, copyrights, and trademarks."
        },
        {
            "title": "BCS508 Module 1 Guide: Environmental Sustainability & E-Waste Rules",
            "subj": es_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "/uploads/materials/BCS508_Module_1_Environmental_Studies_Ewaste.pdf",
            "desc": "Study guide covering ecosystems, renewable energy, pollution abatement, and Indian E-Waste Management & EPR regulations."
        },
        {
            "title": "BCS515x Module 1 Primer: Cloud Architecture & Distributed Consensus",
            "subj": pec_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "/uploads/materials/BCS515x_Professional_Elective_Overview.pdf",
            "desc": "Professional Elective study notes on virtualization, container orchestration, CAP theorem, and distributed fault tolerance."
        },
        # VTUAdda Sem-5 AIML & CSE Module 1-5 + Complete Notes Integration
        {
            "title": "BCS501 Module 4 Notes (VTUAdda): Architectural & Component Design",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 4",
            "url": "https://drive.google.com/file/d/1udAdiunrS9eJLwrVz0jXRCHYS2ZP98WZ/view?usp=drivesdk",
            "desc": "VTUAdda BCS501 Module 4 lecture PDF covering software architecture styles, component-level design, and design patterns."
        },
        {
            "title": "BCS501 Module 5 Notes (VTUAdda): Software Testing & Quality Management",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 5",
            "url": "https://drive.google.com/file/d/17tvA4FrZHGGxA9Rdm5-gMXLgZt3-u1jj/view?usp=drivesdk",
            "desc": "VTUAdda BCS501 Module 5 lecture PDF covering software testing strategies, unit/integration testing, metrics, and project management."
        },
        {
            "title": "BCS501 Complete Notes Compendium (VTUAdda 2022 Scheme)",
            "subj": se_sub, "sec": "All", "cat": "All", "type": "Textbook", "module": "Complete Notes",
            "url": "https://drive.google.com/file/d/1o0inQQgCoc7fUMvSbn4gETtC1221mSST/view?usp=drivesdk",
            "desc": "Full 5-module consolidated VTUAdda textbook/notes compilation for BCS501 Software Engineering & Project Management."
        },
        {
            "title": "BCS502 Module 1 Notes (VTUAdda): Physical & Data Link Layers",
            "subj": cn_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "https://drive.google.com/file/d/1bh8B4iIvqS2AtnKJED5t0jvA7OYk-wrg/view?usp=drivesdk",
            "desc": "VTUAdda BCS502 Module 1 PDF covering network models, framing, error detection, and MAC sublayer protocols."
        },
        {
            "title": "BCS502 Module 2 Notes (VTUAdda): Network Layer & IP Addressing",
            "subj": cn_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 2",
            "url": "https://drive.google.com/file/d/1XmMDI-bAdgsv4LpaHjh1Tb2wPbkirFQY/view?usp=drivesdk",
            "desc": "VTUAdda BCS502 Module 2 PDF covering IPv4/IPv6 addressing, CIDR subnetting, NAT, and packet forwarding."
        },
        {
            "title": "BCS502 Module 3 Notes (VTUAdda): Routing Algorithms & OSPF/BGP",
            "subj": cn_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 3",
            "url": "https://drive.google.com/file/d/1pJ5gnCCpC4AvN4i6FJrhOYldi4xgf3Mz/view?usp=drivesdk",
            "desc": "VTUAdda BCS502 Module 3 PDF covering Distance Vector, Link State, OSPF, BGP, and multicast routing."
        },
        {
            "title": "BCS502 Module 4 Notes (VTUAdda): Transport Layer, TCP & Congestion Control",
            "subj": cn_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 4",
            "url": "https://drive.google.com/file/d/1xqaXR3ngAa2vV-k0nr30d37WYT1p2LWa/view?usp=drivesdk",
            "desc": "VTUAdda BCS502 Module 4 PDF covering UDP, TCP reliable transfer, flow control, and congestion control."
        },
        {
            "title": "BCS502 Module 5 Notes (VTUAdda): Application Layer Protocols (HTTP, DNS, SMTP)",
            "subj": cn_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 5",
            "url": "https://drive.google.com/file/d/1Q6tiV37yNwhVqPpdBn6ZDA1dggtjJ-En/view?usp=drivesdk",
            "desc": "VTUAdda BCS502 Module 5 PDF covering HTTP, FTP, SMTP, DNS, and socket application architectures."
        },
        {
            "title": "BCS502 Complete Computer Networks Reference Notes (VTUAdda)",
            "subj": cn_sub, "sec": "All", "cat": "All", "type": "Textbook", "module": "Complete Notes",
            "url": "https://drive.google.com/file/d/1S1ppsx6pcVSVG53sb5tkhReAyfgRqomF/view?usp=drivesdk",
            "desc": "Comprehensive consolidated BCS502 Computer Networks textbook & module notes compilation from VTUAdda."
        },
        {
            "title": "BCS503 Module 1 Notes (VTUAdda): Finite Automata (DFA & NFA)",
            "subj": toc_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "https://drive.google.com/file/d/1mPkfWZ3pMTDH6YtnrTCiWI5ykJnpieNq/view?usp=drivesdk",
            "desc": "VTUAdda BCS503 Module 1 PDF covering DFA, NFA, epsilon-NFA equivalence, and minimization."
        },
        {
            "title": "BCS503 Module 2 Notes (VTUAdda): Regular Expressions & Pumping Lemma",
            "subj": toc_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 2",
            "url": "https://drive.google.com/file/d/1gYW1HxVIgXYaRCB-sqX9EB_p_e7YtmLO/view?usp=drivesdk",
            "desc": "VTUAdda BCS503 Module 2 PDF covering regular languages, closure properties, and Pumping Lemma proofs."
        },
        {
            "title": "BCS503 Module 3 Notes (VTUAdda): Context-Free Grammars & Parse Trees",
            "subj": toc_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 3",
            "url": "https://drive.google.com/file/d/1gy4SbtC3CgZ83mvD-dDMbjen8Ry3xwSw/view?usp=drivesdk",
            "desc": "VTUAdda BCS503 Module 3 PDF covering CFG derivations, ambiguity removal, and Pushdown Automata."
        },
        {
            "title": "BCS503 Module 4 Notes (VTUAdda): Normal Forms (CNF & GNF) & CFL Properties",
            "subj": toc_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 4",
            "url": "https://drive.google.com/file/d/1cI5_MPMsCfxxEy0c9qw8a1K0OP6YjadG/view?usp=drivesdk",
            "desc": "VTUAdda BCS503 Module 4 PDF covering grammar simplification, Chomsky/Greibach Normal Forms, and CFL pumping lemma."
        },
        {
            "title": "BCS503 Module 5 Notes (VTUAdda): Turing Machines & Undecidability",
            "subj": toc_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 5",
            "url": "https://drive.google.com/file/d/1PWO9aqQsuxYyIrmSd0SWXTK20BGWsh0P/view?usp=drivesdk",
            "desc": "VTUAdda BCS503 Module 5 PDF covering Turing Machines, Church-Turing thesis, decidability, and halting problem."
        },
        {
            "title": "BCS503 Full Theory of Computation Notes (VTUAdda)",
            "subj": toc_sub, "sec": "All", "cat": "All", "type": "Textbook", "module": "Complete Notes",
            "url": "https://drive.google.com/file/d/1RcD5xYP9IuQsYpNZHaM3xd5b3OPPfCCP/view?usp=drivesdk",
            "desc": "Complete VTUAdda Theory of Computation (BCS503) notes and solved derivations compendium."
        },
        {
            "title": "BRMK557 Module 1 Notes (VTUAdda): Foundations of Research",
            "subj": rm_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "https://drive.google.com/file/d/1-IiRTDQia62Qibtbz0Z6vhqTfrq82fkF/view?usp=drivesdk",
            "desc": "VTUAdda BRMK557 Module 1 PDF covering engineering research objectives, literature review, and problem formulation."
        },
        {
            "title": "BRMK557 Module 2 Notes (VTUAdda): Research Design & Ethics",
            "subj": rm_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 2",
            "url": "https://drive.google.com/file/d/1xZo5etGM1jMlYM6eyjMOC-oTGha4PLkp/view?usp=drivesdk",
            "desc": "VTUAdda BRMK557 Module 2 PDF covering experimental design, plagiarism checks, and citation ethics."
        },
        {
            "title": "BRMK557 Module 3 Notes (VTUAdda): Technical Writing & Patents",
            "subj": rm_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 3",
            "url": "https://drive.google.com/file/d/1i7g9I8CL_tJ7TV7PpcJMW7U3BkX2V00c/view?usp=drivesdk",
            "desc": "VTUAdda BRMK557 Module 3 PDF covering manuscript structure, patent filing workflow, and prior art search."
        },
        {
            "title": "BRMK557 Module 4 Notes (VTUAdda): Copyrights, Trademarks & IP Rights",
            "subj": rm_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 4",
            "url": "https://drive.google.com/file/d/1-RnaYKIRpEAM5KGUF1VvvtQd9mzHoY7M/view?usp=drivesdk",
            "desc": "VTUAdda BRMK557 Module 4 PDF covering Indian Copyright Act, trademarks, industrial designs, and licensing."
        },
        {
            "title": "BRMK557 Module 5 Notes (VTUAdda): Geographical Indications & Trade Secrets",
            "subj": rm_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 5",
            "url": "https://drive.google.com/file/d/1kf-fzZy1J6k4_iCMapvipK7U7lhuW6FK/view?usp=drivesdk",
            "desc": "VTUAdda BRMK557 Module 5 PDF covering GI registration, plant varieties, trade secrets, and IP commercialization."
        },
        {
            "title": "BRMK557 Complete Research Methodology & IPR Notes (VTUAdda)",
            "subj": rm_sub, "sec": "All", "cat": "All", "type": "Textbook", "module": "Complete Notes",
            "url": "https://drive.google.com/file/d/1dpPdN0SB4EOHvvQESRKEPTNRN1VqEyWA/view?usp=drivesdk",
            "desc": "Full 5-module BRMK557 Research Methodology & IPR textbook/notes PDF from VTUAdda."
        },
        {
            "title": "BAI515A Module 1 Notes (VTUAdda): Image Processing & Computer Vision",
            "subj": pec_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 1",
            "url": "https://drive.google.com/file/d/1rpsYH-EQ1A4wIsowssfPruvwTsRtArzT/view?usp=drive_link",
            "desc": "VTUAdda AIML Elective BAI515A (Computer Vision) Module 1 lecture PDF covering pixel transforms & filtering."
        },
        {
            "title": "BAI515A Module 2 Notes (VTUAdda): Feature Detection & Edges",
            "subj": pec_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 2",
            "url": "https://drive.google.com/file/d/1bKVh3IOmDw3JLsMzZyur-_RD2ZD3F6NS/view?usp=drive_link",
            "desc": "VTUAdda AIML Elective BAI515A Module 2 lecture PDF covering Harris corners, SIFT, and Canny edge detection."
        },
        {
            "title": "BAI515A Module 3 Notes (VTUAdda): Segmentation & Morphological Ops",
            "subj": pec_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 3",
            "url": "https://drive.google.com/file/d/1Pu-UB40MGdcAercpqPIISqYimmxeESkh/view?usp=drive_link",
            "desc": "VTUAdda AIML Elective BAI515A Module 3 PDF covering region growing, watershed, and K-means clustering."
        },
        {
            "title": "BAI515A Module 4 Notes (VTUAdda): Object Recognition & Deep CNNs",
            "subj": pec_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 4",
            "url": "https://drive.google.com/file/d/1d89AEMurZ0kYBQOl45gw-R231mZDnHmS/view?usp=drive_link",
            "desc": "VTUAdda AIML Elective BAI515A Module 4 PDF covering classifiers, convolutional architectures, and detection."
        },
        {
            "title": "BAI515A Module 5 Notes (VTUAdda): Motion Estimation & 3D Vision",
            "subj": pec_sub, "sec": "All", "cat": "All", "type": "Notes", "module": "Module 5",
            "url": "https://drive.google.com/file/d/1DbrzWcOHrLBgaWUqotYCmohasp9eRc2a/view?usp=drive_link",
            "desc": "VTUAdda AIML Elective BAI515A Module 5 PDF covering optical flow, stereo geometry, and tracking."
        },
        {
            "title": "BAIL504 Data Visualization Lab Reference Manual (VTUAdda)",
            "subj": wt_sub, "sec": "All", "cat": "All", "type": "Study Schedule", "module": "Module 2",
            "url": "https://drive.google.com/file/d/1p9nVEERNlBucDIQqOlcwLsHOhpMUOJCJ/view?usp=drivesdk",
            "desc": "VTUAdda Sem-5 AIML Laboratory reference guide for plotting, charts, and interactive visualizations."
        },
    ]

    existing_mat_urls = {m[0] for m in db.query(StudyMaterial.file_url).all()}
    added_mats = 0
    for idx, item in enumerate(real_materials_catalog):
        if item["subj"] and item["url"] not in existing_mat_urls:
            db.add(StudyMaterial(
                title=item["title"],
                subject_id=item["subj"].id,
                section=item["sec"],
                learner_category=item["cat"],
                material_type=item["type"],
                module=item["module"],
                file_url=item["url"],
                description=item["desc"],
                uploaded_by=uploader_uid,
                created_at=datetime.utcnow() - timedelta(days=max(1, 6 - (idx % 5)))
            ))
            existing_mat_urls.add(item["url"])
            added_mats += 1
    if added_mats > 0:
        db.commit()

    # Sync is_available and original_filename across all existing StudyMaterial records without creating fake PDFs
    from material_utils import validate_material_file, get_display_filename
    mat_audit_dirty = False
    for mat in db.query(StudyMaterial).all():
        avail, _, _ = validate_material_file(mat.file_url, getattr(mat, "original_filename", None))
        disp_name = get_display_filename(mat.file_url, getattr(mat, "original_filename", None))
        if mat.is_available != avail:
            mat.is_available = avail
            mat_audit_dirty = True
        if not mat.original_filename and disp_name:
            mat.original_filename = disp_name
            mat_audit_dirty = True
    if mat_audit_dirty:
        db.commit()

    # Upgrade Previous Year Question Papers to authentic VTU 2025/2024 PDFs from VTUAdda
    real_papers_catalog = [
        {"title": "BCS501 Software Engineering & Project Management - Jan 2025 VTU Paper", "subj": se_sub, "year": "2025", "url": "/uploads/papers/JAN_2025_BCS501.pdf"},
        {"title": "BCS501 Software Engineering & Project Management - July 2025 VTU Paper", "subj": se_sub, "year": "2025", "url": "/uploads/papers/JULY_2025_BCS501.pdf"},
        {"title": "BCS502 Computer Networks - Jan 2025 VTU Paper", "subj": cn_sub, "year": "2025", "url": "/uploads/papers/JAN_2025_BCS502.pdf"},
        {"title": "BCS502 Computer Networks - July 2025 VTU Paper", "subj": cn_sub, "year": "2025", "url": "/uploads/papers/JULY_2025_BCS502.pdf"},
        {"title": "BCS503 Theory of Computation - Jan 2025 VTU Paper", "subj": toc_sub, "year": "2025", "url": "/uploads/papers/JAN_2025_BCS503.pdf"},
        {"title": "BCS503 Theory of Computation - July 2025 VTU Paper", "subj": toc_sub, "year": "2025", "url": "/uploads/papers/JULY_2025_BCS503.pdf"},
        {"title": "BRMK557 Research Methodology and IPR - VTU Question Paper", "subj": rm_sub, "year": "2024", "url": "/uploads/papers/BRMK557_VTU_PYQ.pdf"},
        {"title": "BCS508 Environmental Studies and E-Waste Management - Jan 2025 VTU Paper", "subj": es_sub, "year": "2025", "url": "/uploads/papers/JAN_2025_BCS508.pdf"},
        {"title": "BCS508 Environmental Studies and E-Waste Management - July 2025 VTU Paper", "subj": es_sub, "year": "2025", "url": "/uploads/papers/JULY_2025_BCS508.pdf"},
        {"title": "BAI515A Computer Vision (Professional Elective) - Jan 2025 VTU Paper", "subj": pec_sub, "year": "2025", "url": "/uploads/papers/BAI515A_JAN_2025_Computer_Vision.pdf"},
    ]
    stub_urls = {
        "https://example.com/papers/bcs501_2025.pdf",
        "https://example.com/papers/bcs502_2025.pdf",
        "https://example.com/papers/bcs503_2025.pdf",
        "https://example.com/papers/brmk557_2024.pdf",
        "https://example.com/papers/bcs508_2024.pdf",
        "https://example.com/papers/bcs515x_2025.pdf",
        "/uploads/papers/bcs501_2025.pdf",
        "/uploads/papers/bcs502_2025.pdf",
        "/uploads/papers/bcs503_2025.pdf",
        "/uploads/papers/brmk557_2024.pdf",
        "/uploads/papers/bcs508_2024.pdf",
        "/uploads/papers/bcs515x_2025.pdf",
        "/uploads/papers/cs_2025.pdf",
        "/uploads/papers/cs_2024.pdf",
        "/uploads/papers/math_2025.pdf",
        "/uploads/papers/math_2024.pdf",
        "/uploads/papers/sci_2025.pdf",
        "/uploads/papers/eng_2024.pdf",
    }
    deleted_stubs = db.query(PreviousYearPaper).filter(PreviousYearPaper.file_url.in_(stub_urls)).delete(synchronize_session=False)
    from material_utils import resolve_upload_path
    for p_row in db.query(PreviousYearPaper).all():
        if p_row.file_url and (p_row.file_url.startswith("https://example.com/") or (p_row.file_url.startswith("/uploads/") and not resolve_upload_path(p_row.file_url))):
            db.delete(p_row)
            deleted_stubs += 1
    existing_paper_urls = {p[0] for p in db.query(PreviousYearPaper.file_url).all()}
    papers_added = 0
    for item in real_papers_catalog:
        if item["subj"] and item["url"] not in existing_paper_urls:
            db.add(PreviousYearPaper(
                title=item["title"],
                subject_id=item["subj"].id,
                semester=5,
                academic_year=item["year"],
                file_url=item["url"],
                uploaded_by=admin_user.id if admin_user else uploader_uid,
                created_at=datetime.utcnow() - timedelta(days=5)
            ))
            existing_paper_urls.add(item["url"])
            papers_added += 1
    if deleted_stubs or papers_added:
        db.commit()

    # ----------------------------------------------------
    # 3. FULL MONDAY TO SATURDAY COLLEGE TIMETABLE
    # ----------------------------------------------------
    has_sat = db.query(Timetable).filter(Timetable.day_of_week == "Saturday").count() > 0
    has_break = db.query(Timetable).filter(Timetable.slot_type == "Break").count() > 0
    if not (has_sat and has_break):
        db.query(Timetable).delete()
        db.flush()

        lec_name = {
            "SE": lec_primary.user.name if (lec_primary and lec_primary.user) else "Dr. Vikram Hegde",
            "CN": lec_cn.user.name if (lec_cn and lec_cn.user) else "Prof. Sunita Nair",
            "TOC": lec_toc.user.name if (lec_toc and lec_toc.user) else "Prof. Anitha Rao",
            "WT": lec_primary.user.name if (lec_primary and lec_primary.user) else "Dr. Vikram Hegde",
            "RM": lec_rm.user.name if (lec_rm and lec_rm.user) else "Prof. Rajesh Kulkarni",
            "ES": lec_es.user.name if (lec_es and lec_es.user) else "Prof. Meera Shenoy",
            "PEC": lec_pec.user.name if (lec_pec and lec_pec.user) else "Dr. Chetan Joshi",
            "MP": lec_pec.user.name if (lec_pec and lec_pec.user) else "Dr. Chetan Joshi",
            "MC": "Dept. Activity Coordinator",
        }
        sub_map = {
            "SE": se_sub, "CN": cn_sub, "TOC": toc_sub, "WT": wt_sub,
            "RM": rm_sub, "ES": es_sub, "PEC": pec_sub, "MP": mp_sub, "MC": mc_sub
        }

        # Standard 8-row daily grid (6 periods + Morning Break + Lunch Break) across Mon-Sat
        # Each period tuple: (period_number, slot_type, start_time, end_time)
        slot_defs = [
            (1, "Lecture", "09:00 AM", "09:55 AM"),
            (2, "Lecture", "09:55 AM", "10:50 AM"),
            (3, "Break",   "10:50 AM", "11:10 AM"),
            (4, "Lecture", "11:10 AM", "12:05 PM"),
            (5, "Lecture", "12:05 PM", "01:00 PM"),
            (6, "Lunch",   "01:00 PM", "01:45 PM"),
            (7, "Lecture", "01:45 PM", "02:40 PM"),
            (8, "Lecture", "02:40 PM", "03:35 PM"),
        ]

        # Section A weekly pattern (Mon-Sat) [p1, p2, p4, p5, p7, p8]
        base_patterns = {
            "A": {
                "Monday":    [("SE", "CR-501", "Lecture"), ("CN", "CR-501", "Lecture"), ("TOC", "CR-501", "Lecture"), ("RM", "CR-501", "Lecture"), ("WT", "Web-Lab-1", "Lab"), ("WT", "Web-Lab-1", "Lab")],
                "Tuesday":   [("TOC", "CR-501", "Lecture"), ("SE", "CR-501", "Lecture"), ("PEC", "CR-501", "Lecture"), ("ES", "CR-501", "Lecture"), ("CN", "CN-Lab-2", "Lab"), ("CN", "CN-Lab-2", "Lab")],
                "Wednesday": [("CN", "CR-501", "Lecture"), ("TOC", "CR-501", "Lecture"), ("SE", "CR-501", "Lecture"), ("RM", "CR-501", "Lecture"), ("MP", "Project-Lab", "Lab"), ("MP", "Project-Lab", "Lab")],
                "Thursday":  [("PEC", "CR-501", "Lecture"), ("SE", "CR-501", "Lecture"), ("CN", "CR-501", "Lecture"), ("ES", "CR-501", "Lecture"), ("TOC", "CR-501", "Lecture"), ("RM", "CR-501", "Lecture")],
                "Friday":    [("SE", "CR-501", "Lecture"), ("PEC", "CR-501", "Lecture"), ("TOC", "CR-501", "Lecture"), ("CN", "CR-501", "Lecture"), ("MP", "Project-Lab", "Lab"), ("ES", "CR-501", "Lecture")],
                "Saturday":  [("RM", "CR-501", "Lecture"), ("PEC", "CR-501", "Lecture"), ("MC", "Seminar-Hall", "Lab"), ("MC", "Sports-Ground", "Lab"), None, None],
            },
            "B": {
                "Monday":    [("CN", "CR-502", "Lecture"), ("TOC", "CR-502", "Lecture"), ("SE", "CR-502", "Lecture"), ("PEC", "CR-502", "Lecture"), ("CN", "CN-Lab-2", "Lab"), ("CN", "CN-Lab-2", "Lab")],
                "Tuesday":   [("SE", "CR-502", "Lecture"), ("RM", "CR-502", "Lecture"), ("CN", "CR-502", "Lecture"), ("TOC", "CR-502", "Lecture"), ("WT", "Web-Lab-1", "Lab"), ("WT", "Web-Lab-1", "Lab")],
                "Wednesday": [("TOC", "CR-502", "Lecture"), ("PEC", "CR-502", "Lecture"), ("ES", "CR-502", "Lecture"), ("SE", "CR-502", "Lecture"), ("RM", "CR-502", "Lecture"), ("CN", "CR-502", "Lecture")],
                "Thursday":  [("SE", "CR-502", "Lecture"), ("CN", "CR-502", "Lecture"), ("TOC", "CR-502", "Lecture"), ("PEC", "CR-502", "Lecture"), ("MP", "Project-Lab", "Lab"), ("MP", "Project-Lab", "Lab")],
                "Friday":    [("ES", "CR-502", "Lecture"), ("TOC", "CR-502", "Lecture"), ("SE", "CR-502", "Lecture"), ("RM", "CR-502", "Lecture"), ("PEC", "CR-502", "Lecture"), ("MP", "Project-Lab", "Lab")],
                "Saturday":  [("CN", "CR-502", "Lecture"), ("ES", "CR-502", "Lecture"), ("MC", "Seminar-Hall", "Lab"), ("MC", "Sports-Ground", "Lab"), None, None],
            },
            "C": {
                "Monday":    [("TOC", "CR-503", "Lecture"), ("SE", "CR-503", "Lecture"), ("RM", "CR-503", "Lecture"), ("CN", "CR-503", "Lecture"), ("MP", "Project-Lab", "Lab"), ("MP", "Project-Lab", "Lab")],
                "Tuesday":   [("CN", "CR-503", "Lecture"), ("PEC", "CR-503", "Lecture"), ("SE", "CR-503", "Lecture"), ("ES", "CR-503", "Lecture"), ("TOC", "CR-503", "Lecture"), ("RM", "CR-503", "Lecture")],
                "Wednesday": [("SE", "CR-503", "Lecture"), ("CN", "CR-503", "Lecture"), ("PEC", "CR-503", "Lecture"), ("TOC", "CR-503", "Lecture"), ("WT", "Web-Lab-1", "Lab"), ("WT", "Web-Lab-1", "Lab")],
                "Thursday":  [("RM", "CR-503", "Lecture"), ("TOC", "CR-503", "Lecture"), ("ES", "CR-503", "Lecture"), ("SE", "CR-503", "Lecture"), ("CN", "CN-Lab-2", "Lab"), ("CN", "CN-Lab-2", "Lab")],
                "Friday":    [("PEC", "CR-503", "Lecture"), ("SE", "CR-503", "Lecture"), ("CN", "CR-503", "Lecture"), ("TOC", "CR-503", "Lecture"), ("ES", "CR-503", "Lecture"), ("MP", "Project-Lab", "Lab")],
                "Saturday":  [("SE", "CR-503", "Lecture"), ("RM", "CR-503", "Lecture"), ("MC", "Seminar-Hall", "Lab"), ("MC", "Sports-Ground", "Lab"), None, None],
            },
        }

        for sec, days_dict in base_patterns.items():
            for day_name, entries in days_dict.items():
                e_idx = 0
                for p_num, s_type, st_time, en_time in slot_defs:
                    if s_type == "Break":
                        db.add(Timetable(
                            section=sec, day_of_week=day_name, period_number=p_num,
                            slot_type="Break", start_time=st_time, end_time=en_time,
                            subject_id=None, lecturer_name="", room_number="Morning Tea Break"
                        ))
                    elif s_type == "Lunch":
                        db.add(Timetable(
                            section=sec, day_of_week=day_name, period_number=p_num,
                            slot_type="Lunch", start_time=st_time, end_time=en_time,
                            subject_id=None, lecturer_name="", room_number="Lunch Recess"
                        ))
                    else:
                        item = entries[e_idx] if e_idx < len(entries) else None
                        e_idx += 1
                        if item and sub_map.get(item[0]):
                            key, room, actual_type = item
                            db.add(Timetable(
                                section=sec, day_of_week=day_name, period_number=p_num,
                                slot_type=actual_type, start_time=st_time, end_time=en_time,
                                subject_id=sub_map[key].id,
                                lecturer_name=lec_name[key],
                                room_number=room
                            ))
        db.commit()
        print("Upgraded weekly timetable to Monday-Saturday period grid with breaks.")

    # ----------------------------------------------------
    # 4. SUBJECT-SPECIFIC ONLINE TESTS (ZERO QUESTION MIXING)
    # ----------------------------------------------------
    existing_test_subjects = {t[0] for t in db.query(OnlineTest.subject_id).all()}
    subject_tests_catalog = [
        (cn_sub, lec_cn, "BCS502: Computer Networks - Layers, Subnetting & Routing", "All", 20, [
            ("Which layer of the OSI model handles logical IP addressing and packet routing?",
             "Data Link Layer", "Network Layer", "Transport Layer", "Session Layer", "B",
             "The Network Layer (Layer 3) manages IP addressing, subnetting, and end-to-end packet routing."),
            ("What is the default subnet mask for a /26 CIDR IPv4 network?",
             "255.255.255.128", "255.255.255.192", "255.255.255.224", "255.255.255.240", "B",
             "/26 uses 26 network bits: 255.255.255.(128+64) = 255.255.255.192 with 62 usable hosts."),
            ("Which routing protocol executes Dijkstra's Shortest Path First (SPF) algorithm?",
             "RIP v2", "BGP", "OSPF", "ARP", "C",
             "OSPF (Open Shortest Path First) is a Link-State routing protocol using Dijkstra's SPF algorithm."),
            ("During TCP Slow Start, how does the congestion window (cwnd) grow each RTT before hitting ssthresh?",
             "Linearly by 1 MSS", "Exponentially (doubles per RTT)", "Remains constant", "Halves every ack", "B",
             "TCP Slow Start increases cwnd by 1 MSS per ACK, effectively doubling cwnd every Round-Trip Time."),
            ("Which protocol resolves a known IPv4 address to its corresponding MAC hardware address on a LAN?",
             "DNS", "DHCP", "ARP", "ICMP", "C",
             "Address Resolution Protocol (ARP) maps Layer 3 IPv4 addresses to Layer 2 Ethernet MAC addresses."),
        ]),
        (wt_sub, lec_primary, "BCSL504: Web Technology Lab - HTML5, CSS3 & HTTP APIs", "All", 15, [
            ("Which HTML5 semantic tag specifically represents self-contained syndicateable content like a blog post?",
             "<section>", "<article>", "<aside>", "<div>", "B",
             "<article> denotes independent, self-contained content reusable outside its surrounding page."),
            ("In CSS Flexbox, which property aligns flex items along the cross axis?",
             "justify-content", "align-items", "flex-direction", "order", "B",
             "align-items controls cross-axis alignment whereas justify-content controls main-axis alignment."),
            ("Which HTTP status code indicates that a new resource has been successfully created on the server?",
             "200 OK", "201 Created", "204 No Content", "304 Not Modified", "B",
             "201 Created confirms that the request succeeded and created one or more new resources."),
            ("In React, which hook lets you synchronize a component with an external API or side effect after render?",
             "useState", "useEffect", "useMemo", "useRef", "B",
             "useEffect schedules side effects (API fetches, subscriptions, timers) after React commits DOM updates."),
            ("Which HTTP method is idempotent and typically used to replace an existing resource completely?",
             "POST", "PUT", "CONNECT", "PATCH", "B",
             "PUT replaces the target resource with the request payload and repeated identical PUT requests yield the same state."),
        ]),
        (rm_sub, lec_rm, "BRMK557: Research Methodology & IPR - Ethics & Patents", "All", 20, [
            ("Which type of intellectual property protects an original technical invention providing a new solution?",
             "Copyright", "Trademark", "Patent", "Trade Secret", "C",
             "Patents grant exclusive rights for novel, non-obvious, industrially applicable technical inventions."),
            ("What is the primary purpose of conducting a systematic literature review before research formulation?",
             "To copy past experimental tables", "To identify research gaps and avoid duplicating solved work", "To finalize journal formatting", "To bypass hypothesis testing", "B",
             "Literature surveys reveal the current state of knowledge, open gaps, and valid methodologies."),
            ("Which statistical error occurs when a researcher falsely rejects a true null hypothesis (H0)?",
             "Type I Error (False Positive)", "Type II Error (False Negative)", "Sampling Bias", "Standard Deviation Error", "A",
             "Type I error (alpha) is rejecting H0 when H0 is actually true."),
            ("In engineering research, copying another author's ideas or prose without proper citation constitutes:",
             "Peer Review", "Plagiarism", "Patent Infringement", "Meta-Analysis", "B",
             "Plagiarism is the uncredited representation of another person's words, data, or ideas as one's own."),
            ("Under standard Patent Law, how long does patent protection generally last from the filing date?",
             "5 years", "10 years", "20 years", "Lifetime + 60 years", "C",
             "Standard utility/invention patents generally have a 20-year term from the filing date subject to renewal fees."),
        ]),
    ]

    added_tests = 0
    for subj_obj, lec_obj, title, sec, dur, q_list in subject_tests_catalog:
        if subj_obj and subj_obj.id not in existing_test_subjects:
            t = OnlineTest(
                title=title,
                subject_id=subj_obj.id,
                section=sec,
                created_by=lec_obj.id if lec_obj else None,
                duration_minutes=dur,
                total_marks=float(len(q_list) * 2),
                passing_marks=float(len(q_list)),
                is_active=True,
                created_at=datetime.utcnow() - timedelta(days=1)
            )
            db.add(t)
            db.flush()
            for q_text, oa, ob, oc, od, ans, exp in q_list:
                db.add(TestQuestion(
                    test_id=t.id,
                    question_text=q_text,
                    option_a=oa, option_b=ob, option_c=oc, option_d=od,
                    correct_option=ans, explanation=exp, marks=2.0
                ))
            added_tests += 1

    # Also add a dedicated BCS501 Module 1-3 Quiz if only Quiz 1 exists for BCS501
    if se_sub:
        se_tests_count = db.query(OnlineTest).filter(OnlineTest.subject_id == se_sub.id).count()
        if se_tests_count < 2:
            t_bcs501_m2 = OnlineTest(
                title="BCS501: Module 1-3 Software Process, Requirements & Agile Quiz",
                subject_id=se_sub.id,
                section="All",
                created_by=lec_primary.id if lec_primary else None,
                duration_minutes=20,
                total_marks=10.0,
                passing_marks=6.0,
                is_active=True,
                created_at=datetime.utcnow() - timedelta(hours=18)
            )
            db.add(t_bcs501_m2)
            db.flush()
            m2_qs = [
                ("Which process model combines iterative prototyping with controlled sequential risk analysis in loops?",
                 "Waterfall Model", "Spiral Model", "V-Model", "Code-and-Fix", "B",
                 "Boehm's Spiral Model explicitly executes risk analysis in every iterative quadrant."),
                ("In Requirements Engineering, which document serves as the formal contract between client and developers?",
                 "User Manual", "Software Requirements Specification (SRS)", "Sprint Retrospective", "Class Diagram", "B",
                 "The SRS captures complete functional, non-functional, and interface requirements."),
                ("In Extreme Programming (XP), which practice enforces writing automated tests before production code?",
                 "Pair Programming", "Test-Driven Development (TDD)", "Waterfall Sign-off", "Configuration Audit", "B",
                 "TDD follows Red-Green-Refactor: write a failing unit test first, then minimal code to pass."),
                ("In UML Use Case Modeling, which relationship indicates one use case always invokes another mandatory behavior?",
                 "<<extend>>", "<<include>>", "<<generalize>>", "<<realize>>", "B",
                 "<<include>> signifies mandatory shared sub-behavior always executed by the base use case."),
                ("According to Agile Manifesto principles, which is valued MORE over comprehensive documentation?",
                 "Strict Contract Negotiation", "Working Software", "Rigid Plan Adherence", "Large Committees", "B",
                 "Agile values 'Working software over comprehensive documentation' while recognizing documentation's value."),
            ]
            for q_text, oa, ob, oc, od, ans, exp in m2_qs:
                db.add(TestQuestion(
                    test_id=t_bcs501_m2.id,
                    question_text=q_text,
                    option_a=oa, option_b=ob, option_c=oc, option_d=od,
                    correct_option=ans, explanation=exp, marks=2.0
                ))
            added_tests += 1

    if added_tests > 0:
        db.commit()
        print(f"Seeded {added_tests} strictly subject-specific Online Tests.")

    # ----------------------------------------------------
    # 5. SEED SUBJECT-WISE ATTENDANCE RECORDS
    # ----------------------------------------------------
    if db.query(AttendanceRecord).count() == 0:
        att_subjects = [
            (se_sub, lec_primary),
            (cn_sub, lec_cn),
            (toc_sub, lec_toc),
            (wt_sub, lec_primary),
            (rm_sub, lec_rm),
            (es_sub, lec_es),
        ]
        att_subjects = [(s, l) for s, l in att_subjects if s is not None]
        all_students = db.query(Student).order_by(Student.id).all()
        if att_subjects and all_students:
            today = date.today()
            # Generate 4 recent instructional dates (skip Sundays)
            session_dates = []
            cursor = today - timedelta(days=1)
            while len(session_dates) < 4:
                if cursor.weekday() != 6:  # not Sunday
                    session_dates.append(cursor)
                cursor -= timedelta(days=1)

            rng = random.Random(202612)
            records_to_insert = []
            for st in all_students:
                target_prob = max(0.45, min(0.99, (st.attendance or 85.0) / 100.0))
                attended = 0
                total_cls = 0
                for sub_idx, (sub_obj, lec_obj) in enumerate(att_subjects):
                    for d_idx, dt in enumerate(session_dates):
                        r = rng.random()
                        if r < target_prob:
                            status_val = "On Duty" if rng.random() < 0.04 else "Present"
                            attended += 1
                        else:
                            status_val = "Absent"
                        total_cls += 1
                        records_to_insert.append(AttendanceRecord(
                            student_id=st.id,
                            subject_id=sub_obj.id,
                            lecturer_id=lec_obj.id if lec_obj else None,
                            section=st.section,
                            attendance_date=dt,
                            session_label=f"Period {(sub_idx % 6) + 1}",
                            status=status_val,
                            remarks="NSS/Hackathon Duty" if status_val == "On Duty" else None
                        ))
                if total_cls > 0:
                    st.attendance = round((attended / total_cls) * 100.0, 1)

            chunk_size = 600
            for i in range(0, len(records_to_insert), chunk_size):
                db.add_all(records_to_insert[i:i + chunk_size])
                db.flush()
            db.commit()
            print(f"Seeded {len(records_to_insert)} subject-wise AttendanceRecord entries.")

    # ----------------------------------------------------
    # 6. SAMPLE STUDY PROOFS PER ASSIGNED VTU SUBJECT
    # ----------------------------------------------------
    all_students_sec_a = (
        db.query(Student)
        .filter(Student.section == "A")
        .order_by(Student.id)
        .limit(4)
        .all()
    )
    if all_students_sec_a:
        st1 = all_students_sec_a[0]
        st2 = all_students_sec_a[1] if len(all_students_sec_a) > 1 else st1
        st3 = all_students_sec_a[2] if len(all_students_sec_a) > 2 else st1
        sample_proofs_catalog = [
            (se_sub, st1, "BCS501: Agile Scrum & SRS Use Case Diagram Notes",
             "Completed handwritten SRS stakeholder template and UML sequence diagram notes.",
             "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800", "image", 65, "Pending", None, None),
            (se_sub, st2, "BCS501: Software Process Models Comparison Sheet",
             "Summarized Waterfall, Spiral, Incremental, and Prototyping tradeoffs for CIE-1.",
             "https://images.unsplash.com/photo-1517842645767-c639042777db?w=800", "image", 50, "Pending", None, None),
            (se_sub, st3, "BCS501: COCOMO Cost Estimation Solved Examples",
             "Worked through 6 Basic and Intermediate COCOMO numerical problems.",
             "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800", "image", 75, "Verified",
             "Verified and approved by faculty.", lec_primary),
            (toc_sub, st2, "BCS503: DFA & NFA Subset Construction Practice",
             "Converted 8 epsilon-NFAs into minimal DFAs with transition tables.",
             "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800", "image", 60, "Pending", None, None),
            (cn_sub, st3, "BCS502: TCP Congestion Control & CIDR Lab Log",
             "Captured Wireshark handshake trace and solved VLSM subnetting worksheet.",
             "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800", "image", 55, "Resubmission Required",
             "Please include the broadcast address step clearly and resubmit.", lec_cn),
        ]
        existing_proof_titles = {r[0] for r in db.query(StudyProof.title).all()}
        proofs_added = 0
        for sub_obj, stu_obj, title, desc, url, ftype, mins, st_val, fb, ver_lec in sample_proofs_catalog:
            if sub_obj and stu_obj and title not in existing_proof_titles:
                db.add(StudyProof(
                    student_id=stu_obj.id,
                    subject_id=sub_obj.id,
                    title=title,
                    description=desc,
                    file_url=url,
                    file_type=ftype,
                    study_duration_minutes=mins,
                    status=st_val,
                    feedback=fb,
                    verified_by=ver_lec.id if (ver_lec and st_val != "Pending") else None,
                    verified_at=datetime.utcnow() - timedelta(hours=6) if st_val != "Pending" else None,
                    created_at=datetime.utcnow() - timedelta(hours=12)
                ))
                existing_proof_titles.add(title)
                proofs_added += 1
        if proofs_added > 0:
            db.commit()
            print(f"Seeded {proofs_added} sample StudyProof submissions.")

    # ----------------------------------------------------
    # 7. SAMPLE STUDY TIMETABLES (SLOW, AVERAGE & FAST)
    # ----------------------------------------------------
    bcs501_mat_1 = db.query(StudyMaterial).filter(
        StudyMaterial.file_url.like("%BCS501_Module_1%")
    ).first()
    bcs501_mat_2 = db.query(StudyMaterial).filter(
        StudyMaterial.file_url.like("%BCS501_Module_2%")
    ).first()
    bcs501_mat_3 = db.query(StudyMaterial).filter(
        StudyMaterial.file_url.like("%BCS501_Module_3%")
    ).first()

    study_tt_samples = [
        (se_sub, lec_primary, "A", "Slow Learner", "Monday", "06:00 PM - 07:00 PM",
         "Module 1 Foundations: Waterfall vs Agile Basics",
         "Read simplified summary notes, draw block diagrams of SDLC phases, and write 5 short definitions.",
         bcs501_mat_1.id if bcs501_mat_1 else None),
        (se_sub, lec_primary, "A", "Average Learner", "Wednesday", "06:30 PM - 07:30 PM",
         "Module 2 Requirements: SRS & Use Case Modeling",
         "Draft functional/non-functional requirements for a library portal and solve 3 Use Case scenarios.",
         bcs501_mat_2.id if bcs501_mat_2 else None),
        (se_sub, lec_primary, "A", "Fast Learner", "Friday", "07:00 PM - 08:00 PM",
         "Module 3 Agile Architecture & Velocity Optimization",
         "Compare Scrum vs XP metrics, analyze CI/CD risk reduction, and solve past VTU 10-mark case studies.",
         bcs501_mat_3.id if bcs501_mat_3 else None),
        (cn_sub, lec_cn, "A", "Slow Learner", "Tuesday", "06:00 PM - 07:00 PM",
         "OSI Model & IPv4 Subnetting Basics",
         "Practice 5 step-by-step Class C subnet mask splits and review packet header diagrams.",
         None),
        (cn_sub, lec_cn, "A", "Average Learner", "Thursday", "06:30 PM - 07:30 PM",
         "Routing Protocols: RIP vs OSPF Walkthrough",
         "Trace shortest-path tree updates across a 5-node topology and attempt mid-level MCQs.",
         None),
        (cn_sub, lec_cn, "A", "Fast Learner", "Saturday", "11:30 AM - 12:30 PM",
         "TCP Congestion Control & AIMD Analysis",
         "Analyze slow-start vs congestion-avoidance graphs under packet loss scenarios.",
         None),
        (toc_sub, lec_toc, "A", "Slow Learner", "Monday", "07:15 PM - 08:15 PM",
         "Finite Automata Fundamentals (DFA Walkthrough)",
         "Trace 6 binary string acceptance examples by hand on simple 3-state DFAs.",
         None),
        (toc_sub, lec_toc, "A", "Average Learner", "Wednesday", "07:45 PM - 08:45 PM",
         "NFA to DFA Conversion & Regular Expressions",
         "Convert 4 NFAs with epsilon moves into equivalent DFAs and verify edge transitions.",
         None),
        (toc_sub, lec_toc, "A", "Fast Learner", "Friday", "08:15 PM - 09:15 PM",
         "Pumping Lemma & Undecidability Proofs",
         "Construct formal Pumping Lemma contradictions and Turing reduction proofs.",
         None),
    ]
    existing_tt_keys = {
        (r.subject_id, r.section, r.learner_category)
        for r in db.query(StudyTimetable).all()
    }
    tt_added = 0
    for sub_obj, lec_obj, sec, cat, day, slot, topic, activity, mat_id in study_tt_samples:
        if sub_obj and lec_obj and (sub_obj.id, sec, cat) not in existing_tt_keys:
            db.add(StudyTimetable(
                lecturer_id=lec_obj.id,
                subject_id=sub_obj.id,
                section=sec,
                learner_category=cat,
                day_of_week=day,
                time_slot=slot,
                topic=topic,
                activity=activity,
                material_id=mat_id,
                created_at=datetime.utcnow() - timedelta(days=1)
            ))
            existing_tt_keys.add((sub_obj.id, sec, cat))
            tt_added += 1
    if tt_added > 0:
        db.commit()
        print(f"Seeded {tt_added} personalized StudyTimetable slots (Slow, Average, Fast).")

    # ----------------------------------------------------
    # 8. CATEGORY-WISE ONLINE MCQ TESTS (SLOW, AVERAGE, FAST)
    # ----------------------------------------------------
    existing_test_cats = {
        (t.subject_id, t.learner_category or "All")
        for t in db.query(OnlineTest).all()
    }
    cat_tests_catalog = [
        (se_sub, lec_primary, "BCS501: Foundational Concepts Check (Slow Learner Track)", "Slow Learner", 15, [
            ("What does SDLC stand for in Software Engineering?",
             "Software Design Logic Cycle", "Software Development Life Cycle", "System Data Layer Control", "Structured Debugging Life Code", "B",
             "SDLC stands for Software Development Life Cycle — the structured phases of building software."),
            ("Which process model executes phases strictly one after another in linear sequence?",
             "Waterfall Model", "Agile Scrum", "Spiral Model", "Extreme Programming", "A",
             "The classical Waterfall model follows sequential phases from requirements through maintenance."),
            ("What does SRS stand for in Requirements Engineering?",
             "Software Review Sheet", "Software Requirements Specification", "System Runtime Standard", "Sprint Release Schedule", "B",
             "SRS documents functional and non-functional system requirements agreed upon with stakeholders."),
        ]),
        (se_sub, lec_primary, "BCS501: Applied Design & Testing Assessment (Average Learner Track)", "Average Learner", 20, [
            ("Which UML diagram focuses on objects, classes, attributes, and their static relationships?",
             "Sequence Diagram", "Class Diagram", "Activity Diagram", "Statechart Diagram", "B",
             "Class diagrams capture static class structure, methods, attributes, and associations."),
            ("Which testing technique designs test cases solely from input/output specifications without inspecting code?",
             "White-Box Testing", "Black-Box Testing", "Cyclomatic Testing", "Mutation Testing", "B",
             "Black-box testing treats software as an opaque unit validated via equivalence partitioning and boundary values."),
            ("In Agile Scrum, who prioritizes items in the Product Backlog to maximize stakeholder value?",
             "Scrum Master", "Product Owner", "QA Lead", "Release Manager", "B",
             "The Product Owner owns and prioritizes the Product Backlog items."),
        ]),
        (se_sub, lec_primary, "BCS501: Advanced Architecture, Risk & Estimation (Fast Learner Track)", "Fast Learner", 20, [
            ("In COCOMO effort estimation E = a * (KLOC)^b, which project mode has the highest exponent b?",
             "Organic Mode", "Semi-Detached Mode", "Embedded Mode", "Linear Prototype Mode", "C",
             "Embedded mode systems have tight hardware/operational constraints, yielding exponent b = 1.20."),
            ("McCabe's Cyclomatic Complexity V(G) = E - N + 2P equals the number of:",
             "Global variables", "Independent linear execution paths", "Class inheritance depth levels", "External API endpoints", "B",
             "Cyclomatic complexity measures the minimum linearly independent paths through a control-flow graph."),
            ("Which design goal promotes independent deployability and easier unit testing across modules?",
             "High Coupling & Low Cohesion", "Low Coupling & High Cohesion", "Circular Dependencies", "Shared Mutable Globals", "B",
             "High cohesion within a module paired with loose coupling between modules improves maintainability."),
        ]),
    ]
    cat_tests_added = 0
    for sub_obj, lec_obj, title, cat, dur, q_list in cat_tests_catalog:
        if sub_obj and (sub_obj.id, cat) not in existing_test_cats:
            t = OnlineTest(
                title=title,
                subject_id=sub_obj.id,
                section="All",
                learner_category=cat,
                created_by=lec_obj.id if lec_obj else None,
                duration_minutes=dur,
                total_marks=float(len(q_list) * 2),
                passing_marks=float(len(q_list)),
                is_active=True,
                created_at=datetime.utcnow() - timedelta(hours=10)
            )
            db.add(t)
            db.flush()
            for q_text, oa, ob, oc, od, ans, exp in q_list:
                db.add(TestQuestion(
                    test_id=t.id,
                    question_text=q_text,
                    option_a=oa, option_b=ob, option_c=oc, option_d=od,
                    correct_option=ans, explanation=exp, marks=2.0
                ))
            existing_test_cats.add((sub_obj.id, cat))
            cat_tests_added += 1
    if cat_tests_added > 0:
        db.commit()
        print(f"Seeded {cat_tests_added} category-specific OnlineTests (Slow, Average, Fast).")

    # ----------------------------------------------------
    # 9. SAMPLE CATEGORY-WISE ASSIGNMENTS & SUBMISSION
    # ----------------------------------------------------
    existing_assign_cats = {
        (a.subject_id, a.learner_category)
        for a in db.query(CategoryAssignment).all()
    }
    due_future = datetime.utcnow() + timedelta(days=10)
    sample_assignments = [
        (se_sub, lec_primary, "All", "Slow Learner",
         "BCS501 Foundational Worksheet: SDLC Phases & SRS Basics",
         "1. Draw and label the 5 classic Waterfall SDLC phases with one example deliverable for each.\n2. List 4 differences between Functional and Non-Functional Requirements.",
         20.0),
        (se_sub, lec_primary, "All", "Average Learner",
         "BCS501 Applied Assignment: Use Case & Sprint Planning",
         "1. Prepare a Use Case diagram + 3 actor scenarios for an Online Exam Portal.\n2. Explain how Agile Scrum Sprint Retrospectives improve team velocity.",
         20.0),
        (se_sub, lec_primary, "All", "Fast Learner",
         "BCS501 Challenge Assignment: COCOMO-II & Microservice Tradeoffs",
         "1. Estimate effort & schedule using Intermediate COCOMO for a 42 KLOC embedded avionics module.\n2. Critique Monolith vs Event-Driven Microservices on coupling, fault isolation, and testability.",
         25.0),
        (toc_sub, lec_toc, "All", "Average Learner",
         "BCS503 Practice Set: NFA to DFA & Regular Grammars",
         "1. Convert the given epsilon-NFA over {0,1} into a minimal DFA.\n2. Write a regular expression for strings ending in '101'.",
         20.0),
    ]
    created_assignments = []
    for sub_obj, lec_obj, sec, cat, title, qns, max_m in sample_assignments:
        if sub_obj and lec_obj and (sub_obj.id, cat) not in existing_assign_cats:
            a_row = CategoryAssignment(
                lecturer_id=lec_obj.id,
                subject_id=sub_obj.id,
                section=sec,
                learner_category=cat,
                title=title,
                questions=qns,
                max_marks=max_m,
                due_date=due_future,
                created_at=datetime.utcnow() - timedelta(days=1)
            )
            db.add(a_row)
            db.flush()
            created_assignments.append(a_row)
            existing_assign_cats.add((sub_obj.id, cat))
    # Ensure realistic submitted & not-submitted counts across Slow, Average, and Fast Learner assignments
    from analysis import classify_subject_learner
    all_sec_students = db.query(Student).filter(Student.section.in_(["A", "B", "C"])).order_by(Student.section, Student.id).all()
    all_assigns = db.query(CategoryAssignment).all()

    # Batch-load marks once to classify students per subject cleanly
    marks_by_sub_stu = {}
    for m_stu_id, m_sub_id, m_score in db.query(Mark.student_id, Mark.subject_id, Mark.score).all():
        marks_by_sub_stu.setdefault(m_sub_id, {}).setdefault(m_stu_id, []).append(float(m_score))

    sample_texts = {
        "Slow Learner": "1. Waterfall phases: Requirements -> Design -> Implementation -> Testing -> Maintenance.\n2. Functional specifies user actions; Non-functional specifies latency, security, and availability.",
        "Average Learner": "1. Actors: Student, Lecturer, System. Primary Use Cases: Attempt Quiz, Auto-Grade, Publish Test.\n2. Retrospectives identify bottlenecks each sprint and adjust velocity sustainably.",
        "Fast Learner": "1. Intermediate COCOMO E = 3.6 * (42)^1.20 * EAF yields ~319 person-months.\n2. Event-driven microservices reduce inter-service coupling and isolate fault blast radius compared to a shared-DB monolith.",
    }
    target_counts = {
        "Slow Learner": 20,
        "Average Learner": 62,
        "Fast Learner": 50,
        "All": 45,
    }
    subs_seeded = 0
    subs_cleaned = 0

    for a_row in all_assigns:
        sub_scores_map = marks_by_sub_stu.get(a_row.subject_id, {})
        existing_subs = db.query(AssignmentSubmission).filter(AssignmentSubmission.assignment_id == a_row.id).all()
        # Remove any mismatched legacy seed submission placed under the wrong category
        existing_sids = set()
        for ex_sub in existing_subs:
            stu_cat = classify_subject_learner(sub_scores_map.get(ex_sub.student_id, []))
            if (
                a_row.learner_category != "All"
                and stu_cat != a_row.learner_category
                and (ex_sub.submission_text or "").startswith("1. Waterfall phases:")
            ):
                db.delete(ex_sub)
                subs_cleaned += 1
            else:
                existing_sids.add(ex_sub.student_id)

        desired_total = target_counts.get(a_row.learner_category, 8)
        need = max(0, desired_total - len(existing_sids))
        if need == 0:
            continue

        # Spread sample submissions across Sections A, B, and C
        eligible = []
        for stu in all_sec_students:
            if stu.id in existing_sids:
                continue
            if a_row.section != "All" and stu.section != a_row.section:
                continue
            cat = classify_subject_learner(sub_scores_map.get(stu.id, []))
            if a_row.learner_category == "All" or cat == a_row.learner_category:
                eligible.append(stu)

        graded_quota = desired_total // 2
        already_graded = sum(1 for s in existing_subs if s.status == "Graded")
        for idx, stu in enumerate(eligible[:need]):
            make_graded = (already_graded + idx) < graded_quota
            max_m = float(a_row.max_marks or 20.0)
            score_ratio = 0.72 + ((idx % 4) * 0.06)
            given_marks = round(min(max_m, max_m * score_ratio), 1) if make_graded else None
            db.add(AssignmentSubmission(
                assignment_id=a_row.id,
                student_id=stu.id,
                submission_text=sample_texts.get(a_row.learner_category, "Completed assignment solutions submitted for faculty review."),
                status="Graded" if make_graded else "Submitted",
                marks=given_marks,
                remarks="Good effort — concepts explained clearly." if make_graded else None,
                graded_by=a_row.lecturer_id if make_graded else None,
                graded_at=datetime.utcnow() - timedelta(hours=2) if make_graded else None,
                submitted_at=datetime.utcnow() - timedelta(hours=3 + idx)
            ))
            subs_seeded += 1

    if created_assignments or subs_seeded > 0 or subs_cleaned > 0:
        db.commit()
        print(f"Seeded {len(created_assignments)} CategoryAssignments, added {subs_seeded} submissions (cleaned {subs_cleaned} mismatched).")

