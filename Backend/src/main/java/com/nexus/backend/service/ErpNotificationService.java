package com.nexus.backend.service;

import com.nexus.backend.events.DomainEventOutbox;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.Notification;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.NotificationRepository;
import com.nexus.backend.repository.UserRepository;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Persists KL ERP push/badge notifications for users and listens to domain events.
 */
@Service
public class ErpNotificationService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ErpNotificationService.class);

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final ConcurrentHashMap<String, ConcurrentHashMap<String, DeviceTokenRegistration>> deviceTokensByUser =
            new ConcurrentHashMap<>();

    public record DeviceTokenRegistration(
            String username,
            String token,
            String platform,
            String registeredAt
    ) {}

    public ErpNotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Notification pushToUser(
            User user,
            String type,
            String text,
            String sourceModule,
            String correlationId
    ) {
        if (user == null || text == null || text.isBlank()) {
            return null;
        }
        return notificationRepository.save(Notification.builder()
                .user(user)
                .type(type == null || type.isBlank() ? "INFO" : type.trim().toUpperCase(Locale.ROOT))
                .text(text.trim())
                .read(false)
                .sourceModule(sourceModule)
                .correlationId(correlationId)
                .createdAt(LocalDateTime.now())
                .build());
    }

    @Transactional
    public Notification pushByUsername(
            String username,
            String type,
            String text,
            String sourceModule,
            String correlationId
    ) {
        if (username == null || username.isBlank()) {
            return null;
        }
        return userRepository.findByUsername(username.trim())
                .map(user -> pushToUser(user, type, text, sourceModule, correlationId))
                .orElse(null);
    }

    @Transactional
    public int broadcast(Role targetRole, String type, String text, String sourceModule) {
        List<User> recipients = targetRole == null
                ? userRepository.findAll()
                : userRepository.findByRole(targetRole);
        List<Notification> batch = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
        for (User user : recipients) {
            if (!user.isActive()) {
                continue;
            }
            batch.add(Notification.builder()
                    .user(user)
                    .type(type == null || type.isBlank() ? "INFO" : type.trim().toUpperCase(Locale.ROOT))
                    .text(text)
                    .read(false)
                    .sourceModule(sourceModule == null ? "REGISTRAR_OFFICE" : sourceModule)
                    .createdAt(now)
                    .build());
        }
        if (batch.isEmpty()) {
            return 0;
        }
        notificationRepository.saveAll(batch);
        return batch.size();
    }

    @Transactional(readOnly = true)
    public List<Notification> listForUser(User user) {
        return notificationRepository.findByUserOrderByIdDesc(user);
    }

    @Transactional(readOnly = true)
    public long unreadCount(User user) {
        return notificationRepository.countUnreadByUser(user);
    }

    @Transactional
    public int markAllRead(User user) {
        List<Notification> unread = notificationRepository.findByUserOrderByIdDesc(user).stream()
                .filter(n -> !Boolean.TRUE.equals(n.getRead()))
                .toList();
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
        return unread.size();
    }

    public DeviceTokenRegistration registerDeviceToken(User user, String token, String platform) {
        if (user == null || token == null || token.isBlank()) {
            return null;
        }
        String normalizedPlatform = (platform == null || platform.isBlank())
                ? "web"
                : platform.trim().toLowerCase(Locale.ROOT);
        DeviceTokenRegistration reg = new DeviceTokenRegistration(
                user.getUsername(),
                token.trim(),
                normalizedPlatform,
                LocalDateTime.now().toString()
        );
        deviceTokensByUser
                .computeIfAbsent(user.getUsername(), k -> new ConcurrentHashMap<>())
                .put(token.trim(), reg);
        return reg;
    }

    public List<DeviceTokenRegistration> listDeviceTokens(User user) {
        if (user == null || user.getUsername() == null) {
            return List.of();
        }
        return List.copyOf(deviceTokensByUser.getOrDefault(user.getUsername(), new ConcurrentHashMap<>()).values());
    }

    @EventListener
    public void onDomainEvent(EventBusService.DispatchedDomainEvent wrapper) {
        DomainEventOutbox outbox = wrapper.outbox();
        if (outbox == null) {
            return;
        }
        try {
            String targetUsername = extractTargetUsername(outbox.getPayloadJson());
            if (targetUsername == null || targetUsername.isBlank()) {
                return;
            }
            String module = outbox.getSourceModule() != null ? outbox.getSourceModule().name() : "ERP";
            String summary = formatEventText(outbox);
            String severity = switch (outbox.getEventType()) {
                case ATTENDANCE_BELOW_THRESHOLD, FEE_DUE_UNPAID, SERVICE_FINE_RAISED -> "WARNING";
                case FEE_PAYMENT_RECEIVED, HOSTEL_GATE_PASS_APPROVED, SEMESTER_REGISTRATION_APPROVED, RESULT_PUBLISHED -> "SUCCESS";
                default -> "INFO";
            };
            pushByUsername(targetUsername, severity, summary, module, outbox.getCorrelationId());
        } catch (Exception ex) {
            LOGGER.debug("Skipping notification emission for event {}: {}", outbox.getEventType(), ex.getMessage());
        }
    }

    private String extractTargetUsername(String payloadJson) {
        if (payloadJson == null || payloadJson.isBlank()) {
            return null;
        }
        JSONObject json = new JSONObject(payloadJson);
        for (String key : List.of("studentUsername", "studentId", "student", "username", "ownerUsername")) {
            String val = json.optString(key, "").trim();
            if (!val.isBlank()) {
                return val;
            }
        }
        return null;
    }

    private String formatEventText(DomainEventOutbox outbox) {
        return switch (outbox.getEventType()) {
            case FEE_PAYMENT_RECEIVED -> "Fee payment confirmed. Receipt " + safeRef(outbox.getCorrelationId()) + " generated.";
            case HOSTEL_GATE_PASS_APPROVED -> "Hostel out-pass approved (" + safeRef(outbox.getCorrelationId()) + ").";
            case SEMESTER_REGISTRATION_APPROVED -> "Semester course registration update (" + safeRef(outbox.getCorrelationId()) + ").";
            case RESULT_PUBLISHED -> "Examination marks/result updated (" + safeRef(outbox.getCorrelationId()) + ").";
            case MODULE_DATA_FINALISED -> "KL ERP service request finalized (" + safeRef(outbox.getCorrelationId()) + ").";
            default -> "ERP Update [" + outbox.getEventType().name() + "] " + safeRef(outbox.getCorrelationId());
        };
    }

    private String safeRef(String ref) {
        return ref == null || ref.isBlank() ? "ERP" : ref;
    }
}
