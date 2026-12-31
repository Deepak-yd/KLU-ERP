package com.nexus.backend.admissions;

import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.service.StudentOnboardingService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/admissions")
@CrossOrigin(origins = "*")
public class AdmissionController {

    private final AdmissionRegistrationService registrationService;
    public AdmissionController(AdmissionRegistrationService registrationService){
        this.registrationService=registrationService;
    }

    @GetMapping("/metadata")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.VIEW)
    public AdmissionRegistrationService.AdmissionMetadataResponse getMetadata() {
        return registrationService.getMetadata();
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.VIEW)
    public List<AdmissionRegistrationService.AdmissionApplicationView> listApplications() {
        return registrationService.listApplications();
    }

    @PostMapping({"/register/initiate","/apply"})
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.CREATE)
    public AdmissionApplication submit(
            @RequestBody AdmissionRegistrationService.RegisterStudentRequest request,
            @AuthenticationPrincipal UserDetails userDetails){
        return registrationService.submitApplication(request,userDetails.getUsername());
    }

    @PostMapping(value = "/{id}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.CREATE)
    public AdmissionRegistrationService.AdmissionApplicationView uploadDocuments(
            @PathVariable Long id,
            @RequestParam(value = "marksheet", required = false) MultipartFile marksheet,
            @RequestParam(value = "aadhaar", required = false) MultipartFile aadhaar,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String actor = userDetails == null ? "ADMISSION" : userDetails.getUsername();
        return registrationService.uploadDocuments(id, marksheet, aadhaar, actor);
    }

    @GetMapping("/{id}/documents/{docType}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.VIEW)
    public ResponseEntity<Resource> getDocument(@PathVariable Long id, @PathVariable String docType) {
        AdmissionRegistrationService.LoadedDocument loaded = registrationService.loadDocument(id, docType);
        String safeName = loaded.originalName().replace("\"", "");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(loaded.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safeName + "\"")
                .body(loaded.resource());
    }

    @PostMapping("/{id}/application-fee")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.CREATE)
    public AdmissionRegistrationService.InitiateRegistrationResponse applicationFee(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return registrationService.beginApplicationFeePayment(id, userDetails.getUsername());
    }

    @PostMapping("/{id}/payment")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.CREATE)
    public AdmissionRegistrationService.InitiateRegistrationResponse payment(@PathVariable Long id,@AuthenticationPrincipal UserDetails userDetails){
        return registrationService.beginPayment(id,userDetails.getUsername());
    }

    @PostMapping({"/{id}/finalize","/{id}/enrol"})
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.APPROVE)
    public AdmissionRegistrationService.FinalizeRegistrationResponse finalizeRegistration(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String actor = userDetails == null ? "ADMISSION" : userDetails.getUsername();
        return registrationService.finalizeRegistration(id, actor);
    }

    @PostMapping("/{id}/regenerate-code")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.EDIT)
    public StudentOnboardingService.IssuedOnboardingCode regenerateCode(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String actor = userDetails == null ? "ADMISSION" : userDetails.getUsername();
        return registrationService.regenerateOnboardingCode(id, actor);
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module=ErpModule.ADMISSION,action=PermissionAction.EDIT)
    public AdmissionApplication verifyDocuments(@PathVariable Long id,@RequestBody AdmissionRegistrationService.ReviewRequest review,
            @AuthenticationPrincipal UserDetails userDetails){
        return registrationService.verifyApplication(id,userDetails.getUsername(),review);
    }

    @PostMapping("/{id}/approve-merit")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module=ErpModule.ADMISSION,action=PermissionAction.APPROVE)
    public AdmissionApplication approveMerit(@PathVariable Long id,@RequestParam int rank,@AuthenticationPrincipal UserDetails userDetails){
        return registrationService.approveMerit(id,rank,userDetails.getUsername());
    }
}
