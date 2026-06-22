package com.eparticipation.backend.dto.idea;

import com.eparticipation.backend.enums.IdeaStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IdeaResponse {
    private Long id;
    private String titre;
    private String description;
    private IdeaStatus status;
    private Long citoyenId;
    private String citoyenNom;
    private Long projectId;
    private String projectTitre;
    private LocalDateTime createdAt;
}
