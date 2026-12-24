package com.nexus.backend.governance;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.repository.CourseRepository;
import com.nexus.backend.repository.FacultyRepository;
import com.nexus.backend.repository.StudentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/api/modules")
@CrossOrigin(origins = "*")
public class SpecializedModulesController {

    private final ResearchProjectRepository researchRepository;
    private final PlacementDriveRepository placementRepository;
    private final GrievanceTicketRepository grievanceRepository;
    private final ParentStudentLinkRepository parentLinkRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final EventBusService eventBusService;

    public SpecializedModulesController(
            ResearchProjectRepository researchRepository,
            PlacementDriveRepository placementRepository,
            GrievanceTicketRepository grievanceRepository,
            ParentStudentLinkRepository parentLinkRepository,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            CourseRepository courseRepository,
            EventBusService eventBusService
    ) {
        this.researchRepository = researchRepository;
        this.placementRepository = placementRepository;
        this.grievanceRepository = grievanceRepository;
        this.parentLinkRepository = parentLinkRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.eventBusService = eventBusService;
    }

    @GetMapping("/research")
    @PreAuthorize("isAuthenticated()")
    public List<ResearchProject> listResearch() {
        return researchRepository.findAll();
    }

    @PostMapping("/research")
    @PreAuthorize("hasAnyRole('FACULTY', 'ADMIN')")
    public ResearchProject proposeResearch(@RequestBody ResearchRequest req, @AuthenticationPrincipal UserDetails userDetails) {
        return researchRepository.save(ResearchProject.builder()
                .piUsername(userDetails.getUsername())
                .title(req.title())
                .fundingAgency(req.fundingAgency())
                .grantAmount(req.grantAmount())
                .status("PROPOSED")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @PostMapping("/research/{id}/sanction")
    @PreAuthorize("hasRole('ADMIN')")
    public ResearchProject sanctionResearch(@PathVariable Long id) {
        ResearchProject proj = researchRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Research project not found."));
        proj.setStatus("SANCTIONED");
        ResearchProject saved = researchRepository.save(proj);
        eventBusService.publish(DomainEventType.RESEARCH_GRANT_SANCTIONED, ErpModule.RESEARCH,
                "ADMIN", "RES-" + id, "{}");
        return saved;
    }

    @GetMapping("/placement/drives")
    @PreAuthorize("isAuthenticated()")
    public List<PlacementDrive> listDrives() {
        return placementRepository.findAll();
    }

    @PostMapping("/placement/drives")
    @PreAuthorize("hasRole('ADMIN')")
    public PlacementDrive createDrive(@RequestBody DriveRequest req) {
        return placementRepository.save(PlacementDrive.builder()
                .companyName(req.companyName())
                .jobRole(req.jobRole())
                .minCgpa(req.minCgpa() == null ? 6.0 : req.minCgpa())
                .ctcLpa(req.ctcLpa())
                .driveDate(req.driveDate() == null ? LocalDate.now().plusDays(14) : req.driveDate())
                .status("OPEN")
                .build());
    }

    @GetMapping("/grievances")
    @PreAuthorize("isAuthenticated()")
    public List<GrievanceTicket> listGrievances() {
        return grievanceRepository.findAll();
    }

    @PostMapping("/grievances")
    @PreAuthorize("isAuthenticated()")
    public GrievanceTicket fileGrievance(@RequestBody GrievanceRequest req, @AuthenticationPrincipal UserDetails userDetails) {
        return grievanceRepository.save(GrievanceTicket.builder()
                .filerUsername(req.anonymous() ? null : userDetails.getUsername())
                .anonymous(req.anonymous())
                .category(req.category())
                .description(req.description())
                .status("FILED")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @GetMapping("/parent/wards")
    @PreAuthorize("hasRole('ADMIN')")
    public List<WardSummary> getLinkedWards(@AuthenticationPrincipal UserDetails userDetails) {
        return parentLinkRepository.findByParentUsername(userDetails.getUsername()).stream()
                .map(link -> studentRepository.findByInstitutionalId(link.getStudentInstitutionalId()).orElse(null))
                .filter(Objects::nonNull)
                .map(s -> new WardSummary(s.getInstitutionalId(), s.getName(), s.getBranch(),
                        s.getAttendancePercentage(), s.getCgpa(), s.getFeeDue()))
                .toList();
    }

    @GetMapping("/iqac/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'WARDEN')")
    public IqacSummary getIqacSummary() {
        return new IqacSummary(studentRepository.count(), facultyRepository.count(),
                courseRepository.count(), researchRepository.count(), placementRepository.count());
    }

    public record ResearchRequest(String title, String fundingAgency, Double grantAmount) {}
    public record DriveRequest(String companyName, String jobRole, Double minCgpa, Double ctcLpa, LocalDate driveDate) {}
    public record GrievanceRequest(boolean anonymous, String category, String description) {}
    public record WardSummary(String studentId, String name, String branch, Integer attendancePct, Double cgpa, Double feeDue) {}
    public record IqacSummary(long totalStudents, long totalFaculty, long totalCourses, long researchProjects, long placementDrives) {}
}
