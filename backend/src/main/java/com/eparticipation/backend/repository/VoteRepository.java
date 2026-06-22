package com.eparticipation.backend.repository;

import com.eparticipation.backend.entity.Project;
import com.eparticipation.backend.entity.Citoyen;
import com.eparticipation.backend.entity.Vote;
import com.eparticipation.backend.enums.VoteType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface VoteRepository extends JpaRepository<Vote, Long> {
    Optional<Vote> findByCitoyenAndProject(Citoyen citoyen, Project project);
    long countByProjectIdAndVoteValue(Long projectId, VoteType voteValue);
    long countByProjectId(Long projectId);
}
