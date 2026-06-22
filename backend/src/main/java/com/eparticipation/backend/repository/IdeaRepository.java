package com.eparticipation.backend.repository;

import com.eparticipation.backend.entity.Idea;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface IdeaRepository extends JpaRepository<Idea, Long> {
    Page<Idea> findAllByDeletedFalse(Pageable pageable);
    Page<Idea> findByProjectIdAndDeletedFalse(Long projectId, Pageable pageable);
    long countByDeletedFalse();
}
