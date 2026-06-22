package com.eparticipation.backend.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "Le nom ne doit pas être vide")
    private String nom;

    @NotBlank(message = "L'email ne doit pas être vide")
    @Email(message = "Format d'email invalide")
    private String email;

    @NotBlank(message = "Le mot de passe ne doit pas être vide")
    @Size(min = 6, message = "Le mot de passe doit faire au moins 6 caractères")
    private String password;

    // Le rôle n'est plus dans le RegisterRequest
    // Tout utilisateur qui s'inscrit est automatiquement CITOYEN
}