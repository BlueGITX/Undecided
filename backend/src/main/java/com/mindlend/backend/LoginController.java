
package com.mindlend.backend;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class LoginController {

    private final JdbcTemplate jdbcTemplate;
    private final BCryptPasswordEncoder encoder =
            new BCryptPasswordEncoder();

    public LoginController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> login(
            @Valid @RequestBody LoginRequest request) {

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        List<String> hashes = jdbcTemplate.queryForList(
            """
            SELECT password_hash
            FROM users
            WHERE email = ?
            LIMIT 1
            """,
            String.class,
            email
        );

        if (hashes.isEmpty() ||
                !encoder.matches(
                    request.password(),
                    hashes.get(0))) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                        "error", "Invalid email or password"
                    ));
        }

        return ResponseEntity.ok(Map.of(
            "message", "Credentials verified"
        ));
    }
}
