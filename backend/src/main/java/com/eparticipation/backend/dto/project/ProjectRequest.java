package com.eparticipation.backend.dto.project;

import com.eparticipation.backend.enums.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class ProjectRequest {

    @NotBlank(message = "Le titre du projet est obligatoire")
    private String titre;

    @NotBlank(message = "La description du projet est obligatoire")
    private String description;

    @NotBlank(message = "Le type de projet est obligatoire")
    private String type;

    private ProjectStatus status;

    @NotNull(message = "La date de début est obligatoire")
    private LocalDate dateDebut;

    @NotNull(message = "La date de fin est obligatoire")
    private LocalDate dateFin;

    private Long institutionId;
}
