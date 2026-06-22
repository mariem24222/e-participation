package com.eparticipation.backend.repository;

import com.eparticipation.backend.entity.Evaluation;
import com.eparticipation.backend.entity.Project;
import com.eparticipation.backend.entity.Citoyen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EvaluationRepository extends JpaRepository<Evaluation, Long> {
    Optional<Evaluation> findByCitoyenAndProject(Citoyen citoyen, Project project);

    @Query("SELECT AVG(e.note) FROM Evaluation e WHERE e.project.id = :projectId")
    Double findAverageNoteByProjectId(@Param("projectId") Long projectId);
}
