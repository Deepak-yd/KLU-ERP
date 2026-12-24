package com.nexus.backend.bootstrap;

import com.nexus.backend.ids.InstitutionalIdService;
import com.nexus.backend.model.Assignment;
import com.nexus.backend.model.Attendance;
import com.nexus.backend.model.AttendanceStatus;
import com.nexus.backend.model.Course;
import com.nexus.backend.model.Enrollment;
import com.nexus.backend.model.Mark;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.Subject;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.AssignmentRepository;
import com.nexus.backend.repository.AttendanceRepository;
import com.nexus.backend.repository.CourseRepository;
import com.nexus.backend.repository.EnrollmentRepository;
import com.nexus.backend.repository.FacultyRepository;
import com.nexus.backend.repository.MarkRepository;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.SubjectRepository;
import com.nexus.backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SyntheticDemoDataService {
    private static final String DEMO_STUDENT_PREFIX = "Demo Student ";
    private static final int STUDENT_COUNT = 1000;
    private static final int ATTENDANCE_SESSIONS = 4;
    private static final List<String> DEPARTMENTS = List.of(
            "Computer Science",
            "Information Technology",
            "Electronics & Communication",
            "Electrical & Electronics",
            "Mechanical",
            "Civil",
            "Business Administration",
            "Pharmacy"
    );

    private final AssignmentRepository assignmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final FacultyRepository facultyRepository;
    private final InstitutionalIdService institutionalIdService;
    private final MarkRepository markRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();
    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;

    public SyntheticDemoDataService(
            AssignmentRepository assignmentRepository,
            AttendanceRepository attendanceRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            FacultyRepository facultyRepository,
            InstitutionalIdService institutionalIdService,
            MarkRepository markRepository,
            PasswordEncoder passwordEncoder,
            StudentRepository studentRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository
    ) {
        this.assignmentRepository = assignmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.facultyRepository = facultyRepository;
        this.institutionalIdService = institutionalIdService;
        this.markRepository = markRepository;
        this.passwordEncoder = passwordEncoder;
        this.studentRepository = studentRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public boolean isComplete() {
        return studentRepository.count() == STUDENT_COUNT
                && studentRepository.countByNameStartingWithIgnoreCase(DEMO_STUDENT_PREFIX) == STUDENT_COUNT
                && userRepository.count() == STUDENT_COUNT + adminUserCount()
                && facultyRepository.count() == 0
                && courseRepository.count() == DEPARTMENTS.size()
                && subjectRepository.count() == DEPARTMENTS.size()
                && assignmentRepository.count() == DEPARTMENTS.size()
                && enrollmentRepository.count() == STUDENT_COUNT
                && attendanceRepository.count() == (long) STUDENT_COUNT * ATTENDANCE_SESSIONS
                && markRepository.count() == STUDENT_COUNT;
    }

    @Transactional(readOnly = true)
    public boolean isEmpty() {
        return studentRepository.count() == 0
                && userRepository.count() == adminUserCount()
                && facultyRepository.count() == 0
                && courseRepository.count() == 0
                && subjectRepository.count() == 0
                && assignmentRepository.count() == 0
                && enrollmentRepository.count() == 0
                && attendanceRepository.count() == 0
                && markRepository.count() == 0;
    }

    @Transactional(rollbackFor = IOException.class)
    public void seed(Path credentialsFile) throws IOException {
        if (!isEmpty()) {
            throw new IllegalStateException(
                    "Refusing to mix synthetic demo records with existing student or academic data."
            );
        }

        Map<String, Course> courses = createCourses();
        Map<String, Subject> subjects = createSubjects(courses);
        createAssignments(courses);

        List<User> users = new ArrayList<>(STUDENT_COUNT);
        List<Student> students = new ArrayList<>(STUDENT_COUNT);
        List<Enrollment> enrollments = new ArrayList<>(STUDENT_COUNT);
        List<Attendance> attendances = new ArrayList<>(STUDENT_COUNT * ATTENDANCE_SESSIONS);
        List<Mark> marks = new ArrayList<>(STUDENT_COUNT);
        StringBuilder credentials = new StringBuilder("institutional_id,password,record_type\n");
        int[] courseSizes = new int[DEPARTMENTS.size()];

        for (int index = 0; index < STUDENT_COUNT; index++) {
            String department = DEPARTMENTS.get(index % DEPARTMENTS.size());
            int admissionYear = 2022 + (index / DEPARTMENTS.size()) % 5;
            String institutionalId = institutionalIdService.nextStudentId(admissionYear, department);
            String studentNumber = String.format("%04d", index + 1);
            String name = DEMO_STUDENT_PREFIX + studentNumber;
            String temporaryPassword = generateTemporaryPassword();
            User user = User.builder()
                    .username(institutionalId)
                    .name(name)
                    .email("demo.student." + studentNumber + "@demo.invalid")
                    .password(passwordEncoder.encode(temporaryPassword))
                    .role(Role.STUDENT)
                    .build();
            users.add(user);
            credentials.append(institutionalId).append(',')
                    .append(temporaryPassword).append(",SYNTHETIC_DEMO\n");
        }
        userRepository.saveAll(users);

        for (int index = 0; index < STUDENT_COUNT; index++) {
            String department = DEPARTMENTS.get(index % DEPARTMENTS.size());
            int admissionYear = 2022 + (index / DEPARTMENTS.size()) % 5;
            User user = users.get(index);
            Course course = courses.get(department);
            Subject subject = subjects.get(department);
            int presentSessions = 0;
            List<Attendance> studentAttendance = new ArrayList<>(ATTENDANCE_SESSIONS);

            for (int session = 0; session < ATTENDANCE_SESSIONS; session++) {
                boolean present = secureRandom.nextInt(100) < 80;
                if (present) presentSessions++;
                studentAttendance.add(Attendance.builder()
                        .student(null)
                        .subject(subject)
                        .date(LocalDate.now().minusDays(session + 1))
                        .status(present ? AttendanceStatus.PRESENT : AttendanceStatus.ABSENT)
                        .build());
            }

            Student student = Student.builder()
                    .user(user)
                    .name(user.getName())
                    .institutionalId(user.getUsername())
                    .admissionYear(admissionYear)
                    .branch(department)
                    .course(course)
                    .cgpa(5.0 + secureRandom.nextDouble() * 5.0)
                    .feeDue((double) secureRandom.nextInt(100001))
                    .attendancePercentage(presentSessions * 100 / ATTENDANCE_SESSIONS)
                    .completionPercentage(secureRandom.nextInt(101))
                    .activeCoursesCount(1)
                    .build();
            students.add(student);
            courseSizes[index % DEPARTMENTS.size()]++;
            enrollments.add(Enrollment.builder()
                    .student(student)
                    .course(course)
                    .progress(secureRandom.nextInt(101))
                    .status("ACTIVE")
                    .build());
            for (Attendance attendance : studentAttendance) {
                attendance.setStudent(student);
                attendances.add(attendance);
            }

            int score = 40 + secureRandom.nextInt(61);
            marks.add(Mark.builder()
                    .student(student)
                    .subject(subject)
                    .marks(score)
                    .grade(gradeFor(score))
                    .build());
        }

        for (int index = 0; index < DEPARTMENTS.size(); index++) {
            courses.get(DEPARTMENTS.get(index)).setStudentsCount(courseSizes[index]);
        }
        studentRepository.saveAll(students);
        for (String department : DEPARTMENTS) {
            courses.put(department, courseRepository.save(courses.get(department)));
        }
        enrollmentRepository.saveAll(enrollments);
        attendanceRepository.saveAll(attendances);
        markRepository.saveAll(marks);
        Files.writeString(
                credentialsFile,
                credentials,
                StandardCharsets.UTF_8,
                StandardOpenOption.TRUNCATE_EXISTING,
                StandardOpenOption.WRITE
        );
    }

    private Map<String, Course> createCourses() {
        Map<String, Course> courses = new LinkedHashMap<>();
        for (int index = 0; index < DEPARTMENTS.size(); index++) {
            String department = DEPARTMENTS.get(index);
            Course course = Course.builder()
                    .name("DEMO - " + department + " Foundations")
                    .category(department)
                    .complexity("DEMO")
                    .description("Synthetic demo-only course record for " + department + ".")
                    .build();
            courses.put(department, course);
        }
        courseRepository.saveAll(courses.values());
        return courses;
    }

    private Map<String, Subject> createSubjects(Map<String, Course> courses) {
        Map<String, Subject> subjects = new LinkedHashMap<>();
        for (int index = 0; index < DEPARTMENTS.size(); index++) {
            String department = DEPARTMENTS.get(index);
            Subject subject = Subject.builder()
                    .name("DEMO - " + department + " Fundamentals")
                    .code("DEMO-" + String.format("%02d", index + 1))
                    .room("DEMO")
                    .credit(3)
                    .status("DEMO")
                    .course(courses.get(department))
                    .build();
            subjects.put(department, subject);
        }
        for (String department : DEPARTMENTS) {
            subjects.put(department, subjectRepository.save(subjects.get(department)));
        }
        return subjects;
    }

    private void createAssignments(Map<String, Course> courses) {
        List<Assignment> assignments = new ArrayList<>(DEPARTMENTS.size());
        for (String department : DEPARTMENTS) {
            assignments.add(Assignment.builder()
                    .title("DEMO - " + department + " Introduction")
                    .description("Synthetic demo-only assignment; this is not an official KLU assessment.")
                    .course(courses.get(department))
                    .priority("Low")
                    .status("ACTIVE")
                    .deadline(LocalDateTime.now().plusDays(14))
                    .build());
        }
        assignmentRepository.saveAll(assignments);
    }

    private long adminUserCount() {
        return userRepository.findAll().stream().filter(user -> user.getRole() == Role.ADMIN).count();
    }

    private String generateTemporaryPassword() {
        byte[] randomBytes = new byte[24];
        secureRandom.nextBytes(randomBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
    }

    private String gradeFor(int score) {
        if (score >= 90) return "A";
        if (score >= 80) return "B";
        if (score >= 70) return "C";
        if (score >= 60) return "D";
        return "F";
    }
}
