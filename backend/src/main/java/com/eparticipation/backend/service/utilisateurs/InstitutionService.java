package com.eparticipation.backend.service.utilisateurs;

import com.eparticipation.backend.entity.Institution;
import com.eparticipation.backend.entity.User;
import com.eparticipation.backend.exception.ResourceNotFoundException;
import com.eparticipation.backend.repository.InstitutionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class InstitutionService {

    private final InstitutionRepository institutionRepository;

    public Institution getInstitutionByUser(User user) {
        return institutionRepository.findByUser(user)
                .orElseThrow(() -> new ResourceNotFoundException("Institution non trouvée pour l'utilisateur : " + user.getNom()));
    }

    public Institution getInstitutionById(Long id) {
        return institutionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Institution non trouvée avec l'ID : " + id));
    }
}
