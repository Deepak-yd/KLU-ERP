package com.nexus.backend.registration;

import com.nexus.backend.admin.AdminService;
import com.nexus.backend.admissions.AdmissionRegistrationService;
import com.nexus.backend.dto.AdminUserRequest;
import com.nexus.backend.dto.AdminUserResponse;
import com.nexus.backend.ids.InstitutionalIdService;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins="*")
public class AccountRegistrationController {
    private static final Set<Role> STAFF_ROLES = EnumSet.of(Role.FACULTY,Role.WARDEN,Role.ADMISSION);
    private static final SecureRandom RANDOM = new SecureRandom();
    private final StaffAccountRequestRepository requests;
    private final UserRepository users;
    private final AdminService adminService;
    private final AdmissionRegistrationService admissions;
    private final InstitutionalIdService ids;
    private final PermissionMatrixService permissions;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;

    public AccountRegistrationController(StaffAccountRequestRepository requests, UserRepository users, AdminService adminService,
            AdmissionRegistrationService admissions, InstitutionalIdService ids, PermissionMatrixService permissions,
            PasswordEncoder passwordEncoder, AuditService audit) {
        this.requests=requests; this.users=users; this.adminService=adminService; this.admissions=admissions;
        this.ids=ids; this.permissions=permissions; this.passwordEncoder=passwordEncoder; this.audit=audit;
    }

    // Public routes create only an application, never an active account.
    @GetMapping("/auth/registration/options")
    public Options options() {
        return new Options(List.of("STUDENT","FACULTY","WARDEN","ADMISSION"),
            ids.getDepartmentCodes().keySet().stream().sorted().toList(),
            admissions.getMetadata().admissionTypes());
    }

    @PostMapping("/auth/registration/student")
    @ResponseStatus(HttpStatus.CREATED)
    public Receipt submitStudent(@RequestBody AdmissionRegistrationService.RegisterStudentRequest request) {
        // Strict field limits before passing through the existing admission validation and workflow.
        if(request==null) throw bad("Application details are required.");
        required(request.applicantName(),120,"Full name");
        required(request.email(),180,"Email");
        required(request.phone(),40,"Phone");
        required(request.department(),100,"Department");
        required(request.admissionType(),40,"Admission type");
        required(request.tenthMarks(),40,"10th marks");
        required(request.twelfthMarks(),40,"12th marks");
        var application=admissions.submitApplication(request,"PUBLIC_APPLICATION");
        return new Receipt("APP-"+application.getId(),"SUBMITTED");
    }

    @PostMapping("/auth/registration/staff")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public Receipt submitStaff(@RequestBody StaffApplication input) {
        if(input==null||input.role()==null||!STAFF_ROLES.contains(input.role())) throw bad("Select Faculty, Warden or Admission Desk.");
        String name=required(input.applicantName(),120,"Full name");
        String email=required(input.email(),180,"Email").toLowerCase(Locale.ROOT);
        if(!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) throw bad("Enter a valid email.");
        String phone=required(input.phone(),40,"Phone");
        if(phone.replaceAll("\\D","").length()<7||phone.replaceAll("\\D","").length()>15) throw bad("Enter a valid phone number.");
        String department=null;
        if(input.role()==Role.FACULTY){
            department=required(input.department(),100,"Department");
            if(!ids.isSupportedDepartment(department))throw bad("Select a supported department.");
        }
        String reference=required(input.appointmentReference(),500,"Appointment or eligibility reference");
        if(users.existsByEmailIgnoreCase(email)||requests.existsByOpenEmail(email))
            throw conflict("An account or active request already exists for that email. Contact the university office.");
        StaffAccountRequest row=new StaffAccountRequest();
        row.setReference(UUID.randomUUID().toString()); row.setRequestedRole(input.role());
        row.setApplicantName(name); row.setEmail(email); row.setOpenEmail(email); row.setPhone(phone);
        row.setDepartment(department); row.setAppointmentReference(reference); row.setStatus("SUBMITTED");
        row.setCreatedAt(LocalDateTime.now()); row.setUpdatedAt(row.getCreatedAt());
        requests.saveAndFlush(row);
        audit.record("PUBLIC_APPLICATION","APPLICANT",ErpModule.USER_CONFIG,"StaffAccountRequest",row.getReference(),"SUBMIT","INFO","Staff account requested",null,"SUBMITTED");
        return new Receipt(row.getReference(),row.getStatus());
    }

    @GetMapping("/account-requests")
    @PreAuthorize("hasAnyRole('ADMIN','ADMISSION')")
    @Transactional(readOnly=true)
    public List<RequestView> list(@AuthenticationPrincipal UserDetails principal) {
        reviewer(principal,PermissionAction.VIEW);
        return requests.findAllByOrderByCreatedAtDesc().stream().map(this::view).toList();
    }

    @PostMapping("/account-requests/{ref}/verify")
    @PreAuthorize("hasAnyRole('ADMIN','ADMISSION')")
    @Transactional
    public RequestView verify(@PathVariable String ref,@RequestBody Review input,@AuthenticationPrincipal UserDetails principal) {
        User officer=reviewer(principal,PermissionAction.EDIT);
        StaffAccountRequest row=locked(ref);
        if(!"SUBMITTED".equals(row.getStatus()))throw conflict("Only submitted requests can be reviewed.");
        if(input==null||!input.identityReviewed()||!input.appointmentReviewed()||!input.eligibilityReviewed())throw bad("Complete all three verification checks.");
        String note=required(input.note(),500,"Evidence note");
        if(note.length()<8)throw bad("Enter an evidence note of at least 8 characters.");
        row.setReviewedBy(officer.getUsername());row.setReviewNote(note);row.setStatus("VERIFIED"); row.setUpdatedAt(LocalDateTime.now());
        audit(officer,row,"VERIFY",note,"VERIFIED");
        return view(requests.save(row));
    }

    @PostMapping("/account-requests/{ref}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public IssuedActivation approve(@PathVariable String ref,@AuthenticationPrincipal UserDetails principal) {
        User officer=approver(principal);
        StaffAccountRequest row=locked(ref);
        if(!"VERIFIED".equals(row.getStatus()))throw conflict("Verify the application before approval.");
        if(officer.getUsername().equalsIgnoreCase(row.getReviewedBy()))throw forbidden("A different authorized officer must approve.");
        if(!STAFF_ROLES.contains(row.getRequestedRole()))throw forbidden("Requested role cannot be issued through public registration.");
        if(users.existsByEmailIgnoreCase(row.getEmail()))throw conflict("An account already exists for this email.");
        AdminUserRequest account=new AdminUserRequest();
        account.setRole(row.getRequestedRole());account.setName(row.getApplicantName());account.setEmail(row.getEmail());
        account.setPhone(row.getPhone());account.setDepartment(row.getDepartment());
        account.setPassword(randomCode()+"A!");account.setActive(false); // Inactive until the approved applicant chooses a password.
        AdminUserResponse issued=adminService.createUser(account);
        row.setAccountId(issued.id());row.setUsername(issued.username());row.setApprovedBy(officer.getUsername());
        row.setStatus("AWAITING_ACTIVATION");
        IssuedActivation activation=issue(row);
        audit(officer,row,"APPROVE","Account approved; activation required","AWAITING_ACTIVATION");
        return activation;
    }

    @PostMapping("/account-requests/{ref}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public RequestView reject(@PathVariable String ref,@RequestBody Rejection input,@AuthenticationPrincipal UserDetails principal) {
        User officer=approver(principal);StaffAccountRequest row=locked(ref);
        if(!Set.of("SUBMITTED","VERIFIED").contains(row.getStatus()))throw conflict("Only pending requests may be rejected.");
        String reason=required(input==null?null:input.reason(),500,"Rejection reason");
        row.setRejectionReason(reason);row.setStatus("REJECTED");row.setOpenEmail(null);row.setUpdatedAt(LocalDateTime.now());
        audit(officer,row,"REJECT",reason,"REJECTED");return view(requests.save(row));
    }

    @PostMapping("/account-requests/{ref}/reissue")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public IssuedActivation reissue(@PathVariable String ref,@AuthenticationPrincipal UserDetails principal) {
        User officer=approver(principal);StaffAccountRequest row=locked(ref);
        if(!"AWAITING_ACTIVATION".equals(row.getStatus()))throw conflict("Only approved inactive accounts can receive a new code.");
        User account=accountFor(row);if(account.isActive())throw conflict("Account is already active.");
        IssuedActivation invite=issue(row);audit(officer,row,"REISSUE","Reissued expired or lost activation code","AWAITING_ACTIVATION");
        return invite;
    }

    // The randomly generated secret is never stored or returned again in plain text.
    @PostMapping("/auth/registration/activate-staff")
    @Transactional
    public ActivationResult activate(@RequestBody Activate input) {
        if(input==null||input.reference()==null||input.code()==null||!input.code().matches("[A-Za-z0-9_-]{24}"))throw bad("Invalid reference or activation code.");
        if(input.password()==null||input.password().length()<12||input.password().getBytes(StandardCharsets.UTF_8).length>72)throw bad("Choose a password of at least 12 characters and at most 72 bytes.");
        StaffAccountRequest row=requests.lockByReference(input.reference().trim())
            .orElseThrow(()->bad("Invalid reference or activation code."));
        if(!"AWAITING_ACTIVATION".equals(row.getStatus())||row.getActivationHash()==null
            ||row.getActivationExpiresAt()==null||!row.getActivationExpiresAt().isAfter(LocalDateTime.now())
            ||!passwordEncoder.matches(input.code(),row.getActivationHash()))throw bad("Invalid, expired or already-used activation code.");
        User account=accountFor(row);
        if(account.isActive()||account.isSuspended())throw conflict("Account cannot be activated. Contact the university administrator.");
        account.setPassword(passwordEncoder.encode(input.password()));account.setActive(true);
        users.save(account);
        row.setActivationHash(null);row.setActivationExpiresAt(null);row.setStatus("ACTIVATED");row.setUpdatedAt(LocalDateTime.now());
        requests.save(row);
        audit.record(account.getUsername(),account.getRole().name(),ErpModule.USER_CONFIG,"StaffAccountRequest",row.getReference(),"ACTIVATE","INFO","Applicant activated approved account",null,"ACTIVATED");
        return new ActivationResult(account.getUsername(),"ACTIVATED");
    }

    private IssuedActivation issue(StaffAccountRequest row) {
        String code=randomCode();row.setActivationHash(passwordEncoder.encode(code));
        row.setActivationExpiresAt(LocalDateTime.now().plusHours(48));row.setUpdatedAt(LocalDateTime.now());requests.save(row);
        return new IssuedActivation(row.getReference(),row.getUsername(),code,row.getActivationExpiresAt());
    }
    private User accountFor(StaffAccountRequest row) {
        if(row.getAccountId()==null)throw conflict("Approved account is missing.");
        User account=users.findById(row.getAccountId()).orElseThrow(()->conflict("Approved account is missing."));
        if(account.getRole()!=row.getRequestedRole()||!account.getUsername().equals(row.getUsername())
            ||account.getEmail()==null||!row.getEmail().equalsIgnoreCase(account.getEmail()))throw conflict("Approved account was changed; contact administrator.");
        return account;
    }
    private User reviewer(UserDetails principal,PermissionAction action) {
        User actor=current(principal);
        ErpModule module=actor.getRole()==Role.ADMIN?ErpModule.USER_CONFIG:ErpModule.ADMISSION;
        if(!Set.of(Role.ADMIN,Role.ADMISSION).contains(actor.getRole())||!permissions.hasPermission(actor,module,action))
            throw forbidden("You are not authorized to review account applications.");
        return actor;
    }
    private User approver(UserDetails principal) {
        User actor=current(principal);
        if(actor.getRole()!=Role.ADMIN||!permissions.hasPermission(actor,ErpModule.USER_CONFIG,PermissionAction.CREATE)
            ||!permissions.hasPermission(actor,ErpModule.USER_CONFIG,PermissionAction.APPROVE))
            throw forbidden("Only an authorized administrator may approve staff accounts.");
        return actor;
    }
    private User current(UserDetails principal) {
        if(principal==null)throw forbidden("Sign in first.");
        User actor=users.findByUsername(principal.getUsername()).orElseThrow(()->forbidden("Account unavailable."));
        if(!actor.isActive()||actor.isSuspended())throw forbidden("Account cannot perform this action.");
        return actor;
    }
    private StaffAccountRequest locked(String ref){return requests.lockByReference(ref).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Application not found."));}
    private static String required(String value,int max,String label){
        if(value==null||value.isBlank()||value.trim().length()>max)throw bad(label+" is required and must be at most "+max+" characters.");
        return value.trim();
    }
    private static String randomCode(){byte[] bytes=new byte[18];RANDOM.nextBytes(bytes);return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);}
    private void audit(User officer,StaffAccountRequest row,String action,String detail,String status){
        audit.record(officer.getUsername(),officer.getRole().name(),ErpModule.USER_CONFIG,"StaffAccountRequest",row.getReference(),action,"INFO",detail,null,status);
    }
    private RequestView view(StaffAccountRequest r){return new RequestView(r.getReference(),r.getRequestedRole(),r.getApplicantName(),r.getEmail(),r.getPhone(),r.getDepartment(),r.getAppointmentReference(),r.getStatus(),r.getReviewedBy(),r.getReviewNote(),r.getApprovedBy(),r.getRejectionReason(),r.getUsername(),r.getCreatedAt(),r.getUpdatedAt(),r.getActivationExpiresAt());}
    private static ResponseStatusException bad(String message){return new ResponseStatusException(HttpStatus.BAD_REQUEST,message);}
    private static ResponseStatusException conflict(String message){return new ResponseStatusException(HttpStatus.CONFLICT,message);}
    private static ResponseStatusException forbidden(String message){return new ResponseStatusException(HttpStatus.FORBIDDEN,message);}

    public record Options(List<String> roles,List<String> departments,List<String> admissionTypes){}
    public record StaffApplication(Role role,String applicantName,String email,String phone,String department,String appointmentReference){}
    public record Review(boolean identityReviewed,boolean appointmentReviewed,boolean eligibilityReviewed,String note){}
    public record Rejection(String reason){}
    public record Activate(String reference,String code,String password){}
    public record Receipt(String reference,String status){}
    public record ActivationResult(String username,String status){}
    public record IssuedActivation(String reference,String username,String activationCode,LocalDateTime expiresAt){}
    public record RequestView(String reference,Role role,String applicantName,String email,String phone,String department,String appointmentReference,String status,String reviewedBy,String reviewNote,String approvedBy,String rejectionReason,String username,LocalDateTime createdAt,LocalDateTime updatedAt,LocalDateTime activationExpiresAt){}
}
