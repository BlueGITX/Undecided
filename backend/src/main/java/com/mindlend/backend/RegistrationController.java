
package com.mindlend.backend;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class RegistrationController {

    private final JdbcTemplate jdbcTemplate;
    private final BCryptPasswordEncoder encoder =
            new BCryptPasswordEncoder();

    public RegistrationController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record RegisterRequest(
        @NotBlank @Size(max = 100) String fullName,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 8) String password
    ) {}

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(
            @Valid @RequestBody RegisterRequest request) {

        if (request.password().getBytes(
                StandardCharsets.UTF_8).length > 72) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Password is too long")
            );
        }

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        String passwordHash =
                encoder.encode(request.password());

        try {
            Long userId = jdbcTemplate.queryForObject(
                """
                INSERT INTO users
                    (full_name, email, password_hash)
                VALUES (?, ?, ?)
                RETURNING user_id
                """,
                Long.class,
                request.fullName().trim(),
                email,
                passwordHash
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of(
                        "message", "Registration successful",
                        "user_id", userId
                    ));

        } catch (DuplicateKeyException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                        "error", "Email already registered"
                    ));
        }
    }
}
