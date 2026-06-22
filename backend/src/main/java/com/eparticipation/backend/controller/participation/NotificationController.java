package com.eparticipation.backend.controller.participation;

import com.eparticipation.backend.dto.notification.NotificationResponse;
import com.eparticipation.backend.enums.NotificationType;
import com.eparticipation.backend.enums.Role;
import com.eparticipation.backend.repository.NotificationRepository;
import com.eparticipation.backend.repository.UserRepository;
import com.eparticipation.backend.service.participation.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;
    private final com.eparticipation.backend.repository.CitoyenRepository citoyenRepository;
    private final NotificationRepository notificationRepository;

    @GetMapping
    public ResponseEntity<Page<NotificationResponse>> getUserNotifications(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<NotificationResponse> notifications = notificationService.getUserNotifications(
                userDetails.getUsername(),
                pageable
        );
        return ResponseEntity.ok(notifications);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Map<String, String>> markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        notificationService.markAsRead(id, userDetails.getUsername());
        Map<String, String> response = new HashMap<>();
        response.put("message", "Notification marquée comme lue.");
        return ResponseEntity.ok(response);
    }
    @PostMapping
    public ResponseEntity<Map<String, String>> createNotification(@RequestBody Map<String, Object> request) {
        String message = String.valueOf(request.getOrDefault("message", ""));
        NotificationType type = parseType(String.valueOf(request.getOrDefault("type", "SYSTEME")));
        String destinataireType = String.valueOf(request.getOrDefault("destinataire_type", "citoyen"));
        String destinataireId = String.valueOf(request.getOrDefault("destinataire_id", "all"));

        Role role = "institution".equalsIgnoreCase(destinataireType) ? Role.INSTITUTION : Role.CITOYEN;
        citoyenRepository.findAll().stream()
                .
filter(citoyen -> "all".equalsIgnoreCase(destinataireId) || citoyen.getId().toString().equals(destinataireId))
                .forEach(citoyen -> notificationService.createNotification(message, type, citoyen));

        Map<String, String> response = new HashMap<>();
        response.put("message", "Notification créée.");
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable Long id) {
        notificationRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private NotificationType parseType(String value) {
        try {
            return NotificationType.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException exception) {
            return NotificationType.SYSTEME;
        }
    }
}
