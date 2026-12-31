package com.nexus.backend.academic;

import com.nexus.backend.model.*;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/api/academic/terms")
@CrossOrigin(origins="*")
public class AcademicTermController {
    private final AcademicTermService service;
    private final UserRepository users;
    public AcademicTermController(AcademicTermService service, UserRepository users) {
        this.service=service; this.users=users;
    }
    @GetMapping @PreAuthorize("isAuthenticated()")
    @RequirePermission(module=ErpModule.CURRICULUM,action=PermissionAction.VIEW)
    public List<AcademicTerm> list() { return service.list(); }
    @PostMapping @PreAuthorize("hasRole('ADMIN')")
    @RequirePermission(module=ErpModule.CURRICULUM,action=PermissionAction.CREATE)
    public AcademicTerm create(@RequestBody AcademicTermService.Create req,@AuthenticationPrincipal UserDetails details) {
        return service.create(req,actor(details));
    }
    @PostMapping("/{code}/advance") @PreAuthorize("hasRole('ADMIN')")
    @RequirePermission(module=ErpModule.CURRICULUM,action=PermissionAction.EDIT)
    public AcademicTerm advance(@PathVariable String code,@RequestBody Transition req,@AuthenticationPrincipal UserDetails details) {
        return service.advance(code,req.state(),actor(details));
    }
    private User actor(UserDetails details) {
        return users.findByUsername(details.getUsername()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
    public record Transition(AcademicTerm.State state) {}
}
