package com.eparticipation.backend.service;

import com.eparticipation.backend.repository.IdeaRepository;
import com.eparticipation.backend.repository.InstitutionRepository;
import com.eparticipation.backend.repository.ProjectRepository;
import com.eparticipation.backend.repository.UserRepository;
import com.eparticipation.backend.repository.VoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final InstitutionRepository institutionRepository;
    private final ProjectRepository projectRepository;
    private final IdeaRepository ideaRepository;
    private final VoteRepository voteRepository;

    public Map<String, Long> getDashboardStats() {
        Map<String, Long> stats = new HashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("totalInstitutions", institutionRepository.count());
        stats.put("totalProjects", projectRepository.countByDeletedFalse());
        stats.put("totalIdeas", ideaRepository.countByDeletedFalse());
        stats.put("totalVotes", voteRepository.count());
        return stats;
    }
}
