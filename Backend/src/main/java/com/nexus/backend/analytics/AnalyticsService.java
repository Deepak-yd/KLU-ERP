package com.nexus.backend.analytics;

import com.nexus.backend.academic.CourseRegistration;
import com.nexus.backend.academic.CourseRegistrationRepository;
import com.nexus.backend.academic.SemesterCourseRegistrationService;
import com.nexus.backend.admissions.AdmissionApplication;
import com.nexus.backend.admissions.AdmissionApplicationRepository;
import com.nexus.backend.dto.AnalyticsResponse;
import com.nexus.backend.model.*;
import com.nexus.backend.repository.*;
import com.nexus.backend.services.HostelGatePass;
import com.nexus.backend.services.HostelScope;
import com.nexus.backend.services.HostelGatePassRepository;
import com.nexus.backend.services.MaintenanceTicket;
import com.nexus.backend.services.MaintenanceTicketRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.YearMonth;
import java.util.*;

@Service
public class AnalyticsService {
    private final AttendanceRepository attendanceRepository;
    private final MarkRepository markRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final SubjectRepository subjectRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseMaterialRepository materialRepository;
    private final AssignmentRepository assignmentRepository;
    private final HostelGatePassRepository gatePassRepository;
    private final MaintenanceTicketRepository ticketRepository;
    private final AccessPackageRepository packageRepository;
    private final FacultyRepository facultyRepository;

    @Autowired(required = false)
    private CourseRegistrationRepository registrationRepository;

    @Autowired(required = false)
    private AdmissionApplicationRepository admissionRepository;

    public AnalyticsService(
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            StudentRepository studentRepository,
            UserRepository userRepository
    ) {
        this(attendanceRepository, markRepository, studentRepository, userRepository,
                null, null, null, null, null, null, null, null, null);
    }

    public AnalyticsService(
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            CourseRepository courseRepository,
            SubjectRepository subjectRepository,
            EnrollmentRepository enrollmentRepository,
            CourseMaterialRepository materialRepository,
            AssignmentRepository assignmentRepository,
            HostelGatePassRepository gatePassRepository,
            MaintenanceTicketRepository ticketRepository,
            AccessPackageRepository packageRepository
    ) {
        this(attendanceRepository, markRepository, studentRepository, userRepository,
                courseRepository, subjectRepository, enrollmentRepository, materialRepository,
                assignmentRepository, gatePassRepository, ticketRepository, packageRepository, null);
    }

    @Autowired
    public AnalyticsService(
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            CourseRepository courseRepository,
            SubjectRepository subjectRepository,
            EnrollmentRepository enrollmentRepository,
            CourseMaterialRepository materialRepository,
            AssignmentRepository assignmentRepository,
            HostelGatePassRepository gatePassRepository,
            MaintenanceTicketRepository ticketRepository,
            AccessPackageRepository packageRepository,
            FacultyRepository facultyRepository
    ) {
        this.attendanceRepository = attendanceRepository;
        this.markRepository = markRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.subjectRepository = subjectRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.materialRepository = materialRepository;
        this.assignmentRepository = assignmentRepository;
        this.gatePassRepository = gatePassRepository;
        this.ticketRepository = ticketRepository;
        this.packageRepository = packageRepository;
        this.facultyRepository = facultyRepository;
    }

    @Transactional(readOnly = true)
    public AnalyticsResponse getAnalytics(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        Role role = user.getRole();
        Faculty faculty = (role == Role.FACULTY && facultyRepository != null)
                ? facultyRepository.findByUser(user).orElse(null)
                : null;
        String facultyDept = faculty != null && faculty.getDepartment() != null
                ? faculty.getDepartment()
                : user.getDepartment();

        List<Student> allStudents = studentRepository.findAll();
        List<Student> scopedStudents = resolveScopedStudents(role, user, facultyDept, allStudents);
        Set<Long> studentIds = new HashSet<>();
        for (Student s : scopedStudents) {
            studentIds.add(s.getId());
        }

        List<Mark> visibleMarks = (role == Role.WARDEN || role == Role.ADMISSION) ? List.of() : markRepository.findAll().stream()
                .filter(mark -> mark.getStudent() != null && studentIds.contains(mark.getStudent().getId()))
                .filter(mark -> mark.getSubject() != null && mark.getMarks() != null)
                .toList();
        List<Attendance> visibleAttendance = (role == Role.WARDEN || role == Role.ADMISSION) ? List.of() : attendanceRepository.findAll().stream()
                .filter(item -> item.getStudent() != null && studentIds.contains(item.getStudent().getId()))
                .filter(item -> item.getSubject() != null && item.getStatus() != null && item.getDate() != null)
                .toList();

        Map<Long, VisibleSubjectAggregate> visibleSubjects = aggregateVisibleSubjects(visibleMarks, visibleAttendance);
        List<AnalyticsResponse.SubjectMetric> subjectMetrics = visibleSubjects.values().stream()
                .map(VisibleSubjectAggregate::toMetric)
                .sorted(Comparator.comparing(AnalyticsResponse.SubjectMetric::subject, String.CASE_INSENSITIVE_ORDER))
                .toList();
        List<AnalyticsResponse.AttendanceMetric> attendanceTrend = buildAttendanceTrend(visibleAttendance);

        double markTotal = visibleMarks.stream().mapToDouble(Mark::getMarks).sum();
        Double averageMark = visibleMarks.isEmpty() ? null : round(markTotal / visibleMarks.size());

        long attended = visibleAttendance.stream()
                .filter(item -> item.getStatus() == AttendanceStatus.PRESENT || item.getStatus() == AttendanceStatus.LATE)
                .count();
        long attendanceEligible = visibleAttendance.stream()
                .filter(item -> item.getStatus() != AttendanceStatus.EXCUSED)
                .count();
        // No attendance data is a valid empty-dashboard state, not zero percent.
        Double attendanceRate = attendanceEligible == 0
                ? (role==Role.WARDEN?null:fallbackAttendanceRate(scopedStudents))
                : Double.valueOf(round(attended * 100.0 / attendanceEligible));

        int attentionSubjects = (int) subjectMetrics.stream()
                .filter(metric -> metric.attendanceRate() != null && metric.attendanceRate() < 75)
                .count();

        List<AnalyticsResponse.CourseMetric> courseMetrics = buildCourseMetrics(role, user, faculty, facultyDept, scopedStudents);
        AnalyticsResponse.CampusMetrics campus = buildCampusMetrics(role, user, scopedStudents, courseMetrics);
        AnalyticsResponse.FacultyMetrics facultyMetrics = buildFacultyMetrics(role, user, faculty, facultyDept);
        List<AnalyticsResponse.CategoryCount> roleBreakdown = buildRoleOrBlockBreakdown(role, user);
        List<AnalyticsResponse.CategoryCount> operationsBreakdown = buildOperationsBreakdown(role, user);
        List<AnalyticsResponse.ActivityItem> recentActivity = buildRecentActivity(role, user, courseMetrics);

        int displayedSubjects = subjectMetrics.isEmpty() ? courseMetrics.size() : subjectMetrics.size();
        List<String> insights = buildInsights(role, subjectMetrics, averageMark, attendanceRate, campus, courseMetrics, facultyMetrics);
        String scope = role == Role.STUDENT ? "PERSONAL"
                : (role == Role.FACULTY ? "DEPARTMENT"
                : (role == Role.ADMISSION ? "ADMISSIONS" : "COHORT"));
        int learnerCount = scopedStudents.size();

        return new AnalyticsResponse(
                role.name(),
                scope,
                new AnalyticsResponse.Summary(
                        learnerCount,
                        visibleMarks.size(),
                        displayedSubjects,
                        averageMark,
                        attendanceRate,
                        attentionSubjects
                ),
                campus,
                facultyMetrics,
                subjectMetrics,
                courseMetrics,
                attendanceTrend,
                roleBreakdown,
                operationsBreakdown,
                recentActivity,
                insights
        );
    }

    private List<Student> resolveScopedStudents(Role role, User user, String facultyDept, List<Student> allStudents) {
        if (role == Role.STUDENT) {
            return allStudents.stream()
                    .filter(s -> s.getUser() != null && Objects.equals(s.getUser().getId(), user.getId()))
                    .toList();
        }
        if (role == Role.FACULTY && facultyDept != null && !facultyDept.isBlank()) {
            List<Student> deptMatches = allStudents.stream()
                    .filter(s -> s.getBranch() != null && s.getBranch().trim().equalsIgnoreCase(facultyDept.trim()))
                    .toList();
            return deptMatches.isEmpty() ? allStudents : deptMatches;
        }
        if (role == Role.WARDEN) return allStudents.stream()
            .filter(s->s.getUser()!=null && HostelScope.managesResident(user,s.getUser())).toList();
        return allStudents;
    }

    private Double fallbackAttendanceRate(List<Student> scopedStudents) {
        List<Integer> values = scopedStudents.stream()
                .map(Student::getAttendancePercentage)
                .filter(Objects::nonNull)
                .toList();
        if (values.isEmpty()) return null;
        return round(values.stream().mapToInt(Integer::intValue).average().orElse(0.0));
    }

    private AnalyticsResponse.FacultyMetrics buildFacultyMetrics(Role role, User user, Faculty faculty, String dept) {
        if (role != Role.FACULTY) return null;
        long uploadedCount = materialRepository == null
                ? 0
                : materialRepository.findByUploadedByIgnoreCaseOrderByCreatedAtDesc(user.getUsername()).size();
        return new AnalyticsResponse.FacultyMetrics(
                faculty == null ? null : faculty.getFeedbackScore(),
                faculty == null ? null : faculty.getAuthoredModules(),
                faculty == null ? null : faculty.getResearchCitations(),
                faculty == null ? null : faculty.getIndustrySyncPct(),
                uploadedCount,
                dept
        );
    }

    private AnalyticsResponse.CampusMetrics buildCampusMetrics(
            Role role,
            User user,
            List<Student> scopedStudents,
            List<AnalyticsResponse.CourseMetric> courseMetrics
    ) {
        List<User> allUsers = role == Role.ADMIN ? userRepository.findAll() : List.of();
        long totalUsers = role == Role.ADMIN ? allUsers.size() : scopedStudents.size();
        long totalStudents = role == Role.ADMIN
                ? allUsers.stream().filter(u -> u.getRole() == Role.STUDENT).count()
                : scopedStudents.size();
        long totalFaculty = role == Role.ADMIN ? allUsers.stream().filter(u -> u.getRole() == Role.FACULTY).count() : 0;
        long totalWardens = role == Role.ADMIN ? allUsers.stream().filter(u -> u.getRole() == Role.WARDEN).count() : 0;
        long totalPackages = (role == Role.ADMIN && packageRepository != null) ? packageRepository.count() : 0;

        long totalCourses = role == Role.WARDEN
                ? 0
                : (role == Role.ADMIN && courseRepository != null ? courseRepository.count() : courseMetrics.size());
        long totalSubjects = (role == Role.WARDEN || subjectRepository == null) ? 0 : subjectRepository.count();

        long totalEnrollments = courseMetrics.stream().mapToLong(AnalyticsResponse.CourseMetric::enrollments).sum();
        if (role == Role.STUDENT && totalEnrollments == 0 && !scopedStudents.isEmpty()) {
            Integer activeCount = scopedStudents.get(0).getActiveCoursesCount();
            totalEnrollments = activeCount == null ? 0 : activeCount;
        }
        long totalMaterials = role == Role.FACULTY
                ? (materialRepository == null ? 0 : materialRepository.findByUploadedByIgnoreCaseOrderByCreatedAtDesc(user.getUsername()).size())
                : courseMetrics.stream().mapToLong(AnalyticsResponse.CourseMetric::materials).sum();
        if (role == Role.ADMIN && materialRepository != null) {
            totalMaterials = materialRepository.count();
        }
        long totalAssignments = role == Role.ADMIN && assignmentRepository != null
                ? assignmentRepository.count()
                : courseMetrics.stream().mapToLong(AnalyticsResponse.CourseMetric::assignments).sum();

        List<HostelGatePass> passes = List.of();
        if (gatePassRepository != null && role != Role.FACULTY) {
            passes = role == Role.STUDENT
                    ? gatePassRepository.findByStudentUsernameOrderByOutTimeDesc(user.getUsername())
                    : gatePassRepository.findAll();
        }
        if (role==Role.WARDEN) passes=passes.stream().filter(p->HostelScope.managesPass(user,p,userRepository)).toList();
        long pendingPasses = passes.stream().filter(p -> "REQUESTED".equalsIgnoreCase(p.getStatus())).count();
        long approvedPasses = passes.stream().filter(p -> "WARDEN_APPROVED".equalsIgnoreCase(p.getStatus())).count();

        List<MaintenanceTicket> tickets = List.of();
        if (ticketRepository != null && role != Role.FACULTY) {
            tickets = role == Role.STUDENT
                    ? ticketRepository.findAll().stream().filter(t -> user.getUsername().equalsIgnoreCase(t.getRaisedBy())).toList()
                    : ticketRepository.findAll();
        }
        if (role==Role.WARDEN) tickets=tickets.stream().filter(t->HostelScope.managesTicket(user,t,userRepository)).toList();
        long openTickets = tickets.stream().filter(t -> "OPEN".equalsIgnoreCase(t.getStatus())).count();
        long resolvedTickets = tickets.stream().filter(t -> "RESOLVED".equalsIgnoreCase(t.getStatus()) || "CLOSED".equalsIgnoreCase(t.getStatus())).count();

        List<Double> cgpas = scopedStudents.stream().map(Student::getCgpa).filter(Objects::nonNull).toList();
        Double averageCgpa = role==Role.WARDEN || cgpas.isEmpty() ? null : round(cgpas.stream().mapToDouble(Double::doubleValue).average().orElse(0.0));
        double totalFeeDue = role==Role.WARDEN ? 0 : scopedStudents.stream()
                .map(Student::getFeeDue)
                .filter(Objects::nonNull)
                .mapToDouble(Double::doubleValue)
                .sum();

        return new AnalyticsResponse.CampusMetrics(
                totalUsers, totalStudents, totalFaculty, totalWardens, totalPackages,
                totalCourses, totalSubjects, totalEnrollments, totalMaterials, totalAssignments,
                pendingPasses, approvedPasses, openTickets, resolvedTickets,
                averageCgpa, round(totalFeeDue)
        );
    }

    private List<AnalyticsResponse.CourseMetric> buildCourseMetrics(
            Role role,
            User user,
            Faculty faculty,
            String dept,
            List<Student> scopedStudents
    ) {
        if (role == Role.WARDEN || role == Role.ADMISSION || courseRepository == null) return List.of();
        List<Course> allCourses = courseRepository.findAll();
        if (allCourses.isEmpty()) return List.of();

        List<Enrollment> enrollments = enrollmentRepository == null ? List.of() : enrollmentRepository.findAll();
        List<CourseMaterial> materials = materialRepository == null ? List.of() : materialRepository.findAll();
        List<Assignment> assignments = assignmentRepository == null ? List.of() : assignmentRepository.findAll();

        List<Course> filteredCourses = allCourses;
        List<CourseRegistration> studentSavedRegs = List.of();
        if (role == Role.STUDENT) {
            Set<Long> myIds = scopedStudents.stream().map(Student::getId).collect(java.util.stream.Collectors.toSet());
            Set<Long> enrolledIds = new HashSet<>();
            enrollments.stream()
                    .filter(e -> e.getStudent() != null && myIds.contains(e.getStudent().getId()) && e.getCourse() != null)
                    .forEach(e -> enrolledIds.add(e.getCourse().getId()));
            scopedStudents.stream()
                    .map(Student::getCourse)
                    .filter(Objects::nonNull)
                    .forEach(c -> enrolledIds.add(c.getId()));
            if (registrationRepository != null) {
                studentSavedRegs = registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(user.getUsername()).stream()
                        .filter(r -> SemesterCourseRegistrationService.isSavedStatus(r.getStatus()))
                        .toList();
                Set<String> savedNames = studentSavedRegs.stream()
                        .map(CourseRegistration::getCourseName)
                        .filter(Objects::nonNull)
                        .map(s -> s.toLowerCase(Locale.ROOT))
                        .collect(java.util.stream.Collectors.toSet());
                allCourses.stream()
                        .filter(c -> c.getName() != null && savedNames.contains(c.getName().toLowerCase(Locale.ROOT)))
                        .forEach(c -> enrolledIds.add(c.getId()));
            }
            filteredCourses = allCourses.stream().filter(c -> enrolledIds.contains(c.getId())).toList();
        } else if (role == Role.FACULTY) {
            Set<Long> authoredCourseIds = new HashSet<>();
            materials.stream()
                    .filter(m -> user.getUsername().equalsIgnoreCase(m.getUploadedBy()) && m.getCourse() != null)
                    .forEach(m -> authoredCourseIds.add(m.getCourse().getId()));
            String facultyName = faculty != null && faculty.getName() != null ? faculty.getName() : user.getName();
            List<Course> own = allCourses.stream()
                    .filter(c -> authoredCourseIds.contains(c.getId())
                            || (c.getInstructor() != null && (c.getInstructor().equalsIgnoreCase(user.getUsername())
                            || (facultyName != null && c.getInstructor().equalsIgnoreCase(facultyName))))
                            || (dept != null && c.getCategory() != null && c.getCategory().equalsIgnoreCase(dept)))
                    .toList();
            filteredCourses = own.isEmpty() ? allCourses : own;
        }

        return filteredCourses.stream()
                .limit(10)
                .map(course -> {
                    long enrCount = role == Role.STUDENT
                            ? enrollments.stream()
                                    .filter(e -> e.getCourse() != null && Objects.equals(e.getCourse().getId(), course.getId())
                                            && e.getStudent() != null && scopedStudents.stream().anyMatch(s -> Objects.equals(s.getId(), e.getStudent().getId())))
                                    .count()
                            : enrollments.stream()
                                    .filter(e -> e.getCourse() != null && Objects.equals(e.getCourse().getId(), course.getId()))
                                    .count();
                    long matCount = materials.stream()
                            .filter(m -> m.getCourse() != null && Objects.equals(m.getCourse().getId(), course.getId()))
                            .count();
                    long asgCount = assignments.stream()
                            .filter(a -> a.getCourse() != null && Objects.equals(a.getCourse().getId(), course.getId()))
                            .count();
                    return new AnalyticsResponse.CourseMetric(
                            course.getId(),
                            course.getName(),
                            course.getInstructor(),
                            course.getCategory(),
                            enrCount,
                            matCount,
                            asgCount
                    );
                })
                .toList();
    }

    private List<AnalyticsResponse.CategoryCount> buildRoleOrBlockBreakdown(Role role, User user) {
        if (role == Role.ADMIN) {
            List<User> users = userRepository.findAll();
            return List.of(
                    new AnalyticsResponse.CategoryCount("Students", users.stream().filter(u -> u.getRole() == Role.STUDENT).count()),
                    new AnalyticsResponse.CategoryCount("Faculty", users.stream().filter(u -> u.getRole() == Role.FACULTY).count()),
                    new AnalyticsResponse.CategoryCount("Wardens", users.stream().filter(u -> u.getRole() == Role.WARDEN).count()),
                    new AnalyticsResponse.CategoryCount("Admissions", users.stream().filter(u -> u.getRole() == Role.ADMISSION).count()),
                    new AnalyticsResponse.CategoryCount("Admins", users.stream().filter(u -> u.getRole() == Role.ADMIN).count())
            );
        }
        if (role == Role.ADMISSION) {
            List<AdmissionApplication> apps = admissionRepository == null ? List.of() : admissionRepository.findAll();
            Map<String, Long> byDept = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
            for (AdmissionApplication app : apps) {
                if (app.getDepartment() != null && !app.getDepartment().isBlank()) {
                    byDept.merge(app.getDepartment().trim(), 1L, Long::sum);
                }
            }
            return byDept.entrySet().stream()
                    .map(e -> new AnalyticsResponse.CategoryCount(e.getKey(), e.getValue()))
                    .toList();
        }
        if (role == Role.WARDEN) {
            Map<String, Long> byBlock = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
            for (User u : userRepository.findByRole(Role.STUDENT)) {
                if(!HostelScope.managesResident(user,u))continue;
                String block = u.getHostelBlock() != null && !u.getHostelBlock().isBlank()
                        ? u.getHostelBlock().trim()
                        : "Day Scholar";
                byBlock.merge(block, 1L, Long::sum);
            }
            return byBlock.entrySet().stream()
                    .map(e -> new AnalyticsResponse.CategoryCount(e.getKey(), e.getValue()))
                    .toList();
        }
        return List.of();
    }

    private List<AnalyticsResponse.CategoryCount> buildOperationsBreakdown(Role role, User user) {
        String username=user.getUsername();
        if (role == Role.FACULTY) {
            return List.of();
        }
        if (role == Role.ADMISSION) {
            List<AdmissionApplication> apps = admissionRepository == null ? List.of() : admissionRepository.findAll();
            long paid = apps.stream().filter(a -> "PAID".equalsIgnoreCase(a.getPaymentStatus())).count();
            long pendingPay = apps.stream().filter(a -> !"PAID".equalsIgnoreCase(a.getPaymentStatus())).count();
            long onboarded = apps.stream().filter(AdmissionApplication::isOnboardingCompleted).count();
            long awaitingOnboard = apps.stream()
                    .filter(a -> a.getEnrolledStudentId() != null && !a.isOnboardingCompleted())
                    .count();
            return List.of(
                    new AnalyticsResponse.CategoryCount("Fee Paid (15k)", paid),
                    new AnalyticsResponse.CategoryCount("Payment Pending", pendingPay),
                    new AnalyticsResponse.CategoryCount("Onboarded Students", onboarded),
                    new AnalyticsResponse.CategoryCount("Awaiting Student Update", awaitingOnboard)
            );
        }
        List<HostelGatePass> passes = gatePassRepository == null ? List.of() : gatePassRepository.findAll();
        List<MaintenanceTicket> tickets = ticketRepository == null ? List.of() : ticketRepository.findAll();

        if (role==Role.WARDEN) {
            passes=passes.stream().filter(p->HostelScope.managesPass(user,p,userRepository)).toList();
            tickets=tickets.stream().filter(t->HostelScope.managesTicket(user,t,userRepository)).toList();
        }
        if (role == Role.STUDENT) {
            passes = passes.stream().filter(p -> username.equalsIgnoreCase(p.getStudentUsername())).toList();
            tickets = tickets.stream().filter(t -> username.equalsIgnoreCase(t.getRaisedBy())).toList();
            if (passes.isEmpty() && tickets.isEmpty()) {
                return List.of();
            }
        }

        long pendingPasses = passes.stream().filter(p -> "REQUESTED".equalsIgnoreCase(p.getStatus())).count();
        long approvedPasses = passes.stream().filter(p -> "WARDEN_APPROVED".equalsIgnoreCase(p.getStatus())).count();
        long openTickets = tickets.stream().filter(t -> "OPEN".equalsIgnoreCase(t.getStatus())).count();
        long resolvedTickets = tickets.stream().filter(t -> "RESOLVED".equalsIgnoreCase(t.getStatus()) || "CLOSED".equalsIgnoreCase(t.getStatus())).count();

        return List.of(
                new AnalyticsResponse.CategoryCount("Approved Passes", approvedPasses),
                new AnalyticsResponse.CategoryCount("Pending Passes", pendingPasses),
                new AnalyticsResponse.CategoryCount("Open Tickets", openTickets),
                new AnalyticsResponse.CategoryCount("Resolved Tickets", resolvedTickets)
        );
    }

    private List<AnalyticsResponse.ActivityItem> buildRecentActivity(
            Role role,
            User user,
            List<AnalyticsResponse.CourseMetric> courseMetrics
    ) {
        String username=user.getUsername();
        List<AnalyticsResponse.ActivityItem> feed = new ArrayList<>();

        if (role == Role.ADMISSION && admissionRepository != null) {
            admissionRepository.findAllByOrderByCreatedAtDesc().stream()
                    .limit(6)
                    .forEach(app -> feed.add(new AnalyticsResponse.ActivityItem(
                            "ADMISSION",
                            app.getEnrolledStudentId() != null ? app.getEnrolledStudentId() + " · " + app.getApplicantName() : app.getApplicantName(),
                            app.getDepartment() + " · " + (app.getAdmissionType() == null ? "GENERAL" : app.getAdmissionType()),
                            app.getStatus(),
                            app.getCreatedAt()
                    )));
            return feed;
        }

        if (role != Role.WARDEN && materialRepository != null) {
            List<CourseMaterial> mats;
            if (role == Role.FACULTY) {
                mats = materialRepository.findByUploadedByIgnoreCaseOrderByCreatedAtDesc(username);
            } else if (role == Role.STUDENT) {
                List<Long> courseIds = courseMetrics.stream().map(AnalyticsResponse.CourseMetric::courseId).toList();
                mats = courseIds.isEmpty() ? List.of() : materialRepository.findByCourseIdInOrderByCreatedAtDesc(courseIds);
            } else {
                mats = materialRepository.findAllByOrderByCreatedAtDesc();
            }
            mats.stream()
                    .limit(4)
                    .forEach(mat -> feed.add(new AnalyticsResponse.ActivityItem(
                            "MATERIAL",
                            mat.getTitle(),
                            (mat.getCourse() != null ? mat.getCourse().getName() + " · " : "") + mat.getMaterialType(),
                            "AVAILABLE",
                            mat.getCreatedAt()
                    )));
        }

        if (role != Role.FACULTY && gatePassRepository != null) {
            List<HostelGatePass> passes = role == Role.STUDENT
                    ? gatePassRepository.findTop5ByStudentUsernameOrderByOutTimeDesc(username)
                    : role==Role.WARDEN ? gatePassRepository.findAll().stream().filter(p->HostelScope.managesPass(user,p,userRepository))
                    .sorted(Comparator.comparing(HostelGatePass::getOutTime,Comparator.nullsLast(Comparator.reverseOrder()))).toList() : gatePassRepository.findTop5ByOrderByOutTimeDesc();
            passes.stream()
                    .limit(4)
                    .forEach(pass -> feed.add(new AnalyticsResponse.ActivityItem(
                            "HOSTEL",
                            pass.getHostelBlock() + " · Room " + pass.getRoomNo(),
                            role == Role.STUDENT ? pass.getReason() : pass.getStudentUsername() + " — " + pass.getReason(),
                            pass.getStatus(),
                            pass.getOutTime()
                    )));
        }

        if (role != Role.FACULTY && ticketRepository != null) {
            ticketRepository.findAll().stream()
                    .filter(t -> role != Role.STUDENT || username.equalsIgnoreCase(t.getRaisedBy()))
                    .filter(t -> role!=Role.WARDEN || HostelScope.managesTicket(user,t,userRepository))
                    .sorted(Comparator.comparing(MaintenanceTicket::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                    .limit(4)
                    .forEach(ticket -> feed.add(new AnalyticsResponse.ActivityItem(
                            "TICKET",
                            ticket.getLocation(),
                            ticket.getIssue(),
                            ticket.getStatus(),
                            ticket.getCreatedAt()
                    )));
        }

        return feed.stream()
                .sorted(Comparator.comparing(AnalyticsResponse.ActivityItem::timestamp, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .toList();
    }

    private Map<Long, VisibleSubjectAggregate> aggregateVisibleSubjects(
            List<Mark> marks,
            List<Attendance> attendance
    ) {
        Map<Long, VisibleSubjectAggregate> aggregates = new HashMap<>();
        for (Mark mark : marks) {
            VisibleSubjectAggregate aggregate = aggregates.computeIfAbsent(
                    mark.getSubject().getId(),
                    ignored -> new VisibleSubjectAggregate(mark.getSubject().getName())
            );
            aggregate.addMark(mark.getMarks());
        }
        for (Attendance item : attendance) {
            VisibleSubjectAggregate aggregate = aggregates.computeIfAbsent(
                    item.getSubject().getId(),
                    ignored -> new VisibleSubjectAggregate(item.getSubject().getName())
            );
            aggregate.addAttendance(item.getStatus());
        }
        return aggregates;
    }

    private List<AnalyticsResponse.AttendanceMetric> buildAttendanceTrend(List<Attendance> attendance) {
        Map<YearMonth, PeriodAggregate> periods = new TreeMap<>();
        for (Attendance item : attendance) {
            YearMonth month = YearMonth.from(item.getDate());
            periods.computeIfAbsent(month, ignored -> new PeriodAggregate()).add(item.getStatus());
        }
        return periods.entrySet().stream()
                .filter(entry -> entry.getValue().eligibleCount > 0)
                .map(entry -> new AnalyticsResponse.AttendanceMetric(
                        entry.getKey().toString(),
                        entry.getValue().eligibleCount,
                        round(entry.getValue().attendedCount * 100.0 / entry.getValue().eligibleCount)
                ))
                .toList();
    }

    private List<String> buildInsights(
            Role role,
            List<AnalyticsResponse.SubjectMetric> subjects,
            Double averageMark,
            Double attendanceRate,
            AnalyticsResponse.CampusMetrics campus,
            List<AnalyticsResponse.CourseMetric> courseMetrics,
            AnalyticsResponse.FacultyMetrics facultyMetrics
    ) {
        List<String> insights = new ArrayList<>();
        if (role == Role.WARDEN) {
            insights.add(campus.pendingGatePasses() > 0
                    ? campus.pendingGatePasses() + " hostel gate pass request(s) awaiting Warden review."
                    : "All submitted hostel gate pass requests have been processed.");
            insights.add(campus.openMaintenanceTickets() > 0
                    ? campus.openMaintenanceTickets() + " maintenance ticket(s) remain open across residence halls."
                    : "No open maintenance tickets in residence halls.");
            insights.add("Monitoring " + campus.totalStudents() + " resident profile(s) under your hall oversight.");
            return insights;
        }

        if (role == Role.ADMISSION) {
            List<AdmissionApplication> apps = admissionRepository == null ? List.of() : admissionRepository.findAll();
            long enrolled = apps.stream().filter(a -> a.getEnrolledStudentId() != null).count();
            long completed = apps.stream().filter(AdmissionApplication::isOnboardingCompleted).count();
            insights.add(enrolled + " student(s) issued sequential University Register IDs after INR 15,000 Razorpay registration payment.");
            insights.add((enrolled - completed) + " newly registered student(s) are pending self-onboarding via /student-onboarding.");
            insights.add(completed + " student(s) have updated full personal/academic details and activated ERP passwords.");
            return insights;
        }

        if (role == Role.FACULTY) {
            long uploaded = facultyMetrics == null ? 0 : facultyMetrics.uploadedMaterials();
            insights.add("Managing " + courseMetrics.size() + " course(s) with " + uploaded + " material(s) uploaded by you.");
            if (attendanceRate != null) {
                insights.add("Your department cohort attendance averages " + attendanceRate + "%.");
            }
            if (subjects.isEmpty()) {
                insights.add("Record marks or attendance sessions to view per-subject performance trends.");
            } else {
                subjects.stream()
                        .filter(s -> s.attendanceRate() != null && s.attendanceRate() < 75)
                        .findFirst()
                        .ifPresent(s -> insights.add(s.subject() + " has " + s.attendanceRate() + "% attendance — follow up recommended."));
            }
            return insights;
        }

        if (subjects.isEmpty()) {
            insights.add(courseMetrics.isEmpty()
                    ? "No enrolled courses or assessments recorded yet for your account."
                    : "Tracking " + courseMetrics.size() + " enrolled course(s); subject grades will appear as faculty publish marks.");
        } else {
            subjects.stream()
                    .filter(s -> s.averageMark() != null)
                    .max(Comparator.comparingDouble(AnalyticsResponse.SubjectMetric::averageMark))
                    .ifPresent(s -> insights.add("Highest recorded average is in " + s.subject() + " (" + s.averageMark() + ")."));
        }

        if (attendanceRate != null) {
            insights.add(attendanceRate < 75
                    ? "Your attendance (" + attendanceRate + "%) is below the 75% hall ticket requirement."
                    : "Your attendance (" + attendanceRate + "%) meets the 75% exam compliance threshold.");
        }
        if (role == Role.STUDENT && campus.totalFeeDue() != null && campus.totalFeeDue() > 0) {
            insights.add("Outstanding fee balance: INR " + Math.round(campus.totalFeeDue()) + ".");
        }
        if (role == Role.ADMIN) {
            insights.add("Administering " + campus.totalUsers() + " portal user(s) across " + campus.totalPackages() + " access package(s).");
        }
        if (averageMark != null) {
            insights.add("Overall average mark across recorded assessments: " + averageMark + ".");
        }
        return insights;
    }

    private static double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private static final class VisibleSubjectAggregate {
        private final String subject;
        private double markTotal;
        private int markCount;
        private int attendanceCount;
        private int attendedCount;

        private VisibleSubjectAggregate(String subject) {
            this.subject = subject;
        }

        private void addMark(int mark) {
            markTotal += mark;
            markCount++;
        }

        private void addAttendance(AttendanceStatus status) {
            if (status == AttendanceStatus.EXCUSED) return;
            attendanceCount++;
            if (status == AttendanceStatus.PRESENT || status == AttendanceStatus.LATE) attendedCount++;
        }

        private AnalyticsResponse.SubjectMetric toMetric() {
            return new AnalyticsResponse.SubjectMetric(
                    subject,
                    markCount,
                    markCount == 0 ? null : round(markTotal / markCount),
                    attendanceCount == 0 ? null : round(attendedCount * 100.0 / attendanceCount)
            );
        }
    }

    private static final class PeriodAggregate {
        private int eligibleCount;
        private int attendedCount;

        private void add(AttendanceStatus status) {
            if (status == AttendanceStatus.EXCUSED) return;
            eligibleCount++;
            if (status == AttendanceStatus.PRESENT || status == AttendanceStatus.LATE) attendedCount++;
        }
    }
}
