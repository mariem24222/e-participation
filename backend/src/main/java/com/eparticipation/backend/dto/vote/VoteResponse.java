package com.eparticipation.backend.dto.vote;

import com.eparticipation.backend.enums.VoteType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoteResponse {
    private Long id;
    private Long projectId;
    private Long citoyenId;
    private String citoyenNom;
    private VoteType voteValue;
}
