package com.nexus.backend.academic;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.repository.UserRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/academic/quizzes")
public class CourseQuizController {
 private final CourseQuizRepository quizzes;
 private final CourseQuizAttemptRepository attempts;
 private final CourseSectionRepository sections;
 private final CourseRegistrationRepository registrations;
 private final UserRepository users;
 private final PermissionMatrixService permissions;
 private final AcademicTermService terms;
 private final ObjectMapper mapper;
 private final AuditService audit;
 public CourseQuizController(CourseQuizRepository q,CourseQuizAttemptRepository a,CourseSectionRepository s,
  CourseRegistrationRepository r,UserRepository u,PermissionMatrixService p,AcademicTermService t,ObjectMapper m,AuditService audit){
  quizzes=q;attempts=a;sections=s;registrations=r;users=u;permissions=p;terms=t;mapper=m;this.audit=audit;
 }
 public record Question(String prompt,List<String> options,int correctIndex){}
 public record QuestionView(String prompt,List<String> options,Integer correctIndex){}
 public record QuizView(Long id,String semester,String courseCode,String sectionCode,String title,LocalDateTime closesAt,boolean published,List<QuestionView> questions,AttemptView attempt){}
 public record AttemptView(int score,int maxScore,LocalDateTime submittedAt){}
 public record Create(String semester,String courseCode,String sectionCode,String title,LocalDateTime closesAt,List<Question> questions){}
 public record Submit(List<Integer> answers){}
 private User actor(UserDetails d){return users.findByUsername(d.getUsername()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));}
 private void require(User u,PermissionAction a){if(!permissions.hasPermission(u,ErpModule.LMS,a))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"LMS permission required.");}
 private boolean staffOwns(User u,CourseQuiz q){return u.getRole()==Role.ADMIN||u.getRole()==Role.FACULTY&&sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(q.getSemester(),q.getCourseCode(),q.getSectionCode()).filter(s->s.isActive()&&u.getUsername().equalsIgnoreCase(s.getFacultyUsername())).isPresent();}
 private boolean enrolled(User u,CourseQuiz q){return registrations.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(u.getUsername(),q.getSemester()).stream().anyMatch(r->SemesterCourseRegistrationService.isSavedStatus(r.getStatus())&&q.getCourseCode().equalsIgnoreCase(r.getCourseCode())&&q.getSectionCode().equalsIgnoreCase(r.getSectionCode()));}
 private List<Question> questions(CourseQuiz q){try{return mapper.readValue(q.getQuestionsJson(),new TypeReference<List<Question>>(){});}catch(Exception x){throw new IllegalStateException("Invalid stored quiz",x);}}
 private QuizView view(CourseQuiz q,User u){boolean staff=staffOwns(u,q);var own=attempts.findByQuizIdAndStudentUsernameIgnoreCase(q.getId(),u.getUsername()).map(a->new AttemptView(a.getScore(),a.getMaxScore(),a.getSubmittedAt())).orElse(null);return new QuizView(q.getId(),q.getSemester(),q.getCourseCode(),q.getSectionCode(),q.getTitle(),q.getClosesAt(),q.isPublished(),questions(q).stream().map(x->new QuestionView(x.prompt(),x.options(),staff?x.correctIndex():null)).toList(),own);}
 @GetMapping @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
 @Transactional(readOnly=true)
 public List<QuizView> list(@AuthenticationPrincipal UserDetails d){User u=actor(d);require(u,PermissionAction.VIEW);return quizzes.findAll().stream().filter(q->staffOwns(u,q)||u.getRole()==Role.STUDENT&&q.isPublished()&&enrolled(u,q)).map(q->view(q,u)).toList();}
 @PostMapping @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional
 public QuizView create(@RequestBody Create r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);require(u,PermissionAction.CREATE);
  if(r==null||r.semester()==null||r.courseCode()==null||r.sectionCode()==null||r.title()==null||r.title().isBlank()||r.title().length()>180||r.closesAt()==null||r.closesAt().isBefore(LocalDateTime.now())||r.questions()==null||r.questions().isEmpty()||r.questions().size()>50)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Term, allocated section, title, future deadline and 1–50 questions required.");
  CourseQuiz q=CourseQuiz.builder().semester(r.semester().toUpperCase(Locale.ROOT)).courseCode(r.courseCode().toUpperCase(Locale.ROOT)).sectionCode(r.sectionCode().toUpperCase(Locale.ROOT)).title(r.title().trim()).closesAt(r.closesAt()).createdBy(u.getUsername()).build();
  terms.require(q.getSemester());
  if(sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(q.getSemester(),q.getCourseCode(),q.getSectionCode()).filter(CourseSection::isActive).isEmpty()||!staffOwns(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"You must own the allocated section.");
  for(Question x:r.questions())if(x==null||x.prompt()==null||x.prompt().isBlank()||x.prompt().length()>1000||x.options()==null||x.options().size()<2||x.options().size()>6||x.options().stream().anyMatch(o->o==null||o.isBlank()||o.length()>500)||x.correctIndex()<0||x.correctIndex()>=x.options().size())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Check each question, options and correct answer.");
  try{q.setQuestionsJson(mapper.writeValueAsString(r.questions()));}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid questions");}
  return view(quizzes.save(q),u);
 }
 @PostMapping("/{id}/publish") @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional
 public QuizView publish(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){User u=actor(d);require(u,PermissionAction.EDIT);CourseQuiz q=quizzes.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!staffOwns(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN);if(q.getClosesAt().isBefore(LocalDateTime.now()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Quiz has expired.");q.setPublished(true);audit.record(u.getUsername(),u.getRole().name(),ErpModule.LMS,"CourseQuiz",id.toString(),"PUBLISH_QUIZ","INFO","Published course quiz","DRAFT","PUBLISHED");return view(quizzes.save(q),u);}
 @PostMapping("/{id}/submit") @PreAuthorize("hasRole('STUDENT')") @Transactional
 public AttemptView submit(@PathVariable Long id,@RequestBody Submit r,@AuthenticationPrincipal UserDetails d){User u=actor(d);require(u,PermissionAction.VIEW);if(u.isSuspended())throw new ResponseStatusException(HttpStatus.FORBIDDEN);CourseQuiz q=quizzes.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!q.isPublished()||!enrolled(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Quiz not available to this enrollment.");if(!LocalDateTime.now().isBefore(q.getClosesAt()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Quiz closed.");if(attempts.findByQuizIdAndStudentUsernameIgnoreCase(id,u.getUsername()).isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"Already submitted.");var qs=questions(q);if(r==null||r.answers()==null||r.answers().size()!=qs.size())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Answer every question.");int score=0;for(int i=0;i<qs.size();i++){Integer answer=r.answers().get(i);if(answer==null||answer<0||answer>=qs.get(i).options().size())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid answer.");if(answer==qs.get(i).correctIndex())score++;}try{var a=attempts.saveAndFlush(CourseQuizAttempt.builder().quizId(id).studentUsername(u.getUsername()).answersJson(mapper.writeValueAsString(r.answers())).score(score).maxScore(qs.size()).submittedAt(LocalDateTime.now()).build());return new AttemptView(a.getScore(),a.getMaxScore(),a.getSubmittedAt());}catch(org.springframework.dao.DataIntegrityViolationException ex){throw new ResponseStatusException(HttpStatus.CONFLICT,"Already submitted.");}catch(Exception ex){throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"Unable to save attempt.");}}
 @GetMapping("/{id}/attempts") @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional(readOnly=true)
 public List<Map<String,Object>> results(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){User u=actor(d);require(u,PermissionAction.VIEW);var q=quizzes.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));if(!staffOwns(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN);return attempts.findByQuizIdOrderBySubmittedAtDesc(id).stream().map(a->Map.<String,Object>of("studentUsername",a.getStudentUsername(),"score",a.getScore(),"maxScore",a.getMaxScore(),"submittedAt",a.getSubmittedAt())).toList();}
}
