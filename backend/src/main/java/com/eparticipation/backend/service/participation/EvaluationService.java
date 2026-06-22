package com.eparticipation.backend.service.participation;

import com.eparticipation.backend.dto.evaluation.EvaluationRequest;
import com.eparticipation.backend.dto.evaluation.EvaluationResponse;
import com.eparticipation.backend.entity.Evaluation;
import com.eparticipation.backend.entity.Project;
import com.eparticipation.backend.entity.Citoyen;
import com.eparticipation.backend.exception.ResourceNotFoundException;
import com.eparticipation.backend.repository.EvaluationRepository;
import com.eparticipation.backend.repository.ProjectRepository;
import com.eparticipation.backend.repository.CitoyenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class EvaluationService {

    private final EvaluationRepository evaluationRepository;
    private final ProjectRepository projectRepository;
    private final CitoyenRepository CitoyenRepository;

    @Transactional
    public EvaluationResponse evaluateProject(EvaluationRequest request, String email) {
        Citoyen citoyen = CitoyenRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Citoyen non trouvé."));

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));

        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet a été supprimé.");
        }

        // Upsert logic: if citizen already rated, update their note, otherwise create
        Optional<Evaluation> existingEvaluation = evaluationRepository.findByCitoyenAndProject(citoyen, project);
        Evaluation evaluation;
        if (existingEvaluation.isPresent()) {
            evaluation = existingEvaluation.get();
            evaluation.setNote(request.getNote());
        } else {
            evaluation = Evaluation.builder()
                    .note(request.getNote())
                    .citoyen(citoyen)
                    .project(project)
                    .build();
        }

        Evaluation savedEvaluation = evaluationRepository.save(evaluation);
        return mapToResponse(savedEvaluation);
    }

    public Double getAverageRating(Long projectId) {
        Double avg = evaluationRepository.findAverageNoteByProjectId(projectId);
        return avg != null ? Math.round(avg * 10.0) / 10.0 : 0.0;
    }

    public Page<EvaluationResponse> getAllEvaluations(Pageable pageable) {
        return evaluationRepository.findAll(pageable)
                .map(this::mapToResponse);
    }

    private EvaluationResponse mapToResponse(Evaluation evaluation) {
        return EvaluationResponse.builder()
                .id(evaluation.getId())
                .projectId(evaluation.getProject().getId())
                .citoyenId(evaluation.getCitoyen().getId())
                .citoyenNom(evaluation.getCitoyen().getNom())
                .note(evaluation.getNote())
                .build();
    }
}
