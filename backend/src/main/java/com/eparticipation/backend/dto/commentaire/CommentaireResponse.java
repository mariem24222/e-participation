package com.eparticipation.backend.dto.commentaire;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommentaireResponse {
    private Long id;
    private Long projectId;
    private Long citoyenId;
    private String citoyenNom;
    private String contenu;
    private LocalDateTime createdAt;
}
