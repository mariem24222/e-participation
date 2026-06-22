package com.eparticipation.backend.entity;

import com.eparticipation.backend.enums.VoteType;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vote extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private VoteType voteValue;

    @ManyToOne
    @JoinColumn(name = "id_citoyen")
    private Citoyen citoyen;

    @ManyToOne
    private Project project;
}