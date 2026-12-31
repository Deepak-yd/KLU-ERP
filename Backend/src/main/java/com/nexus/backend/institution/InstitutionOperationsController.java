package com.nexus.backend.institution;

import com.nexus.backend.academic.*;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.model.*;
import com.nexus.backend.repository.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController @RequestMapping("/api/academic/institution/operations") @PreAuthorize("isAuthenticated()")
public class InstitutionOperationsController {
 private final InstitutionService institution;private final UserRepository users;private final StudentRepository students;private final FeeLedgerRepository fees;private final MarkRepository marks;private final SemesterCourseOfferingRepository offerings;private final CourseSectionRepository sections;private final AcademicTermService terms;
 public InstitutionOperationsController(InstitutionService i,UserRepository u,StudentRepository s,FeeLedgerRepository f,MarkRepository m,SemesterCourseOfferingRepository o,CourseSectionRepository cs,AcademicTermService t){institution=i;users=u;students=s;fees=f;marks=m;offerings=o;sections=cs;terms=t;}
 public record StudentRow(String username,String name,String department){}
 public record FeeRow(Long id,String username,String feeHead,String semester,Double amount,Double paidAmount,String status){}
 public record MarkRow(Long id,String studentUsername,String courseCode,String semester,Integer marks,String status){}
 public record Operations(List<AcademicTerm> terms,List<InstitutionNodeView> departments,List<StudentRow> financeStudents,List<FeeRow> feeRows,List<MarkRow> markRows,List<SemesterCourseOffering> offerings,List<CourseSection> sections){}
 public record InstitutionNodeView(String code,String name){}
 @GetMapping @Transactional(readOnly=true)
 public Operations get(@AuthenticationPrincipal UserDetails details){
  User actor=users.findByUsername(details.getUsername()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
  var workspace=institution.workspace(actor);
  var departments=workspace.nodes().stream().filter(n->n.isActive()&&n.getType()==InstitutionNode.Type.DEPARTMENT&&institution.managesAcademicDepartment(actor,n.getName())).map(n->new InstitutionNodeView(n.getCode(),n.getName())).toList();
  var finance=students.findAll().stream().filter(s->institution.managesFinanceDepartment(actor,s.getBranch())).map(s->new StudentRow(s.getInstitutionalId(),s.getName(),s.getBranch())).toList();
  var feeIds=finance.stream().map(StudentRow::username).collect(java.util.stream.Collectors.toSet());
  var ledger=fees.findAll().stream().filter(f->feeIds.contains(f.getStudentId())).map(f->new FeeRow(f.getId(),f.getStudentId(),f.getFeeHead(),f.getSemester(),f.getAmount(),f.getPaidAmount(),f.getStatus())).toList();
  var exam=marks.findAll().stream().filter(m->m.getStudent()!=null&&institution.managesExamDepartment(actor,m.getStudent().getBranch())).map(m->new MarkRow(m.getId(),m.getStudent().getInstitutionalId(),m.getCourseCode(),m.getSemester(),m.getMarks(),m.getApprovalStatus())).toList();
  var off=offerings.findAll().stream().filter(o->institution.managesAcademicDepartment(actor,o.getDepartment())).toList();
  var allocated=sections.findAll().stream().filter(s->off.stream().anyMatch(o->o.getSemester().equalsIgnoreCase(s.getSemester())&&o.getCourseCode().equalsIgnoreCase(s.getCourseCode()))).toList();
  return new Operations(terms.list(),departments,finance,ledger,exam,off,allocated);
 }
}
