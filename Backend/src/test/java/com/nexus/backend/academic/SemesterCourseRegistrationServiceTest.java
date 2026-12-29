package com.nexus.backend.academic;

import com.nexus.backend.events.EventBusService;
import com.nexus.backend.finance.FeeLedger;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.TimeSlot;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.SubjectRepository;
import com.nexus.backend.repository.TimeSlotRepository;
import com.nexus.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

class SemesterCourseRegistrationServiceTest {

    @Test
    void verificationGateHidesContentUntilFacultyOpensSaveLocksErpAndFacultyDeregistersThenReopens() {
        SemesterCourseOfferingRepository offeringRepo = mock(SemesterCourseOfferingRepository.class);
        SemesterRegistrationAccessRepository accessRepo = mock(SemesterRegistrationAccessRepository.class);
        CourseRegistrationRepository regRepo = mock(CourseRegistrationRepository.class);
        FeeLedgerRepository ledgerRepo = mock(FeeLedgerRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        SubjectRepository subjectRepo = mock(SubjectRepository.class);
        TimeSlotRepository timeSlotRepo = mock(TimeSlotRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        AuditService auditService = mock(AuditService.class);
        EventBusService eventBusService = mock(EventBusService.class);

        List<SemesterCourseOffering> storedOfferings = new ArrayList<>();
        Map<String, SemesterRegistrationAccess> accessMap = new LinkedHashMap<>();
        List<CourseRegistration> registrations = new ArrayList<>();
        List<TimeSlot> timeSlots = new ArrayList<>();
        AtomicLong seq = new AtomicLong(1);

        User studentUser = User.builder().id(10L).username("26000010001").name("Ananya Rao").department("Computer Science").role(Role.STUDENT).active(true).build();
        User facultyUser = User.builder().id(20L).username("FAC010001").name("Dr. Rao").department("Computer Science").role(Role.FACULTY).active(true).build();
        Student student = Student.builder()
                .id(100L).institutionalId("26000010001").name("Ananya Rao").branch("Computer Science")
                .admissionYear(2026).feeDue(25000.0).user(studentUser).build();

        when(studentRepo.findById(100L)).thenReturn(Optional.of(student));
        when(studentRepo.findByUser(studentUser)).thenReturn(Optional.of(student));
        when(studentRepo.findByInstitutionalId("26000010001")).thenReturn(Optional.of(student));
        when(studentRepo.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));
        when(subjectRepo.findAll()).thenReturn(List.of());

        when(offeringRepo.count()).thenAnswer(inv -> (long) storedOfferings.size());
        when(offeringRepo.saveAll(anyList())).thenAnswer(inv -> {
            List<SemesterCourseOffering> items = inv.getArgument(0);
            for (SemesterCourseOffering item : items) {
                if (item.getId() == null) item.setId(seq.getAndIncrement());
                storedOfferings.add(item);
            }
            return items;
        });
        when(offeringRepo.findBySemesterIgnoreCaseAndActiveTrueOrderByCourseCodeAsc(anyString())).thenAnswer(inv -> {
            String sem = inv.getArgument(0);
            return storedOfferings.stream().filter(o -> o.getSemester().equalsIgnoreCase(sem)).toList();
        });

        when(accessRepo.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(anyString(), anyString())).thenAnswer(inv -> {
            String key = (inv.getArgument(0) + ":" + inv.getArgument(1)).toUpperCase(Locale.ROOT);
            return Optional.ofNullable(accessMap.get(key));
        });
        when(accessRepo.findByStudentUsernameOrderByGrantedAtDesc(anyString())).thenAnswer(inv ->
                new ArrayList<>(accessMap.values()));
        when(accessRepo.save(any(SemesterRegistrationAccess.class))).thenAnswer(inv -> {
            SemesterRegistrationAccess row = inv.getArgument(0);
            if (row.getId() == null) row.setId(seq.getAndIncrement());
            accessMap.put((row.getStudentUsername() + ":" + row.getSemester()).toUpperCase(Locale.ROOT), row);
            return row;
        });

        when(regRepo.findByStudentUsernameOrderByCreatedAtDesc(anyString())).thenAnswer(inv -> new ArrayList<>(registrations));
        when(regRepo.findByStatusInOrderByCreatedAtDesc(anyList())).thenAnswer(inv -> new ArrayList<>(registrations));
        when(regRepo.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(anyString(), anyString()))
                .thenAnswer(inv -> {
                    String sem = inv.getArgument(1);
                    return registrations.stream().filter(r -> r.getSemester().equalsIgnoreCase(sem)).toList();
                });
        when(regRepo.existsByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseAndCourseCodeIgnoreCase(anyString(), anyString(), anyString()))
                .thenAnswer(inv -> {
                    String sem = inv.getArgument(1);
                    String code = inv.getArgument(2);
                    return registrations.stream().anyMatch(r -> r.getSemester().equalsIgnoreCase(sem) && r.getCourseCode().equalsIgnoreCase(code));
                });
        when(regRepo.save(any(CourseRegistration.class))).thenAnswer(inv -> {
            CourseRegistration r = inv.getArgument(0);
            if (r.getId() == null) r.setId(seq.getAndIncrement());
            registrations.removeIf(old -> Objects.equals(old.getId(), r.getId()));
            registrations.add(r);
            return r;
        });
        when(regRepo.findById(anyLong())).thenAnswer(inv -> {
            Long id = inv.getArgument(0);
            return registrations.stream().filter(r -> Objects.equals(r.getId(), id)).findFirst();
        });
        doAnswer(inv -> {
            CourseRegistration r = inv.getArgument(0);
            registrations.remove(r);
            return null;
        }).when(regRepo).delete(any(CourseRegistration.class));

        when(timeSlotRepo.findByStudentId(100L)).thenAnswer(inv -> new ArrayList<>(timeSlots));
        when(timeSlotRepo.save(any(TimeSlot.class))).thenAnswer(inv -> {
            TimeSlot ts = inv.getArgument(0);
            if (ts.getId() == null) ts.setId(seq.getAndIncrement());
            timeSlots.add(ts);
            return ts;
        });
        doAnswer(inv -> {
            timeSlots.remove(inv.getArgument(0));
            return null;
        }).when(timeSlotRepo).delete(any(TimeSlot.class));

        FeeLedger dueLedger = FeeLedger.builder().id(1L).studentId("26000010001").feeHead("TUITION").amount(25000.0).paidAmount(0.0).status("DUE").build();
        when(ledgerRepo.findByStudentIdOrderByCreatedAtDesc("26000010001")).thenAnswer(inv -> List.of(dueLedger));

        SemesterCourseRegistrationService service = new SemesterCourseRegistrationService(
                offeringRepo, accessRepo, regRepo, ledgerRepo, studentRepo,
                subjectRepo, timeSlotRepo, userRepo, auditService, eventBusService
        );

        // 1. Before faculty verification, student portal hides all courses & timetable
        var lockedBeforePay = service.getStudentWorkspace(studentUser, "2026-27 ODD", "Regular Course Registration");
        assertFalse(lockedBeforePay.contentVisible());
        assertTrue(lockedBeforePay.offerings().isEmpty());
        assertTrue(lockedBeforePay.timetableSlots().isEmpty());

        // 2. Faculty cannot open registration while dues > 0
        ResponseStatusException unpaidGrantEx = assertThrows(ResponseStatusException.class,
                () -> service.grantSemesterAccess("100", "2026-27 ODD", "Trying early", facultyUser));
        assertEquals(HttpStatus.CONFLICT, unpaidGrantEx.getStatusCode());

        // 3. Clear fee dues -> still hidden until Faculty verifies & opens
        dueLedger.setPaidAmount(25000.0);
        dueLedger.setStatus("PAID");
        student.setFeeDue(0.0);
        var clearedNotVerified = service.getStudentWorkspace(studentUser, "2026-27 ODD", "Regular Course Registration");
        assertTrue(clearedNotVerified.feesCleared());
        assertFalse(clearedNotVerified.contentVisible());

        // 4. Faculty verifies fee & opens 2026-27 ODD -> content & unfilled timetable become visible
        service.grantSemesterAccess("100", "2026-27 ODD", "Verified all receipts", facultyUser);
        var oddWs = service.getStudentWorkspace(studentUser, "2026-27 ODD", "Regular Course Registration");
        assertTrue(oddWs.contentVisible());
        assertTrue(oddWs.canModify());
        assertFalse(oddWs.offerings().isEmpty());

        // 5. Draft registration adds course as DRAFT (does not finalize ERP TimeSlot or Timetable until Save)
        var draft = service.registerCourse(studentUser,
                new SemesterCourseRegistrationService.RegisterCourseRequest(
                        "2026-27 ODD", "Regular Course Registration", "24CS3101", null, 4, null, null, null, "S11"
                ));
        assertEquals("DRAFT", draft.getStatus());
        assertEquals("S11", draft.getSectionCode());
        assertTrue(timeSlots.isEmpty());
        var ttBeforeSave = service.getTimetableWorkspace(studentUser, "2026-2027", "Odd Sem", null);
        assertFalse(ttBeforeSave.registrationSaved());
        assertTrue(ttBeforeSave.savedCourses().isEmpty());

        // 6. Save & Update in ERP -> marks SAVED, syncs TimeSlot, exposes in Year/Sem Timetable, LOCKS registration portal again
        var savedWs = service.saveSemesterRegistration(studentUser, "2026-27 ODD");
        assertTrue(savedWs.registrationSaved());
        assertFalse(savedWs.accessGranted());
        assertFalse(savedWs.contentVisible());
        assertFalse(savedWs.canModify());
        assertEquals("SAVED", registrations.get(0).getStatus());
        assertEquals(1, timeSlots.size());

        var ttOddAfterSave = service.getTimetableWorkspace(studentUser, "2026-2027", "Odd Sem", null);
        assertTrue(ttOddAfterSave.registrationSaved());
        assertEquals("2026-27 ODD", ttOddAfterSave.resolvedSemester());
        assertEquals(1, ttOddAfterSave.savedCourses().size());
        assertEquals("24CS3101", ttOddAfterSave.savedCourses().get(0).getCourseCode());

        var ttEvenAfterSave = service.getTimetableWorkspace(studentUser, "2026-2027", "Even Sem", null);
        assertFalse(ttEvenAfterSave.registrationSaved());
        assertTrue(ttEvenAfterSave.savedCourses().isEmpty());

        ResponseStatusException lockedAfterSaveEx = assertThrows(ResponseStatusException.class,
                () -> service.registerCourse(studentUser,
                        new SemesterCourseRegistrationService.RegisterCourseRequest(
                                "2026-27 ODD", "Regular Course Registration", "24CS3102", null, 4, null, null, null, "S11"
                        )));
        assertEquals(HttpStatus.FORBIDDEN, lockedAfterSaveEx.getStatusCode());

        // 7. Faculty deregisters saved courses -> removes ERP TimeSlot, clears saved state, clears Timetable, keeps locked until Faculty opens again
        var afterDeregister = service.deregisterCourses("100", "2026-27 ODD", null, "Student requested elective change", facultyUser);
        assertTrue(registrations.isEmpty());
        assertTrue(timeSlots.isEmpty());
        assertTrue(afterDeregister.semesters().stream().anyMatch(s -> s.semester().equals("2026-27 ODD") && !s.accessGranted() && !s.registrationSaved()));
        var ttAfterDeregister = service.getTimetableWorkspace(studentUser, "2026-2027", "Odd Sem", null);
        assertFalse(ttAfterDeregister.registrationSaved());
        assertTrue(ttAfterDeregister.savedCourses().isEmpty());

        // Student sees hidden state again until Faculty explicitly opens registration again
        var betweenReopen = service.getStudentWorkspace(studentUser, "2026-27 ODD", "Regular Course Registration");
        assertFalse(betweenReopen.contentVisible());

        // 8. Faculty re-opens registration -> student can register & save again
        service.grantSemesterAccess("100", "2026-27 ODD", "Re-opened after deregistration", facultyUser);
        var reopenedWs = service.getStudentWorkspace(studentUser, "2026-27 ODD", "Regular Course Registration");
        assertTrue(reopenedWs.contentVisible());
        assertTrue(reopenedWs.canModify());
    }
}
