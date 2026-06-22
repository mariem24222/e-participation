package com.eparticipation.backend.service.participation;

import com.eparticipation.backend.dto.vote.VoteRequest;
import com.eparticipation.backend.dto.vote.VoteResponse;
import com.eparticipation.backend.entity.Project;
import com.eparticipation.backend.entity.Citoyen;
import com.eparticipation.backend.entity.Vote;
import com.eparticipation.backend.exception.ResourceNotFoundException;
import com.eparticipation.backend.repository.ProjectRepository;
import com.eparticipation.backend.repository.CitoyenRepository;
import com.eparticipation.backend.repository.VoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class VoteService {

    private final VoteRepository voteRepository;
    private final ProjectRepository projectRepository;
    private final CitoyenRepository CitoyenRepository;

    @Transactional
    public VoteResponse castVote(VoteRequest request, String email) {
        Citoyen citoyen = CitoyenRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Citoyen non trouvé."));

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé."));

        if (project.getDeleted()) {
            throw new ResourceNotFoundException("Le projet a été supprimé.");
        }

        // Permettre de modifier son vote (comme en mode démo)
        Optional<Vote> existingVote = voteRepository.findByCitoyenAndProject(citoyen, project);
        Vote vote;
        if (existingVote.isPresent()) {
            vote = existingVote.get();
            vote.setVoteValue(request.getVoteValue());
        } else {
            vote = Vote.builder()
                    .voteValue(request.getVoteValue())
                    .citoyen(citoyen)
                    .project(project)
                    .build();
        }

        Vote savedVote = voteRepository.save(vote);
        return mapToResponse(savedVote);
    }

    public Page<VoteResponse> getAllVotes(Pageable pageable) {
        return voteRepository.findAll(pageable)
                .map(this::mapToResponse);
    }

    private VoteResponse mapToResponse(Vote vote) {
        return VoteResponse.builder()
                .id(vote.getId())
                .projectId(vote.getProject().getId())
                .citoyenId(vote.getCitoyen().getId())
                .citoyenNom(vote.getCitoyen().getNom())
                .voteValue(vote.getVoteValue())
                .build();
    }
}
