package com.eparticipation.backend.dto.auth;

import com.eparticipation.backend.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {
    private String token;
    private Long id;
    private String nom;
    private String email;
    private Role role;

    // Redirection pour le frontend :
    // ADMIN       → "/admin/dashboard"
    // INSTITUTION → "/institution/dashboard"
    // CITOYEN     → "/citizen/dashboard"
    private String redirectTo;

    // ID métier selon le rôle (Citoyen.id, Institution.id, ou User.id pour admin)
    private Long entityId;
}