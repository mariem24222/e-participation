package com.eparticipation.backend.service.participation;

import com.eparticipation.backend.dto.commentaire.CommentaireRequest;
import com.eparticipation.backend.dto.commentaire.CommentaireResponse;
import com.eparticipation.backend.entity.Commentaire;
import com.eparticipation.backend.entity.Project;
import com.eparticipation.backend.entity.Citoyen;
import com.eparticipation.backend.enums.Role;
import com.eparticipation.backend.exception.ResourceNotFoundException;
import com.eparticipation.backend.exception.UnauthorizedException;
import com.eparticipation.backend.repository.CommentaireRepository;
import com.eparticipation.backend.repository.ProjectRepository;
import com.eparticipation.backend.repository.CitoyenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CommentaireService {

    private final CommentaireRepository commentaireRepository;
    private final ProjectRepository projectRepository;
    private final CitoyenRepository CitoyenRepository;

    @Transactional
    public CommentaireResponse addCommentaire(CommentaireRequest request, String email) {
        Citoyen citoyen = CitoyenRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Citoyen non trouvé."));

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));

        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet a été supprimé.");
        }

        Commentaire commentaire = Commentaire.builder()
                .contenu(request.getContenu())
                .citoyen(citoyen)
                .project(project)
                .build();

        Commentaire savedCommentaire = commentaireRepository.save(commentaire);
        return mapToResponse(savedCommentaire);
    }

    @Transactional
    public void deleteCommentaire(Long id, String email) {
        Commentaire commentaire = commentaireRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire non trouvé."));

        Citoyen citoyen = CitoyenRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé."));

        // Only author or admin can delete comments
        if (!commentaire.getCitoyen().getEmail().equals(email) && citoyen.getRole() != Role.ADMIN) {
            throw new UnauthorizedException("Vous n'êtes pas autorisé à supprimer ce commentaire.");
        }

        commentaireRepository.delete(commentaire);
    }

    public Page<CommentaireResponse> getCommentairesByProject(Long projectId, Pageable pageable) {
        // Verify project exists and is not deleted
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));
        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet a été supprimé.");
        }

        return commentaireRepository.findByProjectId(projectId, pageable)
                .map(this::mapToResponse);
    }

    public Page<CommentaireResponse> getAllCommentaires(Pageable pageable) {
        return commentaireRepository.findAll(pageable)
                .map(this::mapToResponse);
    }

    private CommentaireResponse mapToResponse(Commentaire commentaire) {
        return CommentaireResponse.builder()
                .id(commentaire.getId())
                .projectId(commentaire.getProject().getId())
                .citoyenId(commentaire.getCitoyen().getId())
                .citoyenNom(commentaire.getCitoyen().getNom())
                .contenu(commentaire.getContenu())
                .createdAt(commentaire.getCreatedAt())
                .build();
    }
}
