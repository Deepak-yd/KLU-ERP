package com.nexus.backend.academic;

import com.nexus.backend.events.*;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.*;
import com.nexus.backend.repository.*;
import com.nexus.backend.service.ErpNotificationService;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.time.Instant;
import java.time.ZoneId;
import java.net.URI;
import java.util.*;

@RestController @RequestMapping("/api/academic/assignments") @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
public class ManagedAssignmentController {
 private final AssignmentRepository assignments;private final LmsSubmissionRepository submissions;private final CourseSectionRepository sections;private final CourseRegistrationRepository registrations;private final UserRepository users;private final AcademicTermService terms;private final PermissionMatrixService perms;private final AuditService audit;private final EventBusService events;private final ErpNotificationService notifications;
 public ManagedAssignmentController(AssignmentRepository a,LmsSubmissionRepository s,CourseSectionRepository cs,CourseRegistrationRepository r,UserRepository u,AcademicTermService t,PermissionMatrixService p,AuditService l,EventBusService e,ErpNotificationService n){assignments=a;submissions=s;sections=cs;registrations=r;users=u;terms=t;perms=p;audit=l;events=e;notifications=n;}
 public record Create(String semester,String courseCode,String sectionCode,String title,String description,LocalDateTime deadline,Double maxMarks,Instant deadlineAt){}
 public record Submit(String submissionUrl,String submissionText){}
 public record Grade(Double score,String feedback){}
 public record SubmissionView(Long id,String studentUsername,String submissionUrl,String submissionText,String status,Double score,String feedback,LocalDateTime submittedAt,LocalDateTime gradedAt){}
 public record View(Long id,String title,String description,String semester,String courseCode,String sectionCode,LocalDateTime deadline,Double maxMarks,String status,SubmissionView own,List<SubmissionView> submissions,Instant deadlineAt,boolean canSubmit){}
 public record ResultRow(Long assignmentId,String title,String semester,String courseCode,String sectionCode,Double score,Double maxMarks,String feedback,LocalDateTime gradedAt){}
 private User actor(UserDetails d){return users.findByUsername(d.getUsername()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));}
 private void require(User u,PermissionAction p){if(!perms.hasPermission(u,ErpModule.LMS,p)||u.isSuspended()&&p!=PermissionAction.VIEW)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"LMS action not authorized.");}
 private boolean managed(Assignment a){return a.getCourseCode()!=null&&a.getSectionCode()!=null&&a.getMaxMarks()!=null;}
 private boolean staff(User u,Assignment a){return u.getRole()==Role.ADMIN||u.getRole()==Role.FACULTY&&sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(a.getSemester(),a.getCourseCode(),a.getSectionCode()).filter(s->s.isActive()&&u.getUsername().equalsIgnoreCase(s.getFacultyUsername())).isPresent();}
 private boolean enrolled(User u,Assignment a){return registrations.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(u.getUsername(),a.getSemester()).stream().anyMatch(r->SemesterCourseRegistrationService.isSavedStatus(r.getStatus())&&a.getCourseCode().equalsIgnoreCase(r.getCourseCode())&&a.getSectionCode().equalsIgnoreCase(r.getSectionCode()));}
 private boolean visible(User u,Assignment a){return managed(a)&&(staff(u,a)||u.getRole()==Role.STUDENT&&"ACTIVE".equals(a.getStatus())&&enrolled(u,a));}
 private SubmissionView sv(LmsSubmission s){return new SubmissionView(s.getId(),s.getStudentUsername(),s.getSubmissionUrl(),s.getSubmissionText(),s.getStatus(),s.getScore(),s.getFeedback(),s.getSubmittedAt(),s.getGradedAt());}
 private View view(Assignment a,User u){
  boolean staffView=staff(u,a);
  var own=u.getRole()==Role.STUDENT?submissions.findFirstByAssignmentIdAndStudentUsernameIgnoreCaseOrderBySubmittedAtDesc(a.getId(),u.getUsername()).map(this::sv).orElse(null):null;
  var subs=staffView?submissions.findByAssignmentIdOrderBySubmittedAtDesc(a.getId()).stream().map(this::sv).toList():List.<SubmissionView>of();
  var deadlineAt=a.getDeadline()==null?null:a.getDeadline().atZone(ZoneId.systemDefault()).toInstant();
  boolean canSubmit=u.getRole()==Role.STUDENT&&!u.isSuspended()&&"ACTIVE".equals(a.getStatus())&&deadlineAt!=null&&deadlineAt.isAfter(Instant.now())&&(own==null||!"GRADED".equals(own.status()));
  return new View(a.getId(),a.getTitle(),a.getDescription(),a.getSemester(),a.getCourseCode(),a.getSectionCode(),a.getDeadline(),a.getMaxMarks(),a.getStatus(),own,subs,deadlineAt,canSubmit);
 }
 @GetMapping @Transactional(readOnly=true) public List<View> list(@AuthenticationPrincipal UserDetails d){var u=actor(d);require(u,PermissionAction.VIEW);return assignments.findAll().stream().filter(a->visible(u,a)).map(a->view(a,u)).toList();}
 @GetMapping("/{id}") @Transactional(readOnly=true) public View get(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){var u=actor(d);require(u,PermissionAction.VIEW);var a=assignments.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!visible(u,a))throw new ResponseStatusException(HttpStatus.FORBIDDEN);return view(a,u);}
 @PostMapping @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional public View create(@RequestBody Create r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);require(u,PermissionAction.CREATE);LocalDateTime deadline=r==null?null:r.deadlineAt()!=null?LocalDateTime.ofInstant(r.deadlineAt(),ZoneId.systemDefault()):r.deadline();if(r==null||r.semester()==null||r.courseCode()==null||r.sectionCode()==null||r.title()==null||r.title().isBlank()||r.title().length()>255||r.description()==null||r.description().isBlank()||r.description().length()>20000||deadline==null||!deadline.isAfter(LocalDateTime.now())||r.maxMarks()==null||!Double.isFinite(r.maxMarks())||r.maxMarks()<=0||r.maxMarks()>1000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Valid instructions, section, deadline and positive maximum marks required.");
  var a=Assignment.builder().title(r.title().trim()).description(r.description().trim()).semester(r.semester().toUpperCase(Locale.ROOT)).courseCode(r.courseCode().toUpperCase(Locale.ROOT)).sectionCode(r.sectionCode().toUpperCase(Locale.ROOT)).maxMarks(r.maxMarks()).createdBy(u.getUsername()).deadline(deadline).status("DRAFT").priority("Medium").build();
  var term=terms.require(a.getSemester());if(deadline.isAfter(term.getEndsAt()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Assignment deadline must be within term.");
  if(sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(a.getSemester(),a.getCourseCode(),a.getSectionCode()).filter(CourseSection::isActive).isEmpty()||!staff(u,a))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Assignment section outside allocated teaching scope.");
  return view(assignments.save(a),u);
 }
 @PostMapping("/{id}/publish") @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional public View publish(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);require(u,PermissionAction.EDIT);var a=assignments.lockById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!managed(a)||!staff(u,a))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  if(!"DRAFT".equals(a.getStatus())||!a.getDeadline().isAfter(LocalDateTime.now()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Only future draft assignments may be published.");
  a.setStatus("ACTIVE");assignments.save(a);for(var r:registrations.findByStatusInOrderByCreatedAtDesc(List.of("SAVED","CONFIRMED")))if(a.getSemester().equalsIgnoreCase(r.getSemester())&&a.getCourseCode().equalsIgnoreCase(r.getCourseCode())&&a.getSectionCode().equalsIgnoreCase(r.getSectionCode()))notifications.pushByUsername(r.getStudentUsername(),"INFO","New assignment: "+a.getTitle(),"LMS",id.toString());
  audit.record(u.getUsername(),u.getRole().name(),ErpModule.LMS,"Assignment",id.toString(),"PUBLISH_ASSIGNMENT","INFO","Published course assignment","DRAFT","ACTIVE");return view(a,u);
 }
 @PostMapping("/{id}/submit") @PreAuthorize("hasRole('STUDENT')") @Transactional public View submit(@PathVariable Long id,@RequestBody Submit r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);require(u,PermissionAction.VIEW);if(u.isSuspended())throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  var a=assignments.lockById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!visible(u,a))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Assignment unavailable.");if(a.getDeadline()==null||!a.getDeadline().isAfter(LocalDateTime.now()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Assignment unavailable or deadline passed.");
  String url=r==null||r.submissionUrl()==null?"":r.submissionUrl().trim(),txt=r==null||r.submissionText()==null?"":r.submissionText().trim();
  if(url.isBlank()&&txt.isBlank()||url.length()>1000||txt.length()>20000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Provide a solution or valid submission link.");
  if(!url.isBlank()){try{URI uri=URI.create(url);if(!"https".equalsIgnoreCase(uri.getScheme())||uri.getHost()==null)throw new IllegalArgumentException();}catch(Exception ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Submission link must use HTTPS.");}}
  var old=submissions.findFirstByAssignmentIdAndStudentUsernameIgnoreCaseOrderBySubmittedAtDesc(id,u.getUsername()).orElse(null);
  if(old!=null&&"GRADED".equals(old.getStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Graded submission locked.");
  var sub=old==null?LmsSubmission.builder().assignmentId(id).studentUsername(u.getUsername()).build():old;sub.setSubmissionUrl(url);sub.setSubmissionText(txt);sub.setStatus("SUBMITTED");sub.setSubmittedAt(LocalDateTime.now());submissions.save(sub);return view(a,u);
 }
 @PostMapping("/{id}/submissions/{sid}/grade") @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional public View grade(@PathVariable Long id,@PathVariable Long sid,@RequestBody Grade r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);require(u,PermissionAction.EDIT);var a=assignments.lockById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!managed(a)||!staff(u,a))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  var sub=submissions.findById(sid).filter(s->id.equals(s.getAssignmentId())).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
  if(r==null||r.score()==null||!Double.isFinite(r.score())||r.score()<0||r.score()>a.getMaxMarks()||r.feedback()==null||r.feedback().isBlank()||r.feedback().length()>1000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Score must be within maximum marks; feedback required.");
  if(!"SUBMITTED".equals(sub.getStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Only submitted work can be graded.");
  sub.setScore(r.score());sub.setFeedback(r.feedback().trim());sub.setGradedBy(u.getUsername());sub.setGradedAt(LocalDateTime.now());sub.setStatus("GRADED");submissions.save(sub);
  events.publish(DomainEventType.LMS_ASSESSMENT_GRADED,ErpModule.LMS,"EXAMINATION,STUDENT_RESULTS","SUB-"+sid,"{}");
  notifications.pushByUsername(sub.getStudentUsername(),"SUCCESS","Assignment graded: "+a.getTitle(),"LMS",id.toString());
  audit.record(u.getUsername(),u.getRole().name(),ErpModule.LMS,"LmsSubmission",sid.toString(),"GRADE_ASSIGNMENT","INFO","Stored assignment assessment result","SUBMITTED","GRADED");return view(a,u);
 }
 @GetMapping("/my-results") @PreAuthorize("hasRole('STUDENT')") @Transactional(readOnly=true) public List<ResultRow> results(@AuthenticationPrincipal UserDetails d){var u=actor(d);require(u,PermissionAction.VIEW);return submissions.findByStudentUsernameOrderBySubmittedAtDesc(u.getUsername()).stream().filter(s->"GRADED".equals(s.getStatus())).flatMap(s->assignments.findById(s.getAssignmentId()).filter(this::managed).stream().map(a->new ResultRow(a.getId(),a.getTitle(),a.getSemester(),a.getCourseCode(),a.getSectionCode(),s.getScore(),a.getMaxMarks(),s.getFeedback(),s.getGradedAt()))).toList();}
}
