package com.eparticipation.backend.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class InstitutionRegisterRequest {

    // Informations du compte utilisateur de l'institution
    @NotBlank(message = "Le nom du responsable est obligatoire")
    private String nom;

    @NotBlank(message = "L'email est obligatoire")
    @Email(message = "Format d'email invalide")
    private String email;

    @NotBlank(message = "Le mot de passe est obligatoire")
    @Size(min = 6, message = "Le mot de passe doit faire au moins 6 caractères")
    private String password;

    // Informations de l'institution
    @NotBlank(message = "Le nom de l'institution est obligatoire")
    private String nomInstitution;

    @NotBlank(message = "Le type de l'institution est obligatoire")
    private String typeInstitution;

    private String description;
}
