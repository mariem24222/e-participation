package com.eparticipation.backend.dto.idea;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class IdeaRequest {

    @NotBlank(message = "Le titre de l'idée est obligatoire")
    private String titre;

    @NotBlank(message = "La description de l'idée est obligatoire")
    private String description;

    @NotNull(message = "L'ID du projet est obligatoire")
    private Long projectId;
}
