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
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/academic/quizzes")
public class CourseQuizController {
 private final CourseQuizRepository quizzes;
 private final CourseQuizAttemptRepository attempts;
 private final CourseExamSessionRepository sessions;
 private final CourseSectionRepository sections;
 private final CourseRegistrationRepository registrations;
 private final UserRepository users;
 private final PermissionMatrixService permissions;
 private final AcademicTermService terms;
 private final ObjectMapper mapper;
 private final AuditService audit;
 private static final Set<String> EVENTS=Set.of("TAB_HIDDEN","WINDOW_BLUR","FULLSCREEN_EXIT","MEDIA_INTERRUPTED","SHORTCUT_BLOCKED","CONTEXT_MENU","EARLY_EXIT","PAGE_EXIT","RECONNECTED");
 public CourseQuizController(CourseQuizRepository q,CourseQuizAttemptRepository a,CourseExamSessionRepository ss,CourseSectionRepository s,
  CourseRegistrationRepository r,UserRepository u,PermissionMatrixService p,AcademicTermService t,ObjectMapper m,AuditService audit){
  quizzes=q;attempts=a;sessions=ss;sections=s;registrations=r;users=u;permissions=p;terms=t;mapper=m;this.audit=audit;
 }
 public record Question(String prompt,List<String> options,int correctIndex){}
 public record QuestionView(String prompt,List<String> options,Integer correctIndex){}
 public record ExamProgress(Instant startedAt,Instant deadline,int flaggedEvents,String status){}
 public record QuizView(Long id,String semester,String courseCode,String sectionCode,String title,LocalDateTime closesAt,boolean published,List<QuestionView> questions,AttemptView attempt,boolean protectedExam,Instant opensAt,Instant scheduledClosesAt,Integer durationMinutes,int questionCount,Instant serverNow,ExamProgress progress){}
 public record AttemptView(int score,int maxScore,LocalDateTime submittedAt){}
 public record Create(String semester,String courseCode,String sectionCode,String title,LocalDateTime closesAt,List<Question> questions,Instant opensAt,Instant scheduledClosesAt,Integer durationMinutes){}
 public record Submit(List<Integer> answers){}
 public record Start(boolean consent,boolean fullscreenReady,boolean cameraReady,boolean microphoneReady){}
 public record Draft(List<Integer> answers){}
 public record Event(String type){}
 public record ExamEvent(String type,Instant receivedAt){}
 public record ExamState(Long quizId,Instant deadline,Instant serverNow,List<QuestionView> questions,List<Integer> answers,int flaggedEvents,AttemptView attempt){}
 private User actor(UserDetails d){return users.findByUsername(d.getUsername()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));}
 private void require(User u,PermissionAction a){if(!permissions.hasPermission(u,ErpModule.LMS,a))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"LMS permission required.");}
 private boolean staffOwns(User u,CourseQuiz q){return u.getRole()==Role.ADMIN||u.getRole()==Role.FACULTY&&sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(q.getSemester(),q.getCourseCode(),q.getSectionCode()).filter(s->s.isActive()&&u.getUsername().equalsIgnoreCase(s.getFacultyUsername())).isPresent();}
 private boolean enrolled(User u,CourseQuiz q){return registrations.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(u.getUsername(),q.getSemester()).stream().anyMatch(r->SemesterCourseRegistrationService.isSavedStatus(r.getStatus())&&q.getCourseCode().equalsIgnoreCase(r.getCourseCode())&&q.getSectionCode().equalsIgnoreCase(r.getSectionCode()));}
 private List<Question> questions(CourseQuiz q){try{return mapper.readValue(q.getQuestionsJson(),new TypeReference<List<Question>>(){});}catch(Exception x){throw new IllegalStateException("Invalid stored quiz",x);}}
 private List<QuestionView> questionViews(CourseQuiz q,boolean staff){return questions(q).stream().map(x->new QuestionView(x.prompt(),x.options(),staff?x.correctIndex():null)).toList();}
 private List<Integer> savedAnswers(CourseExamSession s){try{return mapper.readValue(s.getDraftJson(),new TypeReference<List<Integer>>(){});}catch(Exception ex){throw new IllegalStateException("Invalid stored exam draft",ex);}}
 private List<ExamEvent> events(CourseExamSession s){try{return mapper.readValue(s.getEventsJson(),new TypeReference<List<ExamEvent>>(){});}catch(Exception ex){throw new IllegalStateException("Invalid exam events",ex);}}
 private String json(Object value){try{return mapper.writeValueAsString(value);}catch(Exception e){throw new IllegalStateException("Unable to store assessment data",e);}}
 private AttemptView attemptView(CourseQuizAttempt a){return new AttemptView(a.getScore(),a.getMaxScore(),a.getSubmittedAt());}
 private CourseQuiz locked(Long id){return quizzes.lockQuiz(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));}
 private void eligible(User u,CourseQuiz q){require(u,PermissionAction.VIEW);if(!u.isActive()||u.isSuspended()||!q.isPublished()||!enrolled(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Quiz not available to this enrollment.");}
 private boolean closed(CourseQuiz q){return q.isProtectedExam()?!Instant.now().isBefore(q.getScheduledClosesAt()):!LocalDateTime.now().isBefore(q.getClosesAt());}
 private CourseQuizAttempt saveAttempt(CourseQuiz q,String username,List<Integer> a){
  var qs=questions(q);int score=0;for(int i=0;i<qs.size();i++)if(a.get(i)==qs.get(i).correctIndex())score++;
  return attempts.saveAndFlush(CourseQuizAttempt.builder().quizId(q.getId()).studentUsername(username).answersJson(json(a)).score(score).maxScore(qs.size()).submittedAt(LocalDateTime.now()).build());
 }
 private void validateAnswers(CourseQuiz q,List<Integer> a,boolean allowBlank){
  var qs=questions(q);if(a==null||a.size()!=qs.size())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid answer count.");
  for(int i=0;i<qs.size();i++){Integer answer=a.get(i);if(answer==null||answer<(allowBlank?-1:0)||answer>=qs.get(i).options().size())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid answer.");}
 }
 private CourseQuizAttempt finish(CourseQuiz q,CourseExamSession s,boolean expired){
  var existing=attempts.findByQuizIdAndStudentUsernameIgnoreCase(q.getId(),s.getStudentUsername());
  if(existing.isPresent())return existing.get();
  if(expired)record(s,"TIME_EXPIRED",false);
  var result=saveAttempt(q,s.getStudentUsername(),savedAnswers(s));s.setStatus(expired?"EXPIRED_SUBMITTED":"SUBMITTED");s.setLastSeen(Instant.now());sessions.save(s);return result;
 }
 private void record(CourseExamSession s,String type,boolean flagged){
  var log=new ArrayList<>(events(s));Instant now=Instant.now();
  if(!log.isEmpty()&&type.equals(log.get(log.size()-1).type())&&Duration.between(log.get(log.size()-1).receivedAt(),now).toMillis()<1000)return;
  if(flagged)s.incrementViolationCount();if(log.size()>=50)log.remove(0);log.add(new ExamEvent(type,now));s.setEventsJson(json(log));
 }
 private Optional<CourseExamSession> session(CourseQuiz q,String user){return sessions.findByQuizIdAndStudentUsernameIgnoreCase(q.getId(),user);}
 private CourseExamSession requiredSession(CourseQuiz q,String user){return session(q,user).orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT,"Start the protected exam first."));}
 private ExamState state(CourseQuiz q,CourseExamSession s,AttemptView attempt){return new ExamState(q.getId(),s.getDeadline(),Instant.now(),attempt==null?questionViews(q,false):List.of(),savedAnswers(s),s.getViolationCount(),attempt);}
 private QuizView view(CourseQuiz q,User u){
  boolean staff=staffOwns(u,q);var own=attempts.findByQuizIdAndStudentUsernameIgnoreCase(q.getId(),u.getUsername()).map(this::attemptView).orElse(null);
  var s=q.isProtectedExam()&&!staff?session(q,u.getUsername()).orElse(null):null;
  if(s!=null&&own==null&&!Instant.now().isBefore(s.getDeadline()))own=attemptView(finish(q,s,true));
  var progress=s==null?null:new ExamProgress(s.getStartedAt(),s.getDeadline(),s.getViolationCount(),s.getStatus());
  return new QuizView(q.getId(),q.getSemester(),q.getCourseCode(),q.getSectionCode(),q.getTitle(),q.getClosesAt(),q.isPublished(),q.isProtectedExam()&&!staff?List.of():questionViews(q,staff),own,q.isProtectedExam(),q.getOpensAt(),q.getScheduledClosesAt(),q.getDurationMinutes(),questions(q).size(),Instant.now(),progress);
 }
 @GetMapping @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')") @Transactional
 public List<QuizView> list(@AuthenticationPrincipal UserDetails d){User u=actor(d);require(u,PermissionAction.VIEW);return quizzes.findAll().stream().filter(q->staffOwns(u,q)||u.getRole()==Role.STUDENT&&q.isPublished()&&enrolled(u,q)).map(q->{if(q.isProtectedExam()&&u.getRole()==Role.STUDENT)return view(locked(q.getId()),u);return view(q,u);}).toList();}
 @PostMapping @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional
 public QuizView create(@RequestBody Create r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);require(u,PermissionAction.CREATE);
  if(r==null||r.semester()==null||r.courseCode()==null||r.sectionCode()==null||r.title()==null||r.title().isBlank()||r.title().length()>180||r.questions()==null||r.questions().isEmpty()||r.questions().size()>50)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Term, allocated section, title and 1–50 questions required.");
  boolean protectedExam=r.opensAt()!=null||r.scheduledClosesAt()!=null||r.durationMinutes()!=null;
  if(protectedExam){
   if(r.opensAt()==null||r.scheduledClosesAt()==null||r.durationMinutes()==null||r.durationMinutes()<1||r.durationMinutes()>480||!r.scheduledClosesAt().isAfter(Instant.now())||!r.scheduledClosesAt().isAfter(r.opensAt())||Duration.between(r.opensAt(),r.scheduledClosesAt()).toMinutes()<r.durationMinutes())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Set a valid exam opening, future closing time and duration within the scheduled window.");
  }else if(r.closesAt()==null||!r.closesAt().isAfter(LocalDateTime.now()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Future deadline required.");
  CourseQuiz q=new CourseQuiz();
  q.setSemester(r.semester().trim().toUpperCase(Locale.ROOT));q.setCourseCode(r.courseCode().trim().toUpperCase(Locale.ROOT));q.setSectionCode(r.sectionCode().trim().toUpperCase(Locale.ROOT));q.setTitle(r.title().trim());q.setCreatedBy(u.getUsername());
  q.setClosesAt(protectedExam?LocalDateTime.ofInstant(r.scheduledClosesAt(),ZoneId.systemDefault()):r.closesAt());
  if(protectedExam){q.setOpensAt(r.opensAt());q.setScheduledClosesAt(r.scheduledClosesAt());q.setDurationMinutes(r.durationMinutes());}
  terms.require(q.getSemester());
  if(sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(q.getSemester(),q.getCourseCode(),q.getSectionCode()).filter(CourseSection::isActive).isEmpty()||!staffOwns(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"You must own the allocated section.");
  for(Question x:r.questions())if(x==null||x.prompt()==null||x.prompt().isBlank()||x.prompt().length()>1000||x.options()==null||x.options().size()<2||x.options().size()>6||x.options().stream().anyMatch(o->o==null||o.isBlank()||o.length()>500)||x.correctIndex()<0||x.correctIndex()>=x.options().size())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Check each question, options and correct answer.");
  q.setQuestionsJson(json(r.questions()));
  return view(quizzes.save(q),u);
 }
 @PostMapping("/{id}/publish") @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional
 public QuizView publish(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){User u=actor(d);require(u,PermissionAction.EDIT);CourseQuiz q=locked(id);if(!staffOwns(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN);if(closed(q))throw new ResponseStatusException(HttpStatus.CONFLICT,"Quiz has expired.");q.setPublished(true);audit.record(u.getUsername(),u.getRole().name(),ErpModule.LMS,"CourseQuiz",id.toString(),"PUBLISH_QUIZ","INFO","Published course quiz","DRAFT","PUBLISHED");return view(quizzes.save(q),u);}
 @PostMapping("/{id}/start") @PreAuthorize("hasRole('STUDENT')") @Transactional
 public ExamState start(@PathVariable Long id,@RequestBody Start r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);CourseQuiz q=locked(id);eligible(u,q);if(!q.isProtectedExam())throw new ResponseStatusException(HttpStatus.CONFLICT,"This assessment is a standard quiz.");
  if(r==null||!r.consent()||!r.fullscreenReady()||!r.cameraReady()||!r.microphoneReady())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Consent, fullscreen, camera and microphone checks are required.");
  // Normalize to milliseconds so persisted JDBC precision never changes the resumed deadline.
  Instant now=Instant.now().truncatedTo(ChronoUnit.MILLIS);
  if(now.isBefore(q.getOpensAt()))throw new ResponseStatusException(HttpStatus.CONFLICT,"The scheduled exam has not opened.");
  var existing=attempts.findByQuizIdAndStudentUsernameIgnoreCase(id,u.getUsername());
  if(existing.isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"Already submitted.");
  CourseExamSession s=session(q,u.getUsername()).orElse(null);
  if(s==null){if(!now.isBefore(q.getScheduledClosesAt()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Exam closed.");Instant deadline=now.plus(q.getDurationMinutes(),ChronoUnit.MINUTES);if(deadline.isAfter(q.getScheduledClosesAt()))deadline=q.getScheduledClosesAt();s=new CourseExamSession(id,u.getUsername(),now,deadline,json(Collections.nCopies(questions(q).size(),-1)));record(s,"PREFLIGHT_CONSENT_REPORTED",false);sessions.save(s);}
  else{if(!now.isBefore(s.getDeadline()))return state(q,s,attemptView(finish(q,s,true)));record(s,"RECONNECTED",true);s.setLastSeen(now);sessions.save(s);}
  return state(q,s,null);
 }
 @PutMapping("/{id}/draft") @PreAuthorize("hasRole('STUDENT')") @Transactional
 public ExamState draft(@PathVariable Long id,@RequestBody Draft r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);CourseQuiz q=locked(id);eligible(u,q);CourseExamSession s=requiredSession(q,u.getUsername());var done=attempts.findByQuizIdAndStudentUsernameIgnoreCase(id,u.getUsername());if(done.isPresent())return state(q,s,attemptView(done.get()));
  if(!Instant.now().isBefore(s.getDeadline()))return state(q,s,attemptView(finish(q,s,true)));
  validateAnswers(q,r==null?null:r.answers(),true);s.setDraftJson(json(r.answers()));s.setLastSeen(Instant.now());sessions.save(s);return new ExamState(id,s.getDeadline(),Instant.now(),List.of(),savedAnswers(s),s.getViolationCount(),null);
 }
 @PostMapping("/{id}/events") @PreAuthorize("hasRole('STUDENT')") @Transactional
 public Map<String,Object> event(@PathVariable Long id,@RequestBody Event r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);CourseQuiz q=locked(id);eligible(u,q);CourseExamSession s=requiredSession(q,u.getUsername());if(r==null||r.type()==null||!EVENTS.contains(r.type()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unknown event.");
  if("IN_PROGRESS".equals(s.getStatus())&&Instant.now().isBefore(s.getDeadline())){record(s,r.type(),true);s.setLastSeen(Instant.now());sessions.save(s);}return Map.of("flaggedEvents",s.getViolationCount());
 }
 @PostMapping("/{id}/submit") @PreAuthorize("hasRole('STUDENT')") @Transactional
 public AttemptView submit(@PathVariable Long id,@RequestBody Submit r,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);CourseQuiz q=locked(id);eligible(u,q);
  var existing=attempts.findByQuizIdAndStudentUsernameIgnoreCase(id,u.getUsername());
  if(q.isProtectedExam()){
    CourseExamSession s=requiredSession(q,u.getUsername());
    if(existing.isPresent())return attemptView(existing.get());
    if(!Instant.now().isBefore(s.getDeadline()))return attemptView(finish(q,s,true));
    validateAnswers(q,r==null?null:r.answers(),true);s.setDraftJson(json(r.answers()));return attemptView(finish(q,s,false));
  }
  if(closed(q))throw new ResponseStatusException(HttpStatus.CONFLICT,"Quiz closed.");
  if(existing.isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"Already submitted.");validateAnswers(q,r==null?null:r.answers(),false);
  return attemptView(saveAttempt(q,u.getUsername(),r.answers()));
 }
 @GetMapping("/{id}/attempts") @PreAuthorize("hasAnyRole('ADMIN','FACULTY')") @Transactional
 public List<Map<String,Object>> results(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){
  User u=actor(d);require(u,PermissionAction.VIEW);var q=locked(id);if(!staffOwns(u,q))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  Map<String,CourseExamSession> sessionMap=new HashMap<>();if(q.isProtectedExam())for(var s:sessions.findByQuizId(id)){if("IN_PROGRESS".equals(s.getStatus())&&!Instant.now().isBefore(s.getDeadline()))finish(q,s,true);sessionMap.put(s.getStudentUsername(),s);}
  List<Map<String,Object>> rows=new ArrayList<>();
  for(var a:attempts.findByQuizIdOrderBySubmittedAtDesc(id)){Map<String,Object> row=new LinkedHashMap<>();row.put("studentUsername",a.getStudentUsername());row.put("score",a.getScore());row.put("maxScore",a.getMaxScore());row.put("submittedAt",a.getSubmittedAt());var s=sessionMap.remove(a.getStudentUsername());if(s!=null)addExamReview(row,s);rows.add(row);}
  for(var s:sessionMap.values()){Map<String,Object> row=new LinkedHashMap<>();row.put("studentUsername",s.getStudentUsername());addExamReview(row,s);rows.add(row);}return rows;
 }
 private void addExamReview(Map<String,Object> row,CourseExamSession s){row.put("status",s.getStatus());row.put("startedAt",s.getStartedAt());row.put("deadline",s.getDeadline());row.put("lastSeen",s.getLastSeen());row.put("flaggedEvents",s.getViolationCount());row.put("events",events(s));}
}
