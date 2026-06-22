package com.eparticipation.backend.dto.project;

import com.eparticipation.backend.enums.ProjectStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponse {
    private Long id;
    private String titre;
    private String description;
    private String type;
    private ProjectStatus status;
    private LocalDate dateDebut;
    private LocalDate dateFin;
    private Long institutionId;
    private String institutionNom;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
