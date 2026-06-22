package com.eparticipation.backend.service.participation;

import com.eparticipation.backend.dto.notification.NotificationResponse;
import com.eparticipation.backend.entity.Notification;
import com.eparticipation.backend.entity.Citoyen;
import com.eparticipation.backend.enums.NotificationType;
import com.eparticipation.backend.enums.Role;
import com.eparticipation.backend.exception.ResourceNotFoundException;
import com.eparticipation.backend.exception.UnauthorizedException;
import com.eparticipation.backend.repository.NotificationRepository;
import com.eparticipation.backend.repository.CitoyenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final CitoyenRepository CitoyenRepository;

    @Transactional
    public void createNotification(String message, NotificationType type, Citoyen citoyen) {
        Notification notification = Notification.builder()
                .message(message)
                .type(type)
                .isRead(false)
                .citoyen(citoyen)
                .build();
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyAllCitizens(String message, NotificationType type) {
        List<Citoyen> citizens = CitoyenRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.CITOYEN)
                .toList();

        for (Citoyen citizen : citizens) {
            createNotification(message, type, citizen);
        }
    }

    public Page<NotificationResponse> getUserNotifications(String email, Pageable pageable) {
        Citoyen citoyen = CitoyenRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé."));

        return notificationRepository.findByCitoyenIdOrderByCreatedAtDesc(citoyen.getId(), pageable)
                .map(this::mapToResponse);
    }

    @Transactional
    public void markAsRead(Long id, String email) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification non trouvée."));

        if (!notification.getCitoyen().getEmail().equals(email)) {
            throw new UnauthorizedException("Vous n'êtes pas autorisé à modifier cette notification.");
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    private NotificationResponse mapToResponse(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .message(notification.getMessage())
                .type(notification.getType())
                .isRead(notification.getIsRead())
                .createdAt(notification.getCreatedAt())
                .build();
    }
}
