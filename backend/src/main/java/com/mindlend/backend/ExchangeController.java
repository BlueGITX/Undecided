
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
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
        @NotNull @Positive Long teacherId,
        @NotNull @Positive Long skillId,
        @Size(max = 2000) String requestMessage
    ) {}

    // Data required to accept or reject an exchange
    public record StatusUpdateRequest(
        @NotBlank
        @Pattern(regexp = "accepted|rejected")
        String status
    ) {}

    // Get the authenticated user's database ID
    private Long getCurrentUserId(Principal principal) {

        if (principal == null) {
            return null;
        }

        List<Long> users = jdbcTemplate.query(
            """
            SELECT user_id
            FROM users
            WHERE LOWER(email) = LOWER(?)
            LIMIT 1
            """,
            (rs, rowNum) -> rs.getLong("user_id"),
            principal.getName()
        );

        return users.isEmpty() ? null : users.get(0);
    }

    // API 1: Create an exchange request
    @PostMapping
    public ResponseEntity<?> createExchange(
            @Valid @RequestBody ExchangeRequest request,
            Principal principal) {

        Long learnerId = getCurrentUserId(principal);

        if (learnerId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                    "error", "Authentication required"
                ));
        }

        if (learnerId.equals(request.teacherId())) {
            return ResponseEntity.badRequest().body(
                Map.of(
                    "error", "You cannot teach yourself"
                ));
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
                Map.of(
                    "error", "Teacher does not offer this skill"
                ));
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
                learnerId,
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
                Map.of(
                    "error", "Invalid exchange request"
                ));
        }
    }

    // API 2: View the authenticated user's exchanges
    @GetMapping
    public ResponseEntity<?> getExchanges(
            Principal principal) {

        Long userId = getCurrentUserId(principal);

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                    "error", "Authentication required"
                ));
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
            WHERE learner_id = ?
               OR teacher_id = ?
            ORDER BY created_at DESC, request_id DESC
            LIMIT 100
            """,
            userId,
            userId
        );

        return ResponseEntity.ok(exchanges);
    }

    // API 3: Teacher accepts or rejects a pending exchange
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateExchangeStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request,
            Principal principal) {

        Long userId = getCurrentUserId(principal);

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                    "error", "Authentication required"
                ));
        }

        if (id == null || id <= 0) {
            return ResponseEntity.badRequest().body(
                Map.of(
                    "error", "Invalid exchange request ID"
                ));
        }

        var updated = jdbcTemplate.queryForList(
            """
            UPDATE exchange_requests
            SET status = ?
            WHERE request_id = ?
              AND teacher_id = ?
              AND status = 'pending'
            RETURNING request_id, status
            """,
            request.status(),
            id,
            userId
        );

        if (!updated.isEmpty()) {
            return ResponseEntity.ok(updated.get(0));
        }

        List<String> statuses = jdbcTemplate.queryForList(
            """
            SELECT status
            FROM exchange_requests
            WHERE request_id = ?
              AND teacher_id = ?
            """,
            String.class,
            id,
            userId
        );

        if (statuses.isEmpty()) {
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

    // API 4: Learner confirms exchange completion
    @PatchMapping("/{id}/complete")
    public ResponseEntity<?> completeExchange(
            @PathVariable Long id,
            Principal principal) {

        Long learnerId = getCurrentUserId(principal);

        if (learnerId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                    "error", "Authentication required"
                ));
        }

        if (id == null || id <= 0) {
            return ResponseEntity.badRequest().body(
                Map.of(
                    "error", "Invalid exchange request ID"
                ));
        }

        // Only the assigned learner can complete
        // an exchange that has been accepted.
        var updated = jdbcTemplate.queryForList(
            """
            UPDATE exchange_requests
            SET status = 'completed'
            WHERE request_id = ?
              AND learner_id = ?
              AND status = 'accepted'
            RETURNING request_id, status
            """,
            id,
            learnerId
        );

        if (!updated.isEmpty()) {
            return ResponseEntity.ok(
                Map.of(
                    "message", "Exchange completed successfully",
                    "request_id", id,
                    "status", "completed"
                )
            );
        }

        // Hide requests that don't belong to the learner
        List<String> statuses = jdbcTemplate.queryForList(
            """
            SELECT status
            FROM exchange_requests
            WHERE request_id = ?
              AND learner_id = ?
            """,
            String.class,
            id,
            learnerId
        );

        if (statuses.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                    "error", "Exchange request not found"
                ));
        }

        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(Map.of(
                "error",
                "Only accepted exchanges can be completed"
            ));
    }
}
