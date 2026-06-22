package com.eparticipation.backend.repository;

import com.eparticipation.backend.entity.Citoyen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CitoyenRepository extends JpaRepository<Citoyen, Long> {
    Optional<Citoyen> findByEmail(String email);
}
