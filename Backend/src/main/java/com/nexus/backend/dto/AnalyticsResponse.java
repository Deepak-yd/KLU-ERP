package com.nexus.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public record AnalyticsResponse(
        String role,
        String scope,
        Summary summary,
        CampusMetrics campus,
        FacultyMetrics faculty,
        List<SubjectMetric> subjects,
        List<CourseMetric> courses,
        List<AttendanceMetric> attendanceTrend,
        List<CategoryCount> roleBreakdown,
        List<CategoryCount> operationsBreakdown,
        List<ActivityItem> recentActivity,
        List<String> insights
) {
    public record Summary(
            int learnerCount,
            int assessmentCount,
            int subjectCount,
            Double averageMark,
            Double attendanceRate,
            int attentionSubjects
    ) {}

    public record CampusMetrics(
            long totalUsers,
            long totalStudents,
            long totalFaculty,
            long totalWardens,
            long totalPackages,
            long totalCourses,
            long totalSubjects,
            long totalEnrollments,
            long totalMaterials,
            long totalAssignments,
            long pendingGatePasses,
            long approvedGatePasses,
            long openMaintenanceTickets,
            long resolvedMaintenanceTickets,
            Double averageCgpa,
            Double totalFeeDue
    ) {}

    public record FacultyMetrics(
            Double feedbackScore,
            Integer authoredModules,
            Integer researchCitations,
            String industrySyncPct,
            long uploadedMaterials,
            String department
    ) {}

    public record SubjectMetric(
            String subject,
            int assessments,
            Double averageMark,
            Double attendanceRate
    ) {}

    public record CourseMetric(
            Long courseId,
            String courseName,
            String instructor,
            String category,
            long enrollments,
            long materials,
            long assignments
    ) {}

    public record AttendanceMetric(
            String period,
            int sessions,
            double attendanceRate
    ) {}

    public record CategoryCount(
            String name,
            long count
    ) {}

    public record ActivityItem(
            String type,
            String title,
            String detail,
            String status,
            LocalDateTime timestamp
    ) {}
}
