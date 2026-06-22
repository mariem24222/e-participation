package com.eparticipation.backend.service.auth;

import com.eparticipation.backend.dto.auth.InstitutionRegisterRequest;
import com.eparticipation.backend.dto.auth.LoginRequest;
import com.eparticipation.backend.dto.auth.LoginResponse;
import com.eparticipation.backend.dto.auth.RegisterRequest;
import com.eparticipation.backend.entity.Institution;
import com.eparticipation.backend.entity.User;
import com.eparticipation.backend.entity.Citoyen;
import com.eparticipation.backend.enums.Role;
import com.eparticipation.backend.exception.BadRequestException;
import com.eparticipation.backend.exception.UnauthorizedException;
import com.eparticipation.backend.repository.InstitutionRepository;
import com.eparticipation.backend.repository.UserRepository;
import com.eparticipation.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final com.eparticipation.backend.repository.CitoyenRepository citoyenRepository;
    private final InstitutionRepository institutionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final AuthenticationManager authenticationManager;

    // ═══════════════════════════════════════════════════════════
    // INSCRIPTION CITOYEN — rôle CITOYEN assigné automatiquement
    // ═══════════════════════════════════════════════════════════
    @Transactional
    public String register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("Cet email est déjà utilisé.");
        }

        User user = User.builder()
                .nom(request.getNom())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.CITOYEN) // Toujours CITOYEN à l'inscription publique
                .build();

        userRepository.save(user);
        com.eparticipation.backend.entity.Citoyen citoyen = com.eparticipation.backend.entity.Citoyen.builder()
                .nom(request.getNom())
                .prenom("")
                .email(email)
                .motdepasse(passwordEncoder.encode(request.getPassword()))
                .role(Role.CITOYEN)
                .build();
        citoyenRepository.save(citoyen);
        return "Inscription réussie. Bienvenue " + user.getNom() + " !";
    }

    // ═══════════════════════════════════════════════════════════
    // CRÉATION COMPTE INSTITUTION — réservée à l'ADMIN
    // ═══════════════════════════════════════════════════════════
    @Transactional
    public String registerInstitution(InstitutionRegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("Cet email est déjà utilisé.");
        }

        // Créer le compte utilisateur avec rôle INSTITUTION
        User user = User.builder()
                .nom(request.getNom())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.INSTITUTION)
                .build();

        user = userRepository.save(user);
        com.eparticipation.backend.entity.Citoyen citoyen = com.eparticipation.backend.entity.Citoyen.builder()
                .nom(request.getNom())
                .prenom("")
                .email(email)
                .motdepasse(passwordEncoder.encode(request.getPassword()))
                .role(Role.CITOYEN)
                .build();
        citoyenRepository.save(citoyen);

        // Créer automatiquement la fiche Institution liée au compte
        Institution institution = Institution.builder()
                .nomInstitution(request.getNomInstitution())
                .typeInstitution(request.getTypeInstitution())
                .description(request.getDescription())
                .user(user)
                .build();

        institutionRepository.save(institution);
        return "Compte institution créé avec succès pour : " + request.getNomInstitution();
    }

    // ═══════════════════════════════════════════════════════════
    // CONNEXION — retourne le token + redirection selon le rôle
    // ═══════════════════════════════════════════════════════════
    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            email,
                            request.getPassword()
                    )
            );
        } catch (Exception e) {
            throw new UnauthorizedException("Identifiants incorrects.");
        }

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("Utilisateur non trouvé."));

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails);

        // Déterminer la page de redirection selon le rôle
        String redirectTo = switch (user.getRole()) {
            case ADMIN       -> "/admin/dashboard";
            case INSTITUTION -> "/institution/dashboard";
            case CITOYEN     -> "/citizen/dashboard";
        };

        return LoginResponse.builder()
                .token(token)
                .id(user.getId())
                .entityId(resolveEntityId(user))
                .nom(user.getNom())
                .email(user.getEmail())
                .role(user.getRole())
                .redirectTo(redirectTo)
                .build();
    }

    public LoginResponse getCurrentProfile(String email) {
        User user = userRepository.findByEmailIgnoreCase(email.trim().toLowerCase())
                .orElseThrow(() -> new UnauthorizedException("Utilisateur non trouvé."));

        String redirectTo = switch (user.getRole()) {
            case ADMIN       -> "/admin/dashboard";
            case INSTITUTION -> "/institution/dashboard";
            case CITOYEN     -> "/citizen/dashboard";
        };

        return LoginResponse.builder()
                .id(user.getId())
                .entityId(resolveEntityId(user))
                .nom(user.getNom())
                .email(user.getEmail())
                .role(user.getRole())
                .redirectTo(redirectTo)
                .build();
    }

    private Long resolveEntityId(User user) {
        return switch (user.getRole()) {
            case CITOYEN -> citoyenRepository.findByEmail(user.getEmail())
                    .map(Citoyen::getId)
                    .orElseThrow(() -> new BadRequestException("Profil citoyen introuvable pour cet utilisateur."));
            case INSTITUTION -> institutionRepository.findByUser(user)
                    .map(Institution::getId)
                    .orElseThrow(() -> new BadRequestException("Profil institution introuvable pour cet utilisateur."));
            case ADMIN -> user.getId();
        };
    }
}
