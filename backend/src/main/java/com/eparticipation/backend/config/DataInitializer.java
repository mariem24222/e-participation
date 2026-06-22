package com.eparticipation.backend.config;

import com.eparticipation.backend.entity.User;
import com.eparticipation.backend.enums.Role;
import com.eparticipation.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        String adminEmail = "admin@eparticipation.com";

        if (!userRepository.existsByEmailIgnoreCase(adminEmail)) {
            User admin = User.builder()
                    .nom("Administrateur")
                    .email(adminEmail)
                    .password(passwordEncoder.encode("admin88222"))
                    .role(Role.ADMIN)
                    .build();

            userRepository.save(admin);
            log.info("✅ Compte admin créé avec succès : {}", adminEmail);
        } else {
            // Mettre à jour le mot de passe existant pour s'assurer qu'il est hashé avec BCrypt
            userRepository.findByEmailIgnoreCase(adminEmail).ifPresent(existingAdmin -> {
                // Vérifier si le mot de passe est déjà hashé (les hashes BCrypt commencent par $2a$, $2b$ ou $2y$)
                if (!existingAdmin.getPassword().startsWith("$2")) {
                    existingAdmin.setPassword(passwordEncoder.encode(existingAdmin.getPassword()));
                    userRepository.save(existingAdmin);
                    log.info("✅ Mot de passe admin re-hashé avec BCrypt pour : {}", adminEmail);
                } else {
                    log.info("ℹ️ Compte admin existe déjà avec un mot de passe BCrypt valide : {}", adminEmail);
                }
            });
        }
    }
}
