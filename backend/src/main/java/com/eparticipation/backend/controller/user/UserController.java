package com.eparticipation.backend.controller.user;

import com.eparticipation.backend.dto.user.ChangePasswordRequest;
import com.eparticipation.backend.dto.user.UserResponse;
import com.eparticipation.backend.service.utilisateurs.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/profile")
    public ResponseEntity<UserResponse> getProfile(@AuthenticationPrincipal UserDetails userDetails) {
        UserResponse response = userService.getUserProfile(userDetails.getUsername());
        return ResponseEntity.ok(response);
    }

    // Changement de mot de passe — réservé aux CITOYENS uniquement
    @PutMapping("/change-password")
    @PreAuthorize("hasRole('CITOYEN')")
    public ResponseEntity<Map<String, String>> changePassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        userService.changePassword(userDetails.getUsername(), request);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Mot de passe modifié avec succès.");
        return ResponseEntity.ok(response);
    }
}
