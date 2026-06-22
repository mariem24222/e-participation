package com.eparticipation.backend.controller.admin;

import com.eparticipation.backend.dto.auth.InstitutionRegisterRequest;
import com.eparticipation.backend.enums.Role;
import com.eparticipation.backend.repository.InstitutionRepository;
import com.eparticipation.backend.repository.UserRepository;
import com.eparticipation.backend.service.AdminService;
import com.eparticipation.backend.service.auth.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')") // Toutes les routes de ce controller sont réservées à l'ADMIN
public class AdminController {

    private final AdminService adminService;
    private final AuthService authService;
    private final UserRepository userRepository;
    private final InstitutionRepository institutionRepository;

    // ─── Dashboard ────────────────────────────────────────────
    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Long>> getDashboardStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> getStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/users")
    public ResponseEntity<Map<String, Object>> getUsers() {
        Map<String, Object> response = new HashMap<>();
        response.put("citizens", userRepository.findAll().stream()
                .filter(user -> user.getRole() == Role.CITOYEN)
                .map(user -> {
                    Map<String, Object> item = new HashMap<>();
                    item.put("id_citoyen", user.getId());
                    item.put("nom", user.getNom());
                    item.put("email", user.getEmail());
                    item.put("statut", "actif");
                    item.put("date_inscription", user.getCreatedAt());
                    return item;
                })
                .toList());
        response.put("institutions", institutionRepository.findAll().stream()
                .map(institution -> {
                    Map<String, Object> item = new HashMap<>();
                    item.put("id_institution", institution.getId());
                    item.put("nom_institution", institution.getNomInstitution());
                    item.put("email", institution.getUser().getEmail());
                    item.put("type_institution", institution.getTypeInstitution());
                    item.put("statut", "actif");
                    item.put("date_creation", institution.getCreatedAt());
                    return item;
                })
                .toList());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/users/{role}/{userId}/status")
    public ResponseEntity<Map<String, String>> updateUserStatus(
            @PathVariable String role,
            @PathVariable Long userId,
            @RequestBody Map<String, String> request
    ) {
        Map<String, String> response = new HashMap<>();
        response.put("message", "Le statut n'est pas persisté par le modèle actuel.");
        response.put("statut", request.getOrDefault("statut", "actif"));
        return ResponseEntity.ok(response);
    }

    // ─── Créer un compte Institution ──────────────────────────
    @PostMapping("/institutions")
    public ResponseEntity<Map<String, String>> createInstitution(
            @Valid @RequestBody InstitutionRegisterRequest request
    ) {
        String message = authService.registerInstitution(request);
        Map<String, String> response = new HashMap<>();
        response.put("message", message);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }
}
