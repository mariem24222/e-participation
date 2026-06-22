package com.eparticipation.backend.controller.participation;

import com.eparticipation.backend.dto.idea.IdeaRequest;
import com.eparticipation.backend.dto.idea.IdeaResponse;
import com.eparticipation.backend.service.participation.IdeaService;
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
@RequestMapping("/api/ideas")
@RequiredArgsConstructor
public class IdeaController {

    private final IdeaService ideaService;

    @PostMapping
    @PreAuthorize("hasRole('CITOYEN')")
    public ResponseEntity<IdeaResponse> createIdea(
            @Valid @RequestBody IdeaRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        IdeaResponse response = ideaService.createIdea(request, userDetails.getUsername());
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<Page<IdeaResponse>> getAllIdeas(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(ideaService.getAllIdeas(pageable));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<Page<IdeaResponse>> getIdeasByProject(
            @PathVariable Long projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(ideaService.getIdeasByProject(projectId, pageable));
    }

    @PutMapping("/{id}/validate")
    @PreAuthorize("hasAnyRole('INSTITUTION', 'ADMIN')")
    public ResponseEntity<IdeaResponse> validateIdea(@PathVariable Long id) {
        return ResponseEntity.ok(ideaService.validateIdea(id));
    }

    @PutMapping("/{id}/refuse")
    @PreAuthorize("hasAnyRole('INSTITUTION', 'ADMIN')")
    public ResponseEntity<IdeaResponse> refuseIdea(@PathVariable Long id) {
        return ResponseEntity.ok(ideaService.refuseIdea(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('CITOYEN', 'ADMIN')")
    public ResponseEntity<Void> deleteIdea(@PathVariable Long id) {
        ideaService.deleteIdea(id);
        return ResponseEntity.noContent().build();
    }
}
