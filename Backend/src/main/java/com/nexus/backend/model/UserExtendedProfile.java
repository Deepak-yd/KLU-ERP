package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_extended_profiles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserExtendedProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    // Personal Information
    @Column(name = "first_name", length = 80)
    private String firstName;
    @Column(name = "middle_name", length = 80)
    private String middleName;
    @Column(name = "last_name", length = 80)
    private String lastName;
    @Column(name = "admission_date", length = 32)
    private String admissionDate;
    @Column(name = "height_cm", length = 24)
    private String heightCm;
    @Column(name = "weight_kg", length = 24)
    private String weightKg;
    @Column(length = 24)
    private String regulation;
    @Column(length = 32)
    private String program;
    @Column(name = "mother_maiden_name", length = 120)
    private String motherMaidenName;
    @Column(name = "marital_status", length = 32)
    private String maritalStatus;
    @Column(name = "identification_mark", length = 200)
    private String identificationMark;
    @Column(length = 120)
    private String disability;
    @Column(name = "place_of_birth", length = 120)
    private String placeOfBirth;
    @Column(name = "tc_status", length = 48)
    private String tcStatus;
    @Column(length = 64)
    private String religion;
    @Column(name = "major_degree", length = 120)
    private String majorDegree;
    @Column(name = "referred_by", length = 120)
    private String referredBy;
    @Column(length = 64)
    private String campus;
    @Column(name = "admission_type", length = 48)
    private String admissionType;
    @Column(name = "hostel_status", length = 48)
    private String hostelStatus;
    @Column(name = "current_department", length = 120)
    private String currentDepartment;
    @Column(name = "advisor_name", length = 120)
    private String advisorName;
    @Column(name = "advisor_email", length = 160)
    private String advisorEmail;

    @Column(length = 32)
    private String gender;
    @Column(name = "date_of_birth", length = 32)
    private String dateOfBirth;
    @Column(name = "blood_group", length = 16)
    private String bloodGroup;
    @Column(length = 64)
    private String nationality;
    @Column(name = "mother_tongue", length = 64)
    private String motherTongue;
    @Column(length = 32)
    private String category;

    // Address Details
    @Column(name = "current_address", length = 500)
    private String currentAddress;
    @Column(name = "permanent_address", length = 500)
    private String permanentAddress;
    @Column(length = 120)
    private String city;
    @Column(length = 120)
    private String state;
    @Column(name = "postal_code", length = 32)
    private String postalCode;
    @Column(length = 120)
    private String country;

    // Contact Details
    @Column(name = "alternate_phone", length = 40)
    private String alternatePhone;
    @Column(name = "personal_email", length = 160)
    private String personalEmail;
    @Column(name = "emergency_contact_name", length = 160)
    private String emergencyContactName;
    @Column(name = "emergency_contact_phone", length = 40)
    private String emergencyContactPhone;
    @Column(name = "emergency_contact_relation", length = 64)
    private String emergencyContactRelation;

    // Identity Details
    @Column(name = "national_id_number", length = 64)
    private String nationalIdNumber;
    @Column(name = "pan_number", length = 32)
    private String panNumber;
    @Column(name = "passport_number", length = 32)
    private String passportNumber;
    @Column(name = "abc_id", length = 64)
    private String abcId;

    // Dependents Details
    @Column(name = "father_name", length = 160)
    private String fatherName;
    @Column(name = "father_phone", length = 40)
    private String fatherPhone;
    @Column(name = "father_occupation", length = 120)
    private String fatherOccupation;
    @Column(name = "mother_name", length = 160)
    private String motherName;
    @Column(name = "mother_phone", length = 40)
    private String motherPhone;
    @Column(name = "guardian_name", length = 160)
    private String guardianName;
    @Column(name = "guardian_phone", length = 40)
    private String guardianPhone;

    // Qualification Details
    @Column(name = "tenth_school", length = 200)
    private String tenthSchool;
    @Column(name = "tenth_board", length = 120)
    private String tenthBoard;
    @Column(name = "tenth_year", length = 16)
    private String tenthYear;
    @Column(name = "tenth_score", length = 32)
    private String tenthScore;
    @Column(name = "twelfth_college", length = 200)
    private String twelfthCollege;
    @Column(name = "twelfth_board", length = 120)
    private String twelfthBoard;
    @Column(name = "twelfth_year", length = 16)
    private String twelfthYear;
    @Column(name = "twelfth_score", length = 32)
    private String twelfthScore;
    @Column(name = "highest_degree", length = 160)
    private String highestDegree;
    @Column(length = 160)
    private String specialization;
    @Column(name = "previous_institution", length = 200)
    private String previousInstitution;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
