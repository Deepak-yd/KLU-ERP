class ErpSession {
  const ErpSession({
    required this.token,
    required this.username,
    required this.role,
    required this.name,
  });

  final String token;
  final String username;
  final String role;
  final String name;
}

class DepartmentOption {
  const DepartmentOption({required this.department, required this.code});

  final String department;
  final String code;

  factory DepartmentOption.fromJson(Map<String, dynamic> json) {
    return DepartmentOption(
      department: json['department']?.toString() ?? 'Computer Science',
      code: json['code']?.toString() ?? '01',
    );
  }
}

class AdmissionMetadata {
  const AdmissionMetadata({
    required this.registrationFeeInr,
    required this.departments,
  });

  final double registrationFeeInr;
  final List<DepartmentOption> departments;

  factory AdmissionMetadata.fromJson(Map<String, dynamic> json) {
    final depts = (json['departments'] as List<dynamic>? ?? [])
        .whereType<Map<String, dynamic>>()
        .map(DepartmentOption.fromJson)
        .toList();
    return AdmissionMetadata(
      registrationFeeInr: (json['registrationFeeInr'] as num?)?.toDouble() ?? 15000,
      departments: depts,
    );
  }
}

class AdmissionApplication {
  const AdmissionApplication({
    required this.id,
    required this.applicantName,
    required this.phone,
    required this.email,
    required this.department,
    required this.admissionYear,
    required this.admissionType,
    required this.tenthMarks,
    required this.twelfthMarks,
    this.entranceScore,
    required this.registrationFeeAmount,
    required this.paymentStatus,
    this.razorpayOrderId,
    this.receiptNo,
    required this.status,
    this.verifiedBy,
    this.meritRank,
    this.enrolledStudentId,
    required this.onboardingCompleted,
    required this.hasMarksheet,
    required this.hasAadhaar,
  });

  final int id;
  final String applicantName;
  final String phone;
  final String email;
  final String department;
  final int admissionYear;
  final String admissionType;
  final String tenthMarks;
  final String twelfthMarks;
  final double? entranceScore;
  final double registrationFeeAmount;
  final String paymentStatus;
  final String? razorpayOrderId;
  final String? receiptNo;
  final String status;
  final String? verifiedBy;
  final int? meritRank;
  final String? enrolledStudentId;
  final bool onboardingCompleted;
  final bool hasMarksheet;
  final bool hasAadhaar;

  factory AdmissionApplication.fromJson(Map<String, dynamic> json) {
    return AdmissionApplication(
      id: (json['id'] as num?)?.toInt() ?? 0,
      applicantName: json['applicantName']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      department: json['department']?.toString() ?? '',
      admissionYear: (json['admissionYear'] as num?)?.toInt() ?? 2026,
      admissionType: json['admissionType']?.toString() ?? 'JEE',
      tenthMarks: json['tenthMarks']?.toString() ?? '',
      twelfthMarks: json['twelfthMarks']?.toString() ?? '',
      entranceScore: (json['entranceScore'] as num?)?.toDouble(),
      registrationFeeAmount: (json['registrationFeeAmount'] as num?)?.toDouble() ?? 15000,
      paymentStatus: json['paymentStatus']?.toString() ?? 'NOT_INVOICED',
      razorpayOrderId: json['razorpayOrderId']?.toString(),
      receiptNo: json['receiptNo']?.toString(),
      status: json['status']?.toString() ?? 'APPLIED',
      verifiedBy: json['verifiedBy']?.toString(),
      meritRank: (json['meritRank'] as num?)?.toInt(),
      enrolledStudentId: json['enrolledStudentId']?.toString(),
      onboardingCompleted: json['onboardingCompleted'] == true,
      hasMarksheet: json['hasMarksheet'] == true,
      hasAadhaar: json['hasAadhaar'] == true,
    );
  }
}

class AdmissionTypeChoice {
  const AdmissionTypeChoice({
    required this.value,
    required this.label,
    required this.subtitle,
  });

  final String value;
  final String label;
  final String subtitle;

  static const List<AdmissionTypeChoice> all = [
    AdmissionTypeChoice(value: 'JEE', label: 'JEE', subtitle: 'JEE Main / Advanced'),
    AdmissionTypeChoice(value: '12TH', label: 'Board Merit', subtitle: '12th Board Merit'),
    AdmissionTypeChoice(value: 'ENTRANCE_TEST', label: 'University Entrance Test', subtitle: 'KLUEEE / Entrance'),
    AdmissionTypeChoice(value: 'MANAGEMENT', label: 'Management Quota', subtitle: 'Management Quota'),
  ];
}

class AdmissionWorkflowStageInfo {
  const AdmissionWorkflowStageInfo({
    required this.step,
    required this.title,
    required this.actor,
    required this.statusBadge,
    required this.bullets,
  });

  final int step;
  final String title;
  final String actor;
  final String statusBadge;
  final List<String> bullets;

  static const List<AdmissionWorkflowStageInfo> all = [
    AdmissionWorkflowStageInfo(
      step: 1,
      title: 'Application Creation',
      actor: 'Admission Desk',
      statusBadge: 'APPLIED',
      bullets: [
        'Enter name, phone, email, department, admission year, 10th/12th marks and entrance score.',
        'Select admission type: JEE, Board Merit, University Entrance Test or Management Quota.',
        'Submit application -> APPLIED.',
      ],
    ),
    AdmissionWorkflowStageInfo(
      step: 2,
      title: 'Document & Eligibility Verification',
      actor: 'Admission Officer',
      statusBadge: 'DOCS_VERIFIED',
      bullets: [
        'Verify identity, academic records and eligibility manually.',
        'Record supporting review notes (minimum 8 characters).',
        'Submit verification -> DOCS_VERIFIED.',
      ],
    ),
    AdmissionWorkflowStageInfo(
      step: 3,
      title: 'Merit Approval',
      actor: 'Another authorized officer / Admin',
      statusBadge: 'MERIT_APPROVED',
      bullets: [
        'Review application and enter merit rank.',
        'The officer who performed verification cannot approve the same application.',
        'Approve -> MERIT_APPROVED.',
      ],
    ),
    AdmissionWorkflowStageInfo(
      step: 4,
      title: 'Admission Fee',
      actor: 'Admission Finance',
      statusBadge: 'PAYMENT_PENDING',
      bullets: [
        'Generate INR 15,000 registration fee demand (demo amount).',
        'Payment order and fee ledger are created -> PAYMENT_PENDING.',
        'Successful payment must be verified before enrollment unlocks.',
      ],
    ),
    AdmissionWorkflowStageInfo(
      step: 5,
      title: 'Confirm Enrollment',
      actor: 'Admission Desk / Admin',
      statusBadge: 'ENROLLED',
      bullets: [
        'Confirm admission after payment capture.',
        'System generates a unique University ID, student account, profile and onboarding code.',
        'Fee receipt automatically syncs to the new student ID -> ENROLLED.',
      ],
    ),
    AdmissionWorkflowStageInfo(
      step: 6,
      title: 'Student Activation',
      actor: 'Student',
      statusBadge: 'ACTIVATED',
      bullets: [
        'Student enters University ID and one-time activation code.',
        'Sets their password and completes profile details.',
        'Student ERP portal becomes accessible.',
      ],
    ),
    AdmissionWorkflowStageInfo(
      step: 7,
      title: 'Academic Lifecycle',
      actor: 'Academic & Exam Office',
      statusBadge: 'SEMESTER',
      bullets: [
        'Term/course allocation -> semester fee verification -> course registration -> adviser approval.',
        'Timetable -> attendance -> assignments -> exams and results.',
        'Seat reservation, batch allocation & term fee directly from admission remain pending.',
      ],
    ),
  ];
}
