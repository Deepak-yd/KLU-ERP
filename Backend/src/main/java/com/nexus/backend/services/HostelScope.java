package com.nexus.backend.services;

import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;

public final class HostelScope {
    private HostelScope() {}
    public static boolean assigned(String value) {
        return value != null && !value.isBlank() && !java.util.Set.of("unassigned","not allotted","day scholar","none","all blocks").contains(value.trim().toLowerCase(java.util.Locale.ROOT));
    }
    public static boolean matches(String first, String second) {
        return first != null && second != null && first.trim().equalsIgnoreCase(second.trim());
    }
    public static boolean manages(User actor, String block) {
        return actor.getRole() == Role.ADMIN || (actor.getRole() == Role.WARDEN && assigned(block)
                && (matches(actor.getHostelBlock(), "All Blocks") || (assigned(actor.getHostelBlock()) && matches(actor.getHostelBlock(), block))));
    }
    public static boolean managesPass(User actor, HostelGatePass pass, com.nexus.backend.repository.UserRepository users) {
        return manages(actor, pass.getHostelBlock()) && (actor.getRole()==Role.ADMIN ||
            users.findByUsername(pass.getStudentUsername()).filter(student -> managesResident(actor,student) && matches(student.getHostelBlock(),pass.getHostelBlock())).isPresent());
    }
    public static boolean managesTicket(User actor, MaintenanceTicket ticket, com.nexus.backend.repository.UserRepository users) {
        return actor.getRole()==Role.ADMIN || (actor.getRole()==Role.WARDEN && (actor.getUsername().equals(ticket.getRaisedBy()) ||
            users.findByUsername(ticket.getRaisedBy()).filter(student -> managesResident(actor,student) &&
                (matches(student.getHostelBlock(),ticket.getLocation()) || matches(ticket.getLocation(),"Hostel Block"))).isPresent()));
    }
    public static boolean managesResident(User actor, User student) {
        return student.getRole() == Role.STUDENT && assigned(student.getHostelBlock()) && manages(actor, student.getHostelBlock());
    }
}
