package com.eparticipation.backend.controller.participation;

import com.eparticipation.backend.dto.evaluation.EvaluationRequest;
import com.eparticipation.backend.dto.evaluation.EvaluationResponse;
import com.eparticipation.backend.service.participation.EvaluationService;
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

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/evaluations")
@RequiredArgsConstructor
public class EvaluationController {

    private final EvaluationService evaluationService;

    @GetMapping
    public ResponseEntity<Page<EvaluationResponse>> getAllEvaluations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(evaluationService.getAllEvaluations(pageable));
    }

    @PostMapping
    @PreAuthorize("hasRole('CITOYEN')")
    public ResponseEntity<EvaluationResponse> evaluateProject(
            @Valid @RequestBody EvaluationRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        EvaluationResponse response = evaluationService.evaluateProject(request, userDetails.getUsername());
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/project/{projectId}/average")
    public ResponseEntity<Map<String, Double>> getAverageRating(@PathVariable Long projectId) {
        Double avg = evaluationService.getAverageRating(projectId);
        Map<String, Double> response = new HashMap<>();
        response.put("average", avg);
        return ResponseEntity.ok(response);
    }
}
