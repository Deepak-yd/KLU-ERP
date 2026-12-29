package com.nexus.backend.controller;

import com.nexus.backend.model.Notification;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.NotificationRepository;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.service.ErpNotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/klerp/notifications", "/api/notifications"})
@CrossOrigin(origins = "*")
public class NotificationController {

    private final ErpNotificationService notificationService;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationController(
            ErpNotificationService notificationService,
            NotificationRepository notificationRepository,
            UserRepository userRepository
    ) {
        this.notificationService = notificationService;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public NotificationInboxResponse listNotifications(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        List<NotificationItem> items = notificationService.listForUser(user).stream()
                .map(NotificationItem::from)
                .toList();
        long unread = items.stream().filter(i -> !i.read()).count();
        return new NotificationInboxResponse(unread, items);
    }

    @GetMapping("/badge")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> getPushBadge(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        long unreadCount = notificationService.unreadCount(user);
        List<NotificationItem> latest = notificationService.listForUser(user).stream()
                .limit(5)
                .map(NotificationItem::from)
                .toList();
        return Map.of(
                "unreadCount", unreadCount,
                "pushEnabled", true,
                "latest", latest
        );
    }

    /**
     * KL ERP compatible unread-count endpoint matching notifications/notification/unread-count JSON shape.
     */
    @GetMapping("/unread-count")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> getUnreadCount(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        long count = notificationService.unreadCount(user);
        return Map.of(
                "count", count,
                "unreadCount", count,
                "pushEnabled", true
        );
    }

    /**
     * KL ERP compatible FCM token registration endpoint matching notifications/notification/save-fcm-token.
     */
    @PostMapping({"/fcm-token", "/save-fcm-token"})
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> saveFcmToken(
            @RequestBody FcmTokenRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (request == null || request.token() == null || request.token().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "FCM token is required.");
        }
        User user = getCurrentUser(userDetails);
        ErpNotificationService.DeviceTokenRegistration saved =
                notificationService.registerDeviceToken(user, request.token(), request.platform());
        List<ErpNotificationService.DeviceTokenRegistration> all = notificationService.listDeviceTokens(user);
        return Map.of(
                "status", "SAVED",
                "registered", saved,
                "totalDevices", all.size()
        );
    }

    @GetMapping("/fcm-token")
    @PreAuthorize("isAuthenticated()")
    public List<ErpNotificationService.DeviceTokenRegistration> listFcmTokens(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = getCurrentUser(userDetails);
        return notificationService.listDeviceTokens(user);
    }

    @PostMapping("/{id}/read")
    @PreAuthorize("isAuthenticated()")
    public NotificationItem markRead(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = getCurrentUser(userDetails);
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found."));
        if (n.getUser() != null
                && !n.getUser().getId().equals(user.getId())
                && user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot modify another user's notification.");
        }
        n.setRead(true);
        return NotificationItem.from(notificationRepository.save(n));
    }

    @PostMapping("/read-all")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> markAllRead(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        int marked = notificationService.markAllRead(user);
        return Map.of("markedRead", marked, "unreadCount", 0);
    }

    @PostMapping("/broadcast")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> broadcast(@RequestBody BroadcastRequest request) {
        if (request == null || request.text() == null || request.text().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Notification text is required.");
        }
        Role role = null;
        if (request.targetRole() != null && !request.targetRole().isBlank() && !"ALL".equalsIgnoreCase(request.targetRole().trim())) {
            try {
                role = Role.valueOf(request.targetRole().trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown role: " + request.targetRole());
            }
        }
        int sent = notificationService.broadcast(role, request.type(), request.text(), request.sourceModule());
        return Map.of("sentCount", sent, "targetRole", role == null ? "ALL" : role.name());
    }

    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public record BroadcastRequest(String targetRole, String type, String text, String sourceModule) {}

    public record FcmTokenRequest(String token, String platform) {}

    public record NotificationItem(
            Long id,
            String type,
            String text,
            boolean read,
            String sourceModule,
            String correlationId,
            String createdAt
    ) {
        public static NotificationItem from(Notification n) {
            return new NotificationItem(
                    n.getId(),
                    n.getType(),
                    n.getText(),
                    Boolean.TRUE.equals(n.getRead()),
                    n.getSourceModule(),
                    n.getCorrelationId(),
                    n.getCreatedAt() == null ? null : n.getCreatedAt().toString()
            );
        }
    }

    public record NotificationInboxResponse(long unreadCount, List<NotificationItem> notifications) {}
}
