package com.nexus.backend.ids;

import com.nexus.backend.model.InstitutionalIdSequence;
import com.nexus.backend.repository.InstitutionalIdSequenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class InstitutionalIdService {
    private static final Map<String, String> DEPARTMENT_CODES = new LinkedHashMap<>();

    static {
        DEPARTMENT_CODES.put("Computer Science", "01");
        DEPARTMENT_CODES.put("Internet of Things (IoT)", "02");
        DEPARTMENT_CODES.put("Electronics & Communication", "03");
        DEPARTMENT_CODES.put("Electrical & Electronics", "04");
        DEPARTMENT_CODES.put("Mechanical", "05");
        DEPARTMENT_CODES.put("Civil", "06");
        DEPARTMENT_CODES.put("Business Administration", "07");
        DEPARTMENT_CODES.put("Pharmacy", "08");
        DEPARTMENT_CODES.put("Artificial Intelligence & Data Science", "09");
        DEPARTMENT_CODES.put("Computer Science & Information Technology", "10");
        DEPARTMENT_CODES.put("Information Technology", "11");
    }

    private final InstitutionalIdSequenceRepository sequenceRepository;

    public InstitutionalIdService(InstitutionalIdSequenceRepository sequenceRepository) {
        this.sequenceRepository = sequenceRepository;
    }

    public Map<String, String> getDepartmentCodes() {
        return Map.copyOf(DEPARTMENT_CODES);
    }

    public boolean isSupportedDepartment(String department) {
        return DEPARTMENT_CODES.containsKey(department);
    }

    @Transactional
    public void initializeSequences() {
        Set<String> existingKeys = new HashSet<>();
        sequenceRepository.findAll().forEach(sequence -> existingKeys.add(sequence.getSequenceKey()));
        List<InstitutionalIdSequence> missing = new ArrayList<>();
        for (int year = 2000; year <= 2099; year++) {
            for (String code : DEPARTMENT_CODES.values()) {
                addSequenceIfMissing(studentSequenceKey(year, code), existingKeys, missing);
            }
        }
        for (String code : DEPARTMENT_CODES.values()) {
            addSequenceIfMissing(facultySequenceKey(code), existingKeys, missing);
        }
        sequenceRepository.saveAll(missing);
    }

    @Transactional
    public String nextStudentId(int admissionYear, String department) {
        String code = getDepartmentCode(department);
        if (admissionYear < 2000 || admissionYear > 2099) {
            throw new IllegalArgumentException("Admission year must be between 2000 and 2099.");
        }
        int serial = next(studentSequenceKey(admissionYear, code));
        return String.format("%02d000%s%04d", admissionYear % 100, code, serial);
    }

    @Transactional
    public String nextFacultyId(String department) {
        String code = getDepartmentCode(department);
        int serial = next(facultySequenceKey(code));
        return String.format("FAC%s%04d", code, serial);
    }

    private String getDepartmentCode(String department) {
        String code = DEPARTMENT_CODES.get(department);
        if (code == null) {
            throw new IllegalArgumentException("Choose a supported department.");
        }
        return code;
    }

    private int next(String key) {
        InstitutionalIdSequence sequence = sequenceRepository.findLockedByKey(key)
                .orElseThrow(() -> new IllegalStateException("Institutional ID sequences have not been initialized."));
        if (sequence.getNextValue() >= 9999) {
            throw new IllegalStateException("The institutional ID sequence limit has been reached.");
        }
        int value = sequence.getNextValue() + 1;
        sequence.setNextValue(value);
        sequenceRepository.save(sequence);
        return value;
    }

    private void addSequenceIfMissing(
            String key,
            Set<String> existingKeys,
            List<InstitutionalIdSequence> missing
    ) {
        if (existingKeys.add(key)) missing.add(new InstitutionalIdSequence(key, 0));
    }

    private String studentSequenceKey(int year, String code) {
        return "STU-" + (year % 100) + "-" + code;
    }

    private String facultySequenceKey(String code) {
        return "FAC-" + code;
    }
}
