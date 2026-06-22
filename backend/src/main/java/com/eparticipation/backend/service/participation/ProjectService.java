package com.eparticipation.backend.service.participation;

import com.eparticipation.backend.dto.project.ProjectRequest;
import com.eparticipation.backend.dto.project.ProjectResponse;
import com.eparticipation.backend.entity.Institution;
import com.eparticipation.backend.entity.Project;
import com.eparticipation.backend.entity.User;
import com.eparticipation.backend.enums.NotificationType;
import com.eparticipation.backend.enums.ProjectStatus;
import com.eparticipation.backend.exception.ResourceNotFoundException;
import com.eparticipation.backend.repository.InstitutionRepository;
import com.eparticipation.backend.repository.ProjectRepository;
import com.eparticipation.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final InstitutionRepository institutionRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public ProjectResponse createProject(ProjectRequest request, String currentUserEmail) {
        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé."));

        Institution institution = institutionRepository.findByUser(user)
                .orElseThrow(() -> new ResourceNotFoundException("Aucune institution associée à cet utilisateur."));

        Project project = Project.builder()
                .titre(request.getTitre())
                .description(request.getDescription())
                .type(request.getType())
                .status(request.getStatus() != null ? request.getStatus() : ProjectStatus.EN_COURS)
                .dateDebut(request.getDateDebut())
                .dateFin(request.getDateFin())
                .institution(institution)
                .deleted(false)
                .build();

        Project savedProject = projectRepository.save(project);

        // Auto Notification: notify all citizens about the new project
        notificationService.notifyAllCitizens(
                "Nouveau projet disponible : " + savedProject.getTitre(),
                NotificationType.PROJET
        );

        return mapToResponse(savedProject);
    }

    @Transactional
    public ProjectResponse updateProject(Long id, ProjectRequest request) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));

        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet a été supprimé.");
        }

        project.setTitre(request.getTitre());
        project.setDescription(request.getDescription());
        project.setType(request.getType());
        if (request.getStatus() != null) {
            project.setStatus(request.getStatus());
        }
        project.setDateDebut(request.getDateDebut());
        project.setDateFin(request.getDateFin());

        return mapToResponse(projectRepository.save(project));
    }

    @Transactional
    public void deleteProject(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));
        project.setDeleted(true);
        projectRepository.save(project);
    }

    public ProjectResponse getProjectById(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));
        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet a été supprimé.");
        }
        return mapToResponse(project);
    }

    public Project getProjectEntity(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));
        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet a été supprimé.");
        }
        return project;
    }

    public Page<ProjectResponse> getAllProjects(Pageable pageable) {
        return projectRepository.findAllByDeletedFalse(pageable)
                .map(this::mapToResponse);
    }

    private ProjectResponse mapToResponse(Project project) {
        return ProjectResponse.builder()
                .id(project.getId())
                .titre(project.getTitre())
                .description(project.getDescription())
                .type(project.getType())
                .status(project.getStatus())
                .dateDebut(project.getDateDebut())
                .dateFin(project.getDateFin())
                .institutionId(project.getInstitution().getId())
                .institutionNom(project.getInstitution().getNomInstitution())
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .build();
    }
}
