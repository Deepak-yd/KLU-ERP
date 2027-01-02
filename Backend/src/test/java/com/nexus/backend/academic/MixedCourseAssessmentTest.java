package com.nexus.backend.academic;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.*;
import com.nexus.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class MixedCourseAssessmentTest {
 final CourseQuizRepository quizzes=mock(CourseQuizRepository.class);
 final CourseQuizAttemptRepository attempts=mock(CourseQuizAttemptRepository.class);
 final CourseExamSessionRepository sessions=mock(CourseExamSessionRepository.class);
 final CourseSectionRepository sections=mock(CourseSectionRepository.class);
 final CourseRegistrationRepository regs=mock(CourseRegistrationRepository.class);
 final UserRepository users=mock(UserRepository.class);
 final PermissionMatrixService perms=mock(PermissionMatrixService.class);
 final ObjectMapper mapper=new ObjectMapper().findAndRegisterModules();
 final CourseQuizController controller=new CourseQuizController(quizzes,attempts,sessions,sections,regs,users,perms,mock(AcademicTermService.class),mapper,mock(AuditService.class));
 final UserDetails student=org.springframework.security.core.userdetails.User.withUsername("student-test").password("unused").roles("STUDENT").build();
 final UserDetails faculty=org.springframework.security.core.userdetails.User.withUsername("faculty-test").password("unused").roles("FACULTY").build();
 final UserDetails outsider=org.springframework.security.core.userdetails.User.withUsername("other-test").password("unused").roles("FACULTY").build();
 final AtomicReference<CourseExamSession> session=new AtomicReference<>();
 final AtomicReference<CourseQuizAttempt> attempt=new AtomicReference<>();
 CourseQuiz setup() throws Exception {
  when(users.findByUsername("student-test")).thenReturn(Optional.of(User.builder().username("student-test").role(Role.STUDENT).build()));
  when(users.findByUsername("faculty-test")).thenReturn(Optional.of(User.builder().username("faculty-test").role(Role.FACULTY).build()));
  when(users.findByUsername("other-test")).thenReturn(Optional.of(User.builder().username("other-test").role(Role.FACULTY).build()));
  when(perms.hasPermission(any(User.class),eq(ErpModule.LMS),any(PermissionAction.class))).thenReturn(true);
  when(sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase("TERM","CS101","A")).thenReturn(Optional.of(CourseSection.builder().facultyUsername("faculty-test").active(true).build()));
  when(regs.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc("student-test","TERM")).thenReturn(List.of(CourseRegistration.builder().status("CONFIRMED").courseCode("CS101").sectionCode("A").build()));
  CourseQuiz q=new CourseQuiz();var field=CourseQuiz.class.getDeclaredField("id");field.setAccessible(true);field.set(q,7L);
  q.setSemester("TERM");q.setCourseCode("CS101");q.setSectionCode("A");q.setPublished(true);q.setTitle("Mixed test");
  q.setOpensAt(Instant.now().minusSeconds(10));q.setScheduledClosesAt(Instant.now().plusSeconds(300));q.setDurationMinutes(3);q.setClosesAt(LocalDateTime.now().plusMinutes(5));
  // First question is the legacy serialized format, without any new fields.
  q.setQuestionsJson("[{\"prompt\":\"2+2?\",\"options\":[\"3\",\"4\"],\"correctIndex\":1},{\"prompt\":\"Explain\",\"type\":\"WRITTEN\",\"points\":3},{\"prompt\":\"Code solution\",\"type\":\"CODING\",\"points\":5,\"language\":\"Java\"}]");
  when(quizzes.lockQuiz(7L)).thenReturn(Optional.of(q));when(quizzes.findAll()).thenReturn(List.of(q));
  when(sessions.findByQuizIdAndStudentUsernameIgnoreCase(7L,"student-test")).thenAnswer(i->Optional.ofNullable(session.get()));
  when(sessions.save(any(CourseExamSession.class))).thenAnswer(i->{session.set(i.getArgument(0));return session.get();});
  when(attempts.findByQuizIdAndStudentUsernameIgnoreCase(7L,"student-test")).thenAnswer(i->Optional.ofNullable(attempt.get()));
  when(attempts.saveAndFlush(any(CourseQuizAttempt.class))).thenAnswer(i->{attempt.set(i.getArgument(0));attempt.get().setId(42L);return attempt.get();});
  when(attempts.findByQuizIdOrderBySubmittedAtDesc(7L)).thenAnswer(i->attempt.get()==null?List.of():List.of(attempt.get()));
  return q;
 }
 @Test void mixedAnswersAutosaveAndInstructorGrade() throws Exception {
  setup();
  assertTrue(controller.list(student).get(0).questions().isEmpty());
  assertThrows(ResponseStatusException.class,()->controller.start(7L,new CourseQuizController.Start(false,true,true,true),student));
  var start=controller.start(7L,new CourseQuizController.Start(true,true,true,true),student);
  assertEquals(List.of(-1,"",""),start.answers());assertNull(start.questions().get(0).correctIndex());
  assertEquals("MCQ",start.questions().get(0).type());assertEquals("CODING",start.questions().get(2).type());
  var response=List.<Object>of(1,"A written explanation","public class Main {}");
  controller.draft(7L,new CourseQuizController.Draft(response),student);
  var resume=controller.start(7L,new CourseQuizController.Start(true,true,true,true),student);
  assertEquals(response,resume.answers());assertEquals(start.deadline(),resume.deadline());
  var result=controller.submit(7L,new CourseQuizController.Submit(response),student);
  assertTrue(result.pendingReview());assertEquals(1,result.score());assertEquals(9,result.maxScore());
  assertThrows(ResponseStatusException.class,()->controller.results(7L,outsider));
  assertThrows(ResponseStatusException.class,()->controller.grade(7L,"student-test",new CourseQuizController.Grade(Map.of(1,2,2,4)),outsider));
  assertThrows(ResponseStatusException.class,()->controller.grade(7L,"student-test",new CourseQuizController.Grade(Map.of(1,2,2,6)),faculty));
  var grade=controller.grade(7L,"student-test",new CourseQuizController.Grade(Map.of(1,2,2,4)),faculty);
  assertEquals(7,grade.score());assertFalse(grade.pendingReview());
  assertEquals(grade,controller.list(student).get(0).attempt());
  assertThrows(ResponseStatusException.class,()->controller.grade(7L,"student-test",new CourseQuizController.Grade(Map.of(1,2,2,4)),faculty));
 }
 @Test void expiredMixedExamUsesSavedDraftRejectsInvalidAnswers() throws Exception {
  setup();controller.start(7L,new CourseQuizController.Start(true,true,true,true),student);
  assertThrows(ResponseStatusException.class,()->controller.draft(7L,new CourseQuizController.Draft(List.of("1","","")),student));
  assertThrows(ResponseStatusException.class,()->controller.draft(7L,new CourseQuizController.Draft(List.of(1,123,"")),student));
  controller.draft(7L,new CourseQuizController.Draft(List.of(1,"saved","")),student);
  var deadline=CourseExamSession.class.getDeclaredField("deadline");deadline.setAccessible(true);deadline.set(session.get(),Instant.now().minusSeconds(1));
  var result=controller.submit(7L,new CourseQuizController.Submit(List.of(0,"changed","later")),student);
  assertTrue(result.pendingReview());assertEquals(1,result.score());assertEquals("[1,\"saved\",\"\"]",attempt.get().getAnswersJson());
 }
}
