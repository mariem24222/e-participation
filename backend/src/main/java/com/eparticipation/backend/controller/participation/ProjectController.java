package com.eparticipation.backend.controller.participation;

import com.eparticipation.backend.dto.project.ProjectRequest;
import com.eparticipation.backend.dto.project.ProjectResponse;
import com.eparticipation.backend.dto.statistics.ProjectStatisticsResponse;
import com.eparticipation.backend.enums.VoteType;
import com.eparticipation.backend.repository.VoteRepository;
import com.eparticipation.backend.service.participation.EvaluationService;
import com.eparticipation.backend.service.participation.ProjectService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;
    private final VoteRepository voteRepository;
    private final EvaluationService evaluationService;

    @GetMapping
    public ResponseEntity<Page<ProjectResponse>> getAllProjects(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<ProjectResponse> projects = projectService.getAllProjects(pageable);
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectResponse> getProjectById(@PathVariable Long id) {
        ProjectResponse project = projectService.getProjectById(id);
        return ResponseEntity.ok(project);
    }

    @PostMapping
    @PreAuthorize("hasRole('INSTITUTION')")
    public ResponseEntity<ProjectResponse> createProject(
            @Valid @RequestBody ProjectRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        ProjectResponse project = projectService.createProject(request, userDetails.getUsername());
        return new ResponseEntity<>(project, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('INSTITUTION', 'ADMIN')")
    public ResponseEntity<ProjectResponse> updateProject(
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequest request
    ) {
        ProjectResponse project = projectService.updateProject(id, request);
        return ResponseEntity.ok(project);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('INSTITUTION', 'ADMIN')")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id) {
        projectService.deleteProject(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/statistics")
    public ResponseEntity<ProjectStatisticsResponse> getProjectStatistics(@PathVariable Long id) {
        // Enforce project existence check
        projectService.getProjectById(id);

        long yesVotes = voteRepository.countByProjectIdAndVoteValue(id, VoteType.OUI);
        long noVotes = voteRepository.countByProjectIdAndVoteValue(id, VoteType.NON);
        Double avgRating = evaluationService.getAverageRating(id);

        ProjectStatisticsResponse stats = ProjectStatisticsResponse.builder()
                .projectId(id)
                .yesVotes(yesVotes)
                .noVotes(noVotes)
                .averageRating(avgRating)
                .build();

        return ResponseEntity.ok(stats);
    }
}
