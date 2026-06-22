package com.eparticipation.backend.controller.institution;

import com.eparticipation.backend.entity.Institution;
import com.eparticipation.backend.entity.User;
import com.eparticipation.backend.service.utilisateurs.InstitutionService;
import com.eparticipation.backend.service.utilisateurs.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/institutions")
@RequiredArgsConstructor
public class InstitutionController {

    private final InstitutionService institutionService;
    private final UserService userService;

    @GetMapping("/profile")
    public ResponseEntity<Institution> getProfile(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getEntityByEmail(userDetails.getUsername());
        Institution institution = institutionService.getInstitutionByUser(user);
        return ResponseEntity.ok(institution);
    }
}
