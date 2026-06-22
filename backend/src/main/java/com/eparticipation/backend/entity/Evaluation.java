package com.eparticipation.backend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Evaluation extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer note;

    @ManyToOne
    @JoinColumn(name = "id_citoyen")
    private Citoyen citoyen;

    @ManyToOne
    private Project project;
}
