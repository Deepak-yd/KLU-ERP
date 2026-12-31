package com.nexus.backend.institution;

import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.*;
import static com.nexus.backend.institution.InstitutionNode.Type.*;
import static com.nexus.backend.institution.InstitutionAssignment.Responsibility.*;

@Service
public class InstitutionService {
 private final InstitutionNodeRepository nodes;
 private final InstitutionAssignmentRepository assignments;
 private final UserRepository users;
 private final AuditService audit;
 public InstitutionService(InstitutionNodeRepository n,InstitutionAssignmentRepository a,UserRepository u,AuditService l){nodes=n;assignments=a;users=u;audit=l;}
 private static final Map<InstitutionNode.Type,Set<InstitutionNode.Type>> PARENTS=Map.ofEntries(
  Map.entry(UNIVERSITY,Set.of()),Map.entry(CAMPUS,Set.of(UNIVERSITY)),Map.entry(SCHOOL,Set.of(CAMPUS)),Map.entry(DEPARTMENT,Set.of(SCHOOL)),
  Map.entry(PROGRAMME,Set.of(DEPARTMENT)),Map.entry(SPECIALIZATION,Set.of(PROGRAMME)),Map.entry(REGULATION,Set.of(PROGRAMME,SPECIALIZATION)),
  Map.entry(BATCH,Set.of(REGULATION)),Map.entry(SECTION,Set.of(BATCH)),Map.entry(BUILDING,Set.of(CAMPUS)),Map.entry(CLASSROOM,Set.of(BUILDING)),Map.entry(LABORATORY,Set.of(BUILDING)));
 // Only responsibilities with implemented operations can be assigned. Others are explicitly planned, not dummy accounts.
 public static final Set<InstitutionAssignment.Responsibility> IMPLEMENTED=Set.of(DEAN,HOD,PROGRAM_COORDINATOR,ACADEMIC_COORDINATOR,FINANCE_OFFICER,EXAM_CONTROLLER);
 public record NodeRequest(InstitutionNode.Type type,String code,String name,Long parentId,Integer capacity){}
 public record AssignmentRequest(String username,InstitutionAssignment.Responsibility responsibility,Long scopeId,LocalDate startsOn,LocalDate endsOn,String reason){}
 public record Identity(String username,String name,String department,String role){}
 public record Workspace(List<InstitutionNode> nodes,List<InstitutionAssignment> assignments,List<InstitutionAssignment> myAssignments,List<Identity> assignableUsers,Set<InstitutionAssignment.Responsibility> implementedResponsibilities){}
 private InstitutionNode requireNode(Long id){return nodes.findById(id).filter(InstitutionNode::isActive).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Active institution record not found."));}
 private boolean inScope(Long candidate,Long ancestor){Set<Long> seen=new HashSet<>();while(candidate!=null&&seen.add(candidate)){if(candidate.equals(ancestor))return true;candidate=nodes.findById(candidate).map(InstitutionNode::getParentId).orElse(null);}return false;}
 public List<InstitutionAssignment> effective(User u){if(u==null||!u.isActive()||u.isSuspended())return List.of();return assignments.findByUsernameIgnoreCaseAndActiveTrue(u.getUsername()).stream().filter(a->a.effective(LocalDate.now())&&nodes.findById(a.getScopeId()).filter(InstitutionNode::isActive).isPresent()).toList();}
 private boolean administrator(User u){return u!=null&&u.isActive()&&!u.isSuspended()&&u.getRole()==Role.ADMIN;}
 private boolean scoped(User u,Long node,Set<InstitutionAssignment.Responsibility> accepted){return administrator(u)||effective(u).stream().anyMatch(a->accepted.contains(a.getResponsibility())&&inScope(node,a.getScopeId()));}
 private boolean departmentScope(User u,String department,Set<InstitutionAssignment.Responsibility> accepted){if(administrator(u))return true;if(department==null)return false;return nodes.findByTypeAndActiveTrue(DEPARTMENT).stream().filter(n->n.getName().equalsIgnoreCase(department)||n.getCode().equalsIgnoreCase(department)).anyMatch(n->scoped(u,n.getId(),accepted));}
 public boolean managesAcademicDepartment(User u,String department){return departmentScope(u,department,Set.of(DEAN,HOD,ACADEMIC_COORDINATOR));}
 public boolean managesFinanceDepartment(User u,String department){return departmentScope(u,department,Set.of(FINANCE_OFFICER));}
 public boolean managesExamDepartment(User u,String department){return departmentScope(u,department,Set.of(EXAM_CONTROLLER));}
 @Transactional(readOnly=true)
 public Workspace workspace(User u){var mine=effective(u);boolean admin=administrator(u); if(!admin&&mine.isEmpty())throw new ResponseStatusException(HttpStatus.FORBIDDEN,"No institutional responsibility assigned.");
  var visible=nodes.findAll().stream().filter(n->admin||mine.stream().anyMatch(a->inScope(n.getId(),a.getScopeId())||inScope(a.getScopeId(),n.getId()))).toList();
  var visibleAssignments=assignments.findAll().stream().filter(a->admin||a.getUsername().equalsIgnoreCase(u.getUsername())||mine.stream().filter(x->x.getResponsibility()==DEAN||x.getResponsibility()==HOD).anyMatch(x->inScope(a.getScopeId(),x.getScopeId()))).toList();
  var faculty=users.findAll().stream().filter(x->x.isActive()&&!x.isSuspended()&&x.getRole()!=Role.STUDENT)
    .filter(x->admin||departmentScope(u,x.getDepartment(),Set.of(DEAN,HOD,ACADEMIC_COORDINATOR))).map(x->new Identity(x.getUsername(),x.getName(),x.getDepartment(),x.getRole().name())).toList();
  return new Workspace(visible,visibleAssignments,mine,faculty,IMPLEMENTED);
 }
 @Transactional
 public InstitutionNode create(NodeRequest r,User u){
  if(r==null||r.type()==null||r.code()==null||r.code().isBlank()||r.name()==null||r.name().isBlank()||r.code().length()>32||r.name().length()>180||r.capacity()!=null&&(r.capacity()<1||r.capacity()>10000))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Valid type, code, name and optional capacity are required.");
  if(r.type()==UNIVERSITY&&r.parentId()!=null || r.type()!=UNIVERSITY&&r.parentId()==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid parent level.");
  if(r.parentId()!=null){var parent=requireNode(r.parentId());if(!PARENTS.get(r.type()).contains(parent.getType()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Parent type does not match hierarchy.");}
  if(!administrator(u)&&(r.parentId()==null||!scoped(u,r.parentId(),Set.of(DEAN,HOD,PROGRAM_COORDINATOR,ACADEMIC_COORDINATOR))))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Cannot create outside your delegated hierarchy.");
  String code=r.code().trim().toUpperCase(Locale.ROOT);
  if(nodes.existsByTypeAndCodeIgnoreCase(r.type(),code))throw new ResponseStatusException(HttpStatus.CONFLICT,"Code already exists for this record type.");
  var n=nodes.save(InstitutionNode.builder().type(r.type()).code(code).name(r.name().trim()).parentId(r.parentId()).capacity(r.capacity()).build());
  audit.record(u.getUsername(),u.getRole().name(),ErpModule.USER_CONFIG,"InstitutionNode",n.getId().toString(),"CREATE_MASTER","INFO","Created institution record",null,n.getType().name());return n;
 }
 @Transactional
 public InstitutionAssignment assign(AssignmentRequest r,User actor){
  if(r==null||r.username()==null||r.responsibility()==null||r.scopeId()==null||r.reason()==null||r.reason().isBlank()||r.reason().length()>300||!IMPLEMENTED.contains(r.responsibility()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose an implemented responsibility, scoped record, staff account and reason.");
  var node=requireNode(r.scopeId());var target=users.findByUsername(r.username()).filter(u->u.isActive()&&!u.isSuspended()&&u.getRole()!=Role.STUDENT).orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select active staff."));
  if(target.getUsername().equalsIgnoreCase(actor.getUsername()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Self-escalation is not permitted.");
  boolean allowedType=switch(r.responsibility()){
   case DEAN->node.getType()==SCHOOL;case HOD->node.getType()==DEPARTMENT;case PROGRAM_COORDINATOR->node.getType()==PROGRAMME;case ACADEMIC_COORDINATOR,FINANCE_OFFICER,EXAM_CONTROLLER->node.getType()==DEPARTMENT||node.getType()==SCHOOL||node.getType()==CAMPUS;default->false;};
  if(!allowedType)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Scope type is incompatible with the responsibility.");
  boolean delegatable=r.responsibility()==HOD||r.responsibility()==PROGRAM_COORDINATOR||r.responsibility()==ACADEMIC_COORDINATOR;
  if(!administrator(actor)&&r.responsibility()==HOD&&!scoped(actor,node.getId(),Set.of(DEAN)))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only a scoped dean can delegate an HOD.");

  if(!administrator(actor)&&(!delegatable||!scoped(actor,node.getId(),Set.of(DEAN,HOD))))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Cannot delegate this role or scope.");
  if(Set.of(DEAN,HOD,PROGRAM_COORDINATOR,ACADEMIC_COORDINATOR).contains(r.responsibility())&&target.getRole()!=Role.FACULTY)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Academic responsibilities require faculty staff.");
  LocalDate start=r.startsOn()==null?LocalDate.now():r.startsOn();if(r.endsOn()!=null&&r.endsOn().isBefore(start))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Expiry must follow assignment start.");
  if(!administrator(actor)){
   boolean contained=effective(actor).stream().filter(a->Set.of(DEAN,HOD).contains(a.getResponsibility())&&inScope(node.getId(),a.getScopeId())).anyMatch(a->!start.isBefore(a.getStartsOn())&&(a.getEndsOn()==null||r.endsOn()!=null&&!r.endsOn().isAfter(a.getEndsOn())));
   if(!contained)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Delegation expiry exceeds your authority.");
  }
  if(assignments.findByUsernameIgnoreCaseAndActiveTrue(target.getUsername()).stream().anyMatch(a->a.getResponsibility()==r.responsibility()&&a.getScopeId().equals(node.getId())&&(a.getEndsOn()==null||!a.getEndsOn().isBefore(start))&&(r.endsOn()==null||!a.getStartsOn().isAfter(r.endsOn()))))throw new ResponseStatusException(HttpStatus.CONFLICT,"Overlapping responsibility assignment exists.");
  var a=assignments.save(InstitutionAssignment.builder().username(target.getUsername()).responsibility(r.responsibility()).scopeId(node.getId()).startsOn(start).endsOn(r.endsOn()).reason(r.reason().trim()).assignedBy(actor.getUsername()).build());
  audit.record(actor.getUsername(),actor.getRole().name(),ErpModule.USER_CONFIG,"InstitutionAssignment",a.getId().toString(),"DELEGATE_ROLE","INFO","Assigned "+a.getResponsibility()+" to "+a.getUsername(),null,"ACTIVE");return a;
 }
 @Transactional
 public void revoke(Long id,User actor){var a=assignments.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!administrator(actor)&&(!a.getAssignedBy().equalsIgnoreCase(actor.getUsername())||!scoped(actor,a.getScopeId(),Set.of(DEAN,HOD))))throw new ResponseStatusException(HttpStatus.FORBIDDEN);a.setActive(false);assignments.save(a);audit.record(actor.getUsername(),actor.getRole().name(),ErpModule.USER_CONFIG,"InstitutionAssignment",id.toString(),"REVOKE_ROLE","INFO","Revoked scoped responsibility","ACTIVE","REVOKED");}
}
