package com.nexus.backend.dto;

import com.nexus.backend.academic.CourseRegistration;

import java.time.LocalDateTime;
import java.util.List;

public record StudentDossierResponse(
        StudentProfileResponse student,
        ProfileResponse.ExtendedProfileDto extendedProfile,
        boolean suspended,
        String suspensionReason,
        LocalDateTime suspendedUntil,
        List<StudentAttendanceResponse> attendance,
        List<StudentMarkResponse> marks,
        List<FeeLedgerView> fees,
        List<PaymentTransactionView> payments,
        List<ProfileResponse.GatePassSummary> hostelPasses,
        List<ProfileResponse.DisciplineIssueView> disciplineIssues,
        List<TimeSlotView> timetable,
        List<EnrollmentView> enrollments,
        List<CourseRegistration> courseRegistrations
) {
    public record FeeLedgerView(
            Long id,
            String feeHead,
            Double amount,
            Double paidAmount,
            String status,
            String receiptNo,
            LocalDateTime createdAt
    ) {}

    public record PaymentTransactionView(
            Long id,
            String feeHead,
            Long amountPaise,
            String status,
            String receiptNo,
            LocalDateTime createdAt
    ) {}

    public record TimeSlotView(
            Long id,
            String timeFrame,
            String title,
            String location,
            String facultyName
    ) {}

    public record EnrollmentView(
            Long id,
            String courseName,
            String instructor,
            String category,
            Integer progress,
            String status,
            LocalDateTime enrollmentDate
    ) {}
}
