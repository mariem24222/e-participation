package com.eparticipation.backend.repository;

import com.eparticipation.backend.entity.Institution;
import com.eparticipation.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InstitutionRepository extends JpaRepository<Institution, Long> {
    Optional<Institution> findByUser(User user);
}
