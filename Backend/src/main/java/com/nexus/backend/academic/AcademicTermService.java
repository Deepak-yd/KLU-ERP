package com.nexus.backend.academic;

import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AuditService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class AcademicTermService {
    private final AcademicTermRepository terms;
    private final SemesterCourseOfferingRepository offerings;
    private final CourseSectionRepository sections;
    private final AuditService audit;
    private final CourseRegistrationRepository registrations;
    private final com.nexus.backend.repository.MarkRepository marks;
    public AcademicTermService(AcademicTermRepository terms, SemesterCourseOfferingRepository offerings,
            CourseSectionRepository sections, AuditService audit, CourseRegistrationRepository registrations,
            com.nexus.backend.repository.MarkRepository marks) {
        this.terms=terms; this.offerings=offerings; this.sections=sections; this.audit=audit;
        this.registrations=registrations; this.marks=marks;
    }
    @Transactional(readOnly=true)
    public List<AcademicTerm> list() { return terms.findAllByOrderByStartsAtDesc(); }
    @Transactional(readOnly=true)
    public AcademicTerm require(String code) {
        return terms.findById(code).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.CONFLICT,"Academic term has not been configured by the university."));
    }
    public boolean registrationOpen(String code) {
        return terms.findById(code).map(t -> t.registrationOpen(LocalDateTime.now())).orElse(false);
    }
    @Transactional
    public AcademicTerm create(Create request, User actor) {
        if(request==null || request.code()==null || request.startsAt()==null || request.endsAt()==null
                || request.registrationStartsAt()==null || request.registrationEndsAt()==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Term code and all dates are required.");
        String code=request.code().trim().toUpperCase(Locale.ROOT);
        if(!code.matches("[0-9]{4}-[0-9]{2} (ODD|EVEN|SUMMER)"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Use YYYY-YY ODD, EVEN or SUMMER.");
        int startYear=Integer.parseInt(code.substring(0,4));
        if((startYear+1)%100!=Integer.parseInt(code.substring(5,7))
                || !request.startsAt().isBefore(request.endsAt())
                || !request.registrationStartsAt().isBefore(request.registrationEndsAt())
                || request.registrationEndsAt().isAfter(request.endsAt())
                || request.maxCredits()<1 || request.maxCredits()>60)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid term dates, year or credit limit.");
        if(terms.existsById(code)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Term already exists.");
        AcademicTerm saved=terms.save(AcademicTerm.builder().code(code).startsAt(request.startsAt())
            .endsAt(request.endsAt()).registrationStartsAt(request.registrationStartsAt())
            .registrationEndsAt(request.registrationEndsAt()).maxCredits(request.maxCredits())
            .state(AcademicTerm.State.DRAFT).build());
        audit.record(actor.getUsername(), actor.getRole().name(), ErpModule.CURRICULUM, "AcademicTerm",
                code,"CREATE_TERM","INFO","Created academic term",null,"DRAFT");
        return saved;
    }
    @Transactional
    public AcademicTerm advance(String code, AcademicTerm.State target, User actor) {
        AcademicTerm term=require(code);
        AcademicTerm.State previous=term.getState();
        if(target==null || target.ordinal()!=previous.ordinal()+1)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Only the next lifecycle stage is allowed.");
        if(target==AcademicTerm.State.FACULTY_AUTHORIZATION_OPEN) {
            var published=offerings.findBySemesterIgnoreCaseAndActiveTrueOrderByCourseCodeAsc(code);
            if(published.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT,"Publish course offerings first.");
            for(var offering:published){
                var allocated=sections.findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndActiveTrueOrderBySectionCodeAsc(code,offering.getCourseCode());
                if(allocated.isEmpty() || allocated.stream().anyMatch(s->s.getFacultyUsername()==null || s.getFacultyUsername().isBlank()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Assign faculty to all sections before opening authorization.");
            }
        }
        if(target==AcademicTerm.State.REGISTRATION_OPEN &&
            (LocalDateTime.now().isBefore(term.getRegistrationStartsAt()) || !LocalDateTime.now().isBefore(term.getRegistrationEndsAt())))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Current date is outside the registration window.");
        if(target==AcademicTerm.State.CLASSES_ACTIVE) {
            if(registrations.findByStatusInOrderByCreatedAtDesc(List.of("SUBMITTED")).stream().anyMatch(r->code.equalsIgnoreCase(r.getSemester())))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Resolve submitted student registrations first.");
        }
        if(target==AcademicTerm.State.RESULT_PROCESSING || target==AcademicTerm.State.RESULTS_PUBLISHED) {
            var confirmed=registrations.findByStatusInOrderByCreatedAtDesc(List.of("CONFIRMED","SAVED")).stream()
                 .filter(r->code.equalsIgnoreCase(r.getSemester())).toList();
            if(confirmed.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT,"No confirmed enrollment for this term.");
            var termMarks=marks.findAll().stream().filter(m->code.equalsIgnoreCase(m.getSemester())&&m.getStudent()!=null).toList();
            for(var r:confirmed){
                boolean exists=termMarks.stream().anyMatch(m->r.getStudentUsername().equalsIgnoreCase(m.getStudent().getInstitutionalId())
                   && r.getCourseCode().equalsIgnoreCase(m.getCourseCode())
                   && (target!=AcademicTerm.State.RESULTS_PUBLISHED || "PUBLISHED".equals(m.getApprovalStatus())));
                if(!exists) throw new ResponseStatusException(HttpStatus.CONFLICT,"Outstanding mark entry or publication for "+r.getCourseCode());
            }
        }
        if(target==AcademicTerm.State.COMPLETED && LocalDateTime.now().isBefore(term.getEndsAt()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Term has not reached its configured end.");
        term.setState(target);
        audit.record(actor.getUsername(),actor.getRole().name(),ErpModule.CURRICULUM,"AcademicTerm",code,
                "ADVANCE_TERM","INFO","Advanced academic term",previous.name(),target.name());
        return terms.save(term);
    }
    public record Create(String code, LocalDateTime startsAt, LocalDateTime endsAt,
                         LocalDateTime registrationStartsAt, LocalDateTime registrationEndsAt, int maxCredits) {}
}
