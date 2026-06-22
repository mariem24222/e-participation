package com.eparticipation.backend.entity;

import com.eparticipation.backend.enums.ProjectStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Project extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String titre;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String type;

    @Enumerated(EnumType.STRING)
    private ProjectStatus status;

    private LocalDate dateDebut;

    private LocalDate dateFin;

    @Builder.Default
    private Boolean deleted = false;

    @ManyToOne
    private Institution institution;
}