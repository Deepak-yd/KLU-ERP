package com.nexus.backend.institution;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.UserRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@RestController @RequestMapping("/api/academic/institution") @PreAuthorize("isAuthenticated()")
public class InstitutionController {
 private final InstitutionService service;private final UserRepository users;
 public InstitutionController(InstitutionService s,UserRepository u){service=s;users=u;}
 private User actor(UserDetails d){return users.findByUsername(d.getUsername()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));}
 @GetMapping public InstitutionService.Workspace workspace(@AuthenticationPrincipal UserDetails d){return service.workspace(actor(d));}
 @PostMapping("/nodes") public InstitutionNode create(@RequestBody InstitutionService.NodeRequest r,@AuthenticationPrincipal UserDetails d){return service.create(r,actor(d));}
 @PostMapping("/assignments") public InstitutionAssignment assign(@RequestBody InstitutionService.AssignmentRequest r,@AuthenticationPrincipal UserDetails d){return service.assign(r,actor(d));}
 @DeleteMapping("/assignments/{id}") public void revoke(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){service.revoke(id,actor(d));}
}
