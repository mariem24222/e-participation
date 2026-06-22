package com.eparticipation.backend.repository;

import com.eparticipation.backend.entity.Commentaire;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CommentaireRepository extends JpaRepository<Commentaire, Long> {
    Page<Commentaire> findByProjectId(Long projectId, Pageable pageable);
}
