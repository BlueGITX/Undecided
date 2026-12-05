
package com.mindlend.backend;

import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exchanges")
public class ExchangeController {

    private final JdbcTemplate jdbcTemplate;

    public ExchangeController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Data required to create an exchange
    public record ExchangeRequest(
        @NotNull @Positive Long learnerId,
        @NotNull @Positive Long teacherId,
        @NotNull @Positive Long skillId,
        @Size(max = 2000) String requestMessage
    ) {}

    // Data required to update an exchange status
    public record StatusUpdateRequest(
        @NotBlank
        @Pattern(regexp = "accepted|rejected")
        String status
    ) {}

    // API 1: Create an exchange request
    @PostMapping
    public ResponseEntity<Map<String, Object>> createExchange(
            @Valid @RequestBody ExchangeRequest request) {

        if (request.learnerId().equals(request.teacherId())) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "You cannot teach yourself")
            );
        }

        Boolean canTeach = jdbcTemplate.queryForObject(
            """
            SELECT EXISTS (
                SELECT 1
                FROM user_skills
                WHERE user_id = ?
                  AND skill_id = ?
                  AND skill_type = 'teach'
            )
            """,
            Boolean.class,
            request.teacherId(),
            request.skillId()
        );

        if (!Boolean.TRUE.equals(canTeach)) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Teacher does not offer this skill")
            );
        }

        try {
            Long requestId = jdbcTemplate.queryForObject(
                """
                INSERT INTO exchange_requests
                    (learner_id, teacher_id, skill_id,
                     request_message)
                VALUES (?, ?, ?, ?)
                RETURNING request_id
                """,
                Long.class,
                request.learnerId(),
                request.teacherId(),
                request.skillId(),
                request.requestMessage()
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of(
                    "message", "Exchange request created",
                    "request_id", requestId,
                    "status", "pending"
                ));

        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Invalid exchange request")
            );
        }
    }

    // API 2: View a user's exchange requests
    @GetMapping
    public ResponseEntity<?> getExchanges(
            @RequestParam Long userId) {

        if (userId <= 0) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Invalid user ID")
            );
        }

        var exchanges = jdbcTemplate.queryForList(
            """
            SELECT request_id,
                   learner_id,
                   teacher_id,
                   skill_id,
                   status,
                   request_message,
                   created_at
            FROM exchange_requests
            WHERE learner_id = ? OR teacher_id = ?
            ORDER BY created_at DESC
            LIMIT 100
            """,
            userId,
            userId
        );

        return ResponseEntity.ok(exchanges);
    }

    // API 3: Accept or reject an exchange request
    // DEVELOPMENT ONLY: Add authentication before deployment
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateExchangeStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request) {

        if (id <= 0) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Invalid request ID")
            );
        }

        var updated = jdbcTemplate.queryForList(
            """
            UPDATE exchange_requests
            SET status = ?
            WHERE request_id = ?
              AND status = 'pending'
            RETURNING request_id, status
            """,
            request.status(),
            id
        );

        if (!updated.isEmpty()) {
            return ResponseEntity.ok(updated.get(0));
        }

        Long count = jdbcTemplate.queryForObject(
            """
            SELECT COUNT(*)
            FROM exchange_requests
            WHERE request_id = ?
            """,
            Long.class,
            id
        );

        if (count == null || count == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                    "error", "Exchange request not found"
                ));
        }

        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(Map.of(
                "error", "Only pending requests can be updated"
            ));
    }
}
