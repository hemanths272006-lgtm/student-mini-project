from datetime import datetime, timedelta
import json
from sqlalchemy.orm import Session
from models import (
    User, Lecturer, SubjectAssignment, OnlineTest, TestQuestion,
    StudentTestAttempt, StudyProof, Doubt, DoubtReply, StudyMaterial,
    PreviousYearPaper, Timetable, Notification, ActivityLog,
    Student, Subject, Assessment, Mark
)
from auth import hash_password

def seed_portals_data(db: Session):
    """
    Safely seeds users, lecturers, test MCQs, doubts, study proofs,
    materials, and timetables without duplicating records on backend restart.
    """
    user_count = db.query(User).count()
    if user_count > 0:
        print(f"Users and portal data already present ({user_count} users). Skipping portal seeding.")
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
    print("Portal seed data successfully initialized!")
