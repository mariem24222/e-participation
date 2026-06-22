package com.eparticipation.backend.controller.participation;

import com.eparticipation.backend.dto.commentaire.CommentaireRequest;
import com.eparticipation.backend.dto.commentaire.CommentaireResponse;
import com.eparticipation.backend.service.participation.CommentaireService;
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
@RequestMapping("/api/commentaires")
@RequiredArgsConstructor
public class CommentaireController {

    private final CommentaireService commentaireService;

    @GetMapping
    public ResponseEntity<Page<CommentaireResponse>> getAllCommentaires(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<CommentaireResponse> response = commentaireService.getAllCommentaires(pageable);
        return ResponseEntity.ok(response);
    }

    @PostMapping
    @PreAuthorize("hasRole('CITOYEN')")
    public ResponseEntity<CommentaireResponse> addCommentaire(
            @Valid @RequestBody CommentaireRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        CommentaireResponse response = commentaireService.addCommentaire(request, userDetails.getUsername());
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('CITOYEN', 'ADMIN')")
    public ResponseEntity<Void> deleteCommentaire(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        commentaireService.deleteCommentaire(id, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<Page<CommentaireResponse>> getCommentairesByProject(
            @PathVariable Long projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<CommentaireResponse> response = commentaireService.getCommentairesByProject(projectId, pageable);
        return ResponseEntity.ok(response);
    }
}
