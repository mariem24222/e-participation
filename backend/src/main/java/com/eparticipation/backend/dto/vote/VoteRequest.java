package com.eparticipation.backend.dto.vote;

import com.eparticipation.backend.enums.VoteType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class VoteRequest {

    @NotNull(message = "L'ID du projet est obligatoire")
    private Long projectId;

    @NotNull(message = "La valeur du vote (OUI/NON) est obligatoire")
    private VoteType voteValue;
}
