package com.eparticipation.backend.dto.commentaire;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CommentaireRequest {

    @NotNull(message = "L'ID du projet est obligatoire")
    private Long projectId;

    @NotBlank(message = "Le contenu du commentaire ne doit pas être vide")
    private String contenu;
}
