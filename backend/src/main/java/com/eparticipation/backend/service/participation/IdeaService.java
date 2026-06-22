package com.eparticipation.backend.service.participation;

import com.eparticipation.backend.dto.idea.IdeaRequest;
import com.eparticipation.backend.dto.idea.IdeaResponse;
import com.eparticipation.backend.entity.Idea;
import com.eparticipation.backend.entity.Project;
import com.eparticipation.backend.entity.Citoyen;
import com.eparticipation.backend.enums.IdeaStatus;
import com.eparticipation.backend.enums.NotificationType;
import com.eparticipation.backend.exception.ResourceNotFoundException;
import com.eparticipation.backend.repository.IdeaRepository;
import com.eparticipation.backend.repository.ProjectRepository;
import com.eparticipation.backend.repository.CitoyenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class IdeaService {

    private final IdeaRepository ideaRepository;
    private final ProjectRepository projectRepository;
    private final CitoyenRepository citoyenRepository;
    private final NotificationService notificationService;

    @Transactional
    public IdeaResponse createIdea(IdeaRequest request, String email) {
        Citoyen citoyen = citoyenRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Citoyen non trouvé."));

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));

        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet associé a été supprimé.");
        }

        Idea idea = Idea.builder()
                .titre(request.getTitre())
                .description(request.getDescription())
                .status(IdeaStatus.EN_ATTENTE)
                .deleted(false)
                .citoyen(citoyen)
                .project(project)
                .build();

        Idea savedIdea = ideaRepository.save(idea);
        return mapToResponse(savedIdea);
    }

    @Transactional
    public IdeaResponse validateIdea(Long id) {
        Idea idea = ideaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Idée non trouvée."));
        if (idea.getDeleted()) {
            throw new ResourceNotFoundException("L'idée a été supprimée.");
        }

        idea.setStatus(IdeaStatus.ACCEPTEE);
        Idea updatedIdea = ideaRepository.save(idea);

        // Notify the Citizen
        notificationService.createNotification(
                "Votre idée '" + idea.getTitre() + "' a été validée pour le projet : " + idea.getProject().getTitre(),
                NotificationType.IDEE,
                idea.getCitoyen()
        );

        return mapToResponse(updatedIdea);
    }

    @Transactional
    public IdeaResponse refuseIdea(Long id) {
        Idea idea = ideaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Idée non trouvée."));
        if (idea.getDeleted()) {
            throw new ResourceNotFoundException("L'idée a été supprimée.");
        }

        idea.setStatus(IdeaStatus.REFUSEE);
        Idea updatedIdea = ideaRepository.save(idea);

        // Notify the Citizen
        notificationService.createNotification(
                "Votre idée '" + idea.getTitre() + "' a été refusée pour le projet : " + idea.getProject().getTitre(),
                NotificationType.IDEE,
                idea.getCitoyen()
        );

        return mapToResponse(updatedIdea);
    }

    @Transactional
    public void deleteIdea(Long id) {
        Idea idea = ideaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Idée non trouvée."));
        idea.setDeleted(true);
        ideaRepository.save(idea);
    }

    public Page<IdeaResponse> getAllIdeas(Pageable pageable) {
        return ideaRepository.findAllByDeletedFalse(pageable)
                .map(this::mapToResponse);
    }

    public Page<IdeaResponse> getIdeasByProject(Long projectId, Pageable pageable) {
        return ideaRepository.findByProjectIdAndDeletedFalse(projectId, pageable)
                .map(this::mapToResponse);
    }

    private IdeaResponse mapToResponse(Idea idea) {
        return IdeaResponse.builder()
                .id(idea.getId())
                .titre(idea.getTitre())
                .description(idea.getDescription())
                .status(idea.getStatus())
                .citoyenId(idea.getCitoyen().getId())
                .citoyenNom(idea.getCitoyen().getNom())
                .projectId(idea.getProject().getId())
                .projectTitre(idea.getProject().getTitre())
                .createdAt(idea.getCreatedAt())
                .build();
    }
}
