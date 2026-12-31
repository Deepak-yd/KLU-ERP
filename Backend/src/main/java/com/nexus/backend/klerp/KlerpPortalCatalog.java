package com.nexus.backend.klerp;

import java.util.List;

/**
 * Structured catalog extracted from the canonical KL ERP Student Portal layout
 * (sidebar hierarchy, 18 payment heads, 5 psychometric tests, infra software list, and theme palettes).
 */
public final class KlerpPortalCatalog {

    private KlerpPortalCatalog() {}

    public record KlerpFeeHeadSpec(
            int sequence,
            String code,
            String klerpLabel,
            String normalizedHead,
            String category,
            String legacyRoute
    ) {}

    public record PsychometricTestSpec(
            int id,
            String code,
            String name,
            String duration,
            String focusArea,
            String legacyRoute
    ) {}

    public record KlerpMenuSubItem(
            String label,
            String nexusPath,
            String legacyRoute
    ) {}

    public record KlerpMenuSection(
            String key,
            String label,
            String moduleCode,
            String legacyRoute,
            List<KlerpMenuSubItem> subItems
    ) {}

    public record ThemePaletteSpec(
            String id,
            String title,
            String accentHex
    ) {}

    public record InfraSoftwareSpec(
            String name,
            String category,
            String licenseType,
            String labAvailability
    ) {}

    public record FeePaymentChildItemSpec(
            int childId,
            String feeHeadCode,
            String label,
            boolean variableAmount,
            Double fixedAmount
    ) {}

    public record PaymentGatewayBankSpec(
            String bankCode,
            String bankName,
            String channel,
            String receiptPrefix,
            boolean enabledByDefault
    ) {}

    public record ProfileTabSpec(
            int index,
            String key,
            String label,
            String legacyRoute
    ) {}

    public static final List<KlerpFeeHeadSpec> FEE_PAYMENT_HEADS = List.of(
            new KlerpFeeHeadSpec(1, "HOSTEL", "PAY - HOSTEL", "HOSTEL FEE", "Residential", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(2, "EXAM_CERTIFICATES", "PAY - EXAM SECTION - CERTIFICATES", "EXAM SECTION - CERTIFICATES", "Examination", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(3, "END_SEM_EXAM", "PAY - END SEM EXAM FEE", "END SEM EXAM FEE", "Examination", "studentinfo/studentendexamresult/make_exam_fee_payment"),
            new KlerpFeeHeadSpec(4, "TUITION", "PAY - TUITION FEE", "SEMESTER TUITION FEE", "Tuition", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(5, "PLACEMENT", "PAY - PLACEMENT", "PLACEMENT FEE", "Career & CRT", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(6, "SPORTS", "PAY - SPORTS", "SPORTS FEE", "Campus Life", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(7, "ERP_SAP", "PAY - ERP/SAP FEE", "ERP/SAP FEE", "Academic Tech", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(8, "REMEDIAL_CLASS", "PAY - REMEDIAL CLASS FEE", "REMEDIAL CLASS FEE", "Academic Support", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(9, "OTHER_FEES", "PAY - OTHER FEES", "OTHER FEES", "Miscellaneous", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(10, "EMPLOYABILITY_CAREER_PATH", "PAY - EMPLOYABILITY CAREER PATH", "EMPLOYABILITY CAREER PATH", "Career & CRT", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(11, "CAREER_DEVELOPMENT", "PAY - CAREER DEVELOPMENT FEES", "CAREER DEVELOPMENT FEES", "Career & CRT", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(12, "DETAINED_COURSE_REG", "PAY - DETAINED COURSE REGISTRATION FEE", "DETAINED COURSE REGISTRATION FEE", "Academic Registration", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(13, "COURSERA", "PAY - COURSERA FEE", "COURSERA FEE", "Certification", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(14, "DUES", "PAY - DUES", "DUES", "Clearance", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(15, "CHEQUE_PAYMENTS", "PAY - CHEQUE PAYMENTS", "CHEQUE PAYMENTS", "Banking", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(16, "SKILL_DEVELOPMENT", "PAY - SKILL DEVELOPMENT FEES", "SKILL DEVELOPMENT FEES", "Career & CRT", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(17, "TRAININGS", "PAY - TRAININGS FEE", "TRAININGS FEE", "Career & CRT", "feepayments/studentfeeorderdetailsinfo/make_payment"),
            new KlerpFeeHeadSpec(18, "RE_REGISTRATION", "PAY - RE REGISTRATION FEE", "RE REGISTRATION FEE", "Academic Registration", "feepayments/studentfeeorderdetailsinfo/make_payment")
    );

    public static final List<PsychometricTestSpec> PSYCHOMETRIC_TESTS = List.of(
            new PsychometricTestSpec(1, "16PF", "Test: 16PF", "30 mins", "Sixteen Personality Factor Career Profile", "swearanalysis/psycometric-test-schedules/take_test&item=16PF&id=1"),
            new PsychometricTestSpec(2, "REASONING_TEST", "Test: REASONING TEST", "25 mins", "Logical & Analytical Problem Solving", "swearanalysis/psycometric-test-schedules/take_test&item=REASONING+TEST&id=2"),
            new PsychometricTestSpec(3, "QUANTITATIVE_APTITUDE", "Test: QUANTITATIVE APTITUDE", "30 mins", "Numerical Computation & Data Interpretation", "swearanalysis/psycometric-test-schedules/take_test&item=QUANTITATIVE+APTITUDE&id=3"),
            new PsychometricTestSpec(4, "VERBAL_APTITUDE", "Test: VERBAL APTITUDE", "20 mins", "Comprehension, Grammar & Workplace Communication", "swearanalysis/psycometric-test-schedules/take_test&item=VERBAL+APTITUDE&id=4"),
            new PsychometricTestSpec(5, "MPQ", "Test: MPQ", "25 mins", "Multidimensional Personality Questionnaire", "swearanalysis/psycometric-test-schedules/take_test&item=MPQ&id=5")
    );

    public static final List<ThemePaletteSpec> THEME_PALETTES = List.of(
            new ThemePaletteSpec("default", "Sky Blue", "#0284c7"),
            new ThemePaletteSpec("theme1", "Brown", "#78350f"),
            new ThemePaletteSpec("theme3", "Green", "#15803d"),
            new ThemePaletteSpec("theme6", "Violet", "#6d28d9"),
            new ThemePaletteSpec("theme8", "Dark Yash", "#1e293b"),
            new ThemePaletteSpec("theme11", "Purple", "#7e22ce"),
            new ThemePaletteSpec("theme_gray", "Gray", "#4b5563")
    );

    public static final List<InfraSoftwareSpec> INFRA_SOFTWARE_LIST = List.of(
            new InfraSoftwareSpec("MATLAB R2025b Campus Suite", "Scientific Computing", "Campus Network License", "CS & ECE Labs"),
            new InfraSoftwareSpec("JetBrains IntelliJ IDEA Ultimate & PyCharm", "Software Engineering", "University Educational License", "All CSE Programming Labs"),
            new InfraSoftwareSpec("ANSYS Academic Multiphysics", "CAD / Simulation", "Floating Research License", "Mechanical & Civil Labs"),
            new InfraSoftwareSpec("Oracle APEX & MySQL Workbench", "Database Systems", "Enterprise Academic", "DBMS & Cloud Labs"),
            new InfraSoftwareSpec("Tableau Desktop & Power BI Pro", "Analytics & BI", "Academic Bulk Seat", "Data Science Labs")
    );

    public static final List<KlerpMenuSection> STUDENT_MENU_SECTIONS = List.of(
            new KlerpMenuSection("HOME", "Home", "ANALYTICS", "site/index", List.of()),
            new KlerpMenuSection("ACADEMIC_REGISTRATION", "Academic Registration", "CURRICULUM", "courseregistration/studentcourseregistration/index", List.of(
                    new KlerpMenuSubItem("Regular Course Registration", "/portal/klerp/academic_registration?tab=Regular+Course+Registration", "courseregistration/studentcourseregistration/index"),
                    new KlerpMenuSubItem("Betterment Course Registration", "/portal/klerp/academic_registration?tab=Betterment+Course+Registration", "courseregistration/studentcourseregistration/course_reregistration"),
                    new KlerpMenuSubItem("Fail/ReCourse Registration", "/portal/klerp/academic_registration?tab=Fail%2FReCourse+Registration", "courseregistration/studentcourseregistration/course_reregistration"),
                    new KlerpMenuSubItem("Detain Course Registration", "/portal/klerp/academic_registration?tab=Detain+Course+Registration", "courseregistration/studentcourseregistration/course_reregistration"),
                    new KlerpMenuSubItem("Certificate Course Registration", "/portal/klerp/academic_registration?tab=Certificate+Course+Registration", "courseregistration/studentcourseregistration/certificate_course_registration")
            )),
            new KlerpMenuSection("ATTENDANCE", "Attendance register", "ATTENDANCE", "studentattendance/studentdailyattendance/searchgetinput", List.of()),
            new KlerpMenuSection("CAREER_CHOICE", "Career Choice", "STUDENT_SERVICES", "studentinfo/student-career-choice-options-info/index_mychoices", List.of()),
            new KlerpMenuSection("COURSES", "Courses", "LMS", "studentinfo/studentcoursemappingmasterinfoview/getstudentcoursesassignments", List.of(
                    new KlerpMenuSubItem("Assignments", "/portal/lms/student/assignments", "studentinfo/studentcoursemappingmasterinfoview/getstudentcoursesassignments"),
                    new KlerpMenuSubItem("Handouts", "/portal/lms/student/courses", "studentinfo/studentcoursemappingmasterinfoview/getstudentcourseshandouts"),
                    new KlerpMenuSubItem("Material", "/portal/lms/student/courses", "studentinfo/studentcoursemappingmasterinfoview/getstudentcoursesmaterial"),
                    new KlerpMenuSubItem("Internals", "/portal/student/results", "studentinfo/studentendexamresult/getstudentinternalmarks"),
                    new KlerpMenuSubItem("Session Feedback", "/portal/klerp/feedback", "studentinfo/studentcoursemappingmasterinfoview/getstudent_courses_for_fbk")
            )),
            new KlerpMenuSection("CRT", "CRT", "STUDENT_SERVICES", "crt/crt-student-training-course-mapping/mycrtcourseslist", List.of(
                    new KlerpMenuSubItem("CRT Courses", "/portal/klerp/crt?tab=CRT+Schedule", "crt/crt-student-training-course-mapping/mycrtcourseslist"),
                    new KlerpMenuSubItem("Attendance", "/portal/klerp/crt?tab=Training+Attendance", "crt/crt-student-attendance-data/attendance_student_view"),
                    new KlerpMenuSubItem("Timetable", "/portal/klerp/timetable", "timetables/universitymasteracademictimetableview/indexstudentindisearch")
            )),
            new KlerpMenuSection("COUNSELLING_DIARY", "Counselling Diary", "STUDENT_SERVICES", "studentinfo/studentcouncellingdairy/counselling_diary_stuview", List.of()),
            new KlerpMenuSection("CLUBS", "Clubs/Activities", "STUDENT_SERVICES", "sac/sac-student-act-club-registration/myindex", List.of(
                    new KlerpMenuSubItem("Register to Club", "/portal/klerp/clubs?tab=Register+to+Club", "sac/sac-student-act-club-registration/myindex"),
                    new KlerpMenuSubItem("Club Events", "/portal/klerp/clubs?tab=Club+Events", "sac/sac-student-events-meta/indexstudent"),
                    new KlerpMenuSubItem("My SIL Points", "/portal/klerp/clubs?tab=My+SIL+Points", "sac/sac-student-events-meta/mysil_points"),
                    new KlerpMenuSubItem("Projects/Consultations", "/portal/klerp/clubs?tab=Projects%2FConsultations", "sac/sac-student-project-consultancy-map-info/myindex"),
                    new KlerpMenuSubItem("Fellowships/Internships", "/portal/klerp/clubs?tab=Fellowships%2FInternships", "sac/sac-internship-fellowship-student-details/myindex"),
                    new KlerpMenuSubItem("Trainings list", "/portal/klerp/clubs?tab=Trainings+List", "sac/sac-student-training-details/indexstudent")
            )),
            new KlerpMenuSection("EXAM_SECTION", "Exam Section", "EXAMINATION", "studentinfo/studentendexamresult/semendresult", List.of(
                    new KlerpMenuSubItem("End Exam Result", "/portal/student/results", "studentinfo/studentendexamresult/semendresult"),
                    new KlerpMenuSubItem("Exam Seating Room", "/portal/klerp/exam_section?tab=Exam+Seating+Room", "examsection/exam-invigilator-student-room-allotment-info/stud_my_seating_plan"),
                    new KlerpMenuSubItem("In Sem Answer Scripts", "/portal/klerp/exam_section?tab=In+Sem+Answer+Scripts", "studentinfo/studentendexamresult/view_my_answer_scripts"),
                    new KlerpMenuSubItem("Take an Exam", "/portal/klerp/exam_section?tab=Take+an+Exam", "studentinfo/studentendexamresult/takeexam")
            )),
            new KlerpMenuSection("FEEDBACK", "Feedback", "STUDENT_SERVICES", "feedback/feedbackstudentresultinfo/indexindi", List.of()),
            new KlerpMenuSection("FEE_PAYMENTS", "Fee Payments", "FEES", "feepayments/studentfeeorderdetailsinfo/my_fee_orders", List.of(
                    new KlerpMenuSubItem("My Payments", "/portal/finance/fees", "feepayments/studentfeeorderdetailsinfo/my_fee_orders"),
                    new KlerpMenuSubItem("My SEM Fee Structure", "/portal/finance/fees", "feepayments/feereports/student_fee_dues"),
                    new KlerpMenuSubItem("Verify Fee Payment Status online", "/portal/finance/fees", "feepayments/studentfeeorderdetailsinfo/verify_payment_status")
            )),
            new KlerpMenuSection("HOSTEL", "Hostel Management", "HOSTEL", "hostel/hosteloccupancyinfo/hostel-room-info", List.of(
                    new KlerpMenuSubItem("Request Hostel Enrollment", "/portal/student/hostel", "hostel/hostelentryrequestschedule/hostelenrollment"),
                    new KlerpMenuSubItem("Room Registration", "/portal/student/hostel", "hostel/hosteloccupancyinfo/bedregistration"),
                    new KlerpMenuSubItem("Power Meter Details", "/portal/student/hostel", "rfid/rfid-card-access-log/get_mypwmeter_reading"),
                    new KlerpMenuSubItem("Apply Out Pass", "/portal/student/hostel", "hostel/hostel-student-outpass-requests-info/my_outpass_list"),
                    new KlerpMenuSubItem("My Hostel Room Info", "/portal/student/hostel", "hostel/hosteloccupancyinfo/hostel-room-info")
            )),
            new KlerpMenuSection("HALLTICKET", "Hallticket", "EXAMINATION", "studentinfo/studentendexamresult/hallticket", List.of()),
            new KlerpMenuSection("INFRASTRUCTURE", "Infrastructure Related", "INFRASTRUCTURE", "infrastructure/infrastructuresoftwarelist/tab_index_student_view", List.of(
                    new KlerpMenuSubItem("Infra Software List", "/portal/klerp/infra_software?tab=Infra+Software+List", "infrastructure/infrastructuresoftwarelist/tab_index_student_view"),
                    new KlerpMenuSubItem("Submit FeedBack", "/portal/klerp/infra_software?tab=Submit+Feedback", "infrafeedback/feedback-infra-fac-response-info/index_input")
            )),
            new KlerpMenuSection("LIBRARY", "Library", "LIBRARY", "library/biblio/index", List.of(
                    new KlerpMenuSubItem("My Book Borrowings", "/portal/services/library", "library/borrowers/my_circulation_history"),
                    new KlerpMenuSubItem("My Dues History", "/portal/services/library", "library/accountlines/my_dues_history"),
                    new KlerpMenuSubItem("Titles List", "/portal/services/library", "library/biblio/index")
            )),
            new KlerpMenuSection("MY_CGPA", "My CGPA", "EXAMINATION", "studentinfo/studentendexamresult/searchgetmycgpa", List.of()),
            new KlerpMenuSection("NODUE", "Nodue", "STUDENT_SERVICES", "nodues/noduesstudentdocumentsinfo/my_dues_fines_student", List.of(
                    new KlerpMenuSubItem("My Dues/Fines", "/portal/klerp/nodue?tab=My+Dues%2FFines", "nodues/noduesstudentdocumentsinfo/my_dues_fines_student"),
                    new KlerpMenuSubItem("Apply for No Dues", "/portal/klerp/nodue?tab=Apply+for+No+Dues", "nodues/noduesstudentdocumentsinfo/create"),
                    new KlerpMenuSubItem("Application Status", "/portal/klerp/nodue?tab=Application+Status", "nodues/noduesstudentapplicationinfo/stu_nodue_status")
            )),
            new KlerpMenuSection("PROFILE", "Profile", "STUDENT_RECORDS", "studentinfo/studentprofileinfo/viewprofileindi", List.of(
                    new KlerpMenuSubItem("View Your Profile", "/portal/profile", "studentinfo/studentprofileinfo/viewprofileindi")
            )),
            new KlerpMenuSection("PSYCHOMETRIC", "Psychometric Tests", "STUDENT_SERVICES", "swearanalysis/psycometric-test-schedules/take_test", List.of(
                    new KlerpMenuSubItem("Test: 16PF", "/portal/klerp/psychometric?tab=16PF", "swearanalysis/psycometric-test-schedules/take_test&item=16PF&id=1"),
                    new KlerpMenuSubItem("Test: REASONING TEST", "/portal/klerp/psychometric?tab=REASONING+TEST", "swearanalysis/psycometric-test-schedules/take_test&item=REASONING+TEST&id=2"),
                    new KlerpMenuSubItem("Test: QUANTITATIVE APTITUDE", "/portal/klerp/psychometric?tab=QUANTITATIVE+APTITUDE", "swearanalysis/psycometric-test-schedules/take_test&item=QUANTITATIVE+APTITUDE&id=3"),
                    new KlerpMenuSubItem("Test: VERBAL APTITUDE", "/portal/klerp/psychometric?tab=VERBAL+APTITUDE", "swearanalysis/psycometric-test-schedules/take_test&item=VERBAL+APTITUDE&id=4"),
                    new KlerpMenuSubItem("Test: MPQ", "/portal/klerp/psychometric?tab=MPQ", "swearanalysis/psycometric-test-schedules/take_test&item=MPQ&id=5")
            )),
            new KlerpMenuSection("QUIZZES", "Quizes", "LMS", "quiz/quizes/tab_index_personal", List.of(
                    new KlerpMenuSubItem("Start Quiz", "/portal/klerp/quiz", "quiz/quizes/tab_index_personal")
            )),
            new KlerpMenuSection("REGISTRAR_OFFICE", "Registrar Office", "STUDENT_SERVICES", "registraroffice/registrarofficecircularsvisibilitylistinfo/tab_index_personal", List.of(
                    new KlerpMenuSubItem("My Circulars List", "/portal/klerp/registrar_office", "registraroffice/registrarofficecircularsvisibilitylistinfo/tab_index_personal")
            )),
            new KlerpMenuSection("TRANSPORT", "My Transportation", "TRANSPORT", "transport/transport-bus-occupancy-info/student-create", List.of(
                    new KlerpMenuSubItem("Student Bus Registration", "/portal/klerp/transport?tab=Route+Pass", "transport/transport-bus-occupancy-info/student-create"),
                    new KlerpMenuSubItem("Student Bus Seat Info", "/portal/klerp/transport?tab=Bus+Timings+%26+Stops", "transport/transport-bus-occupancy-info/student-bus-seat-info")
            )),
            new KlerpMenuSection("TICKETING", "Ticketing Support", "INFRASTRUCTURE", "ticketsupport/ticketingindentraisedinfo/indent_raise_personal", List.of(
                    new KlerpMenuSubItem("Raise Ticket", "/portal/klerp/ticketing", "ticketsupport/ticketingindentraisedinfo/indent_raise_personal")
            )),
            new KlerpMenuSection("TIMETABLE", "Time Tables", "TIMETABLE", "timetables/universitymasteracademictimetableview/indexstudentindisearch", List.of(
                    new KlerpMenuSubItem("My Timetable", "/portal/klerp/timetable", "timetables/universitymasteracademictimetableview/indexstudentindisearch")
            )),
            new KlerpMenuSection("PHD_EXIT_SURVEY", "Phd Exit Survey Feedback", "STUDENT_SERVICES", "phdscholars/phdscholorexitsurveyinfo/index", List.of())
    );

    public static final List<FeePaymentChildItemSpec> FEE_PAYMENT_CHILD_ITEMS = List.of(
            new FeePaymentChildItemSpec(23, "HOSTEL", "Hostel Accommodation Fee", true, null),
            new FeePaymentChildItemSpec(27, "HOSTEL", "Hostel Caution Deposit", false, 5000.0),
            new FeePaymentChildItemSpec(28, "HOSTEL", "Hostel Electricity Deposit", false, 12000.0),
            new FeePaymentChildItemSpec(106, "HOSTEL", "Hostel Mess Charges(Inc. GST)", true, null),
            new FeePaymentChildItemSpec(209, "HOSTEL", "Power Meter Recharge", true, null),
            new FeePaymentChildItemSpec(258, "HOSTEL", "Hostel Registration Fee", false, 5000.0),
            new FeePaymentChildItemSpec(301, "TUITION", "Semester Tuition Fee", true, null),
            new FeePaymentChildItemSpec(302, "END_SEM_EXAM", "Regular End Semester Exam Fee", false, 2500.0),
            new FeePaymentChildItemSpec(303, "EXAM_CERTIFICATES", "Consolidated Marks Memo / Transcript Fee", false, 1500.0),
            new FeePaymentChildItemSpec(304, "RE_REGISTRATION", "Course Re-Registration Fee", false, 6000.0),
            new FeePaymentChildItemSpec(305, "DETAINED_COURSE_REG", "Detained Course Registration Fee", false, 7500.0),
            new FeePaymentChildItemSpec(306, "SKILL_DEVELOPMENT", "Skill Development / Training Fee", true, null),
            new FeePaymentChildItemSpec(307, "DUES", "No-Due / Pending Fines Clearance", true, null),
            new FeePaymentChildItemSpec(308, "OTHER_FEES", "Miscellaneous Academic Fee", true, null)
    );

    public static final List<PaymentGatewayBankSpec> PAYMENT_GATEWAY_BANKS = List.of(
            new PaymentGatewayBankSpec("RAZORPAY", "Razorpay Checkout (UPI / Cards / NetBanking)", "UPI / Cards / NetBanking", "RZP", true),
            new PaymentGatewayBankSpec("SBI", "State Bank of India (SBI Collect)", "NetBanking / Challan", "SBI:P-80045", true),
            new PaymentGatewayBankSpec("HDF", "HDFC Bank Payment Gateway", "Cards / NetBanking", "HDF:P-80045", true),
            new PaymentGatewayBankSpec("ICI", "ICICI Corporate NetBanking", "NetBanking / NEFT", "ICI:P-80045", true)
    );

    public static final List<String> PAYMENT_STEPS = List.of(
            "Step 1: Select the appropriate year of study for which payment is made (e.g., 2nd Year / 3rd Year).",
            "Step 2: Select Odd Sem as default if the fee head has no specific semester mapping.",
            "Step 3: Fill the email and phone number to receive bank/payment gateway confirmations.",
            "Step 4: Verify or enter the payment amount and preferred bank/gateway option.",
            "Step 5: Click Place Order to generate the ERP order reference and complete Razorpay verification."
    );

    public static final List<ProfileTabSpec> STUDENT_PROFILE_TABS = List.of(
            new ProfileTabSpec(0, "PERSONAL_INFORMATION", "Personal Information", "studentinfo/studentprofileinfo/view_stud_per_info1"),
            new ProfileTabSpec(1, "ADDRESS_DETAILS", "Address Details", "studentinfo/studentaddressinfo/tab_index_personal"),
            new ProfileTabSpec(2, "CONTACT_INFORMATION", "Contact Information", "studentinfo/studentcontactnoinfo/tab_index_personal"),
            new ProfileTabSpec(3, "IDENTITY_INFORMATION", "Identity Information", "studentinfo/studentidentityinfo/tab_index_personal"),
            new ProfileTabSpec(4, "DEPENDENTS_DETAILS", "Dependents Details", "studentinfo/studentdependentsinfo/tab_index_personal"),
            new ProfileTabSpec(5, "QUALIFICATION_DETAILS", "Qualification Details", "studentinfo/studentqualificationinfo/tab_index_personal"),
            new ProfileTabSpec(6, "PUBLICATIONS", "Publications", "studentinfo/studentjournalsconferencesinfo/tab_index_personal"),
            new ProfileTabSpec(7, "PATENTS", "Patents", "studentinfo/studentintellectualpropertyinfo/tab_index_personal"),
            new ProfileTabSpec(8, "ACTIVITIES", "Activities", "studentinfo/studentcurricularactivitiesinfo/tab_index_personal"),
            new ProfileTabSpec(9, "AWARDS", "Awards", "studentinfo/studentawardsachievementsinfo/tab_index_personal"),
            new ProfileTabSpec(10, "ADVISORS", "Advisors", "studentinfo/studentadvisorinfo/tab_index_personal"),
            new ProfileTabSpec(11, "DISCIPLINE_ISSUES", "Discipline Issues", "studentinfo/studentdisciplineinfo/tab_index_personal"),
            new ProfileTabSpec(12, "COURSES", "Courses", "studentinfo/studentcoursemappingmasterinfoview/tab_index_personal")
    );

    public static List<FeePaymentChildItemSpec> childItemsForFeeHead(String feeHead) {
        if (feeHead == null || feeHead.isBlank()) {
            return FEE_PAYMENT_CHILD_ITEMS;
        }
        String norm = feeHead.trim().toUpperCase().replace("PAY -", "").trim();
        List<FeePaymentChildItemSpec> matched = FEE_PAYMENT_CHILD_ITEMS.stream()
                .filter(c -> norm.contains(c.feeHeadCode())
                        || c.feeHeadCode().contains(norm.replace(' ', '_'))
                        || (norm.contains("HOSTEL") && "HOSTEL".equals(c.feeHeadCode())))
                .toList();
        return matched.isEmpty() ? FEE_PAYMENT_CHILD_ITEMS : matched;
    }

    public static FeePaymentChildItemSpec findPaymentChildItem(Integer childId) {
        if (childId == null) {
            return null;
        }
        return FEE_PAYMENT_CHILD_ITEMS.stream()
                .filter(c -> c.childId() == childId)
                .findFirst()
                .orElse(null);
    }
}
