
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exchanges/{requestId}/messages")
public class MessageController {

    private final JdbcTemplate jdbcTemplate;

    public MessageController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record SendMessageRequest(
        @NotBlank
        @Size(max = 2000)
        String messageText
    ) {}

    // Find the authenticated user by email
    private Long getUserId(Principal principal) {

        if (principal == null) {
            return null;
        }

        List<Long> users = jdbcTemplate.query(
            """
            SELECT user_id
            FROM users
            WHERE LOWER(email) = LOWER(?)
            """,
            (rs, rowNum) -> rs.getLong("user_id"),
            principal.getName()
        );

        return users.isEmpty() ? null : users.get(0);
    }

    // API 1: View messages for an exchange
    @GetMapping
    public ResponseEntity<?> getMessages(
            @PathVariable @Positive Long requestId,
            Principal principal) {

        Long userId = getUserId(principal);

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Authentication required"));
        }

        Boolean participant = jdbcTemplate.queryForObject(
            """
            SELECT EXISTS (
                SELECT 1
                FROM exchange_requests
                WHERE request_id = ?
                  AND (learner_id = ? OR teacher_id = ?)
            )
            """,
            Boolean.class,
            requestId, userId, userId
        );

        if (!Boolean.TRUE.equals(participant)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "Exchange not found"));
        }

        var messages = jdbcTemplate.queryForList(
            """
            SELECT message_id, sender_id, recipient_id,
                   request_id, message_text, sent_at, read_at
            FROM messages
            WHERE request_id = ?
            ORDER BY sent_at ASC, message_id ASC
            LIMIT 100
            """,
            requestId
        );

        return ResponseEntity.ok(messages);
    }

    // API 2: Send a message
    @PostMapping
    public ResponseEntity<?> sendMessage(
            @PathVariable @Positive Long requestId,
            @Valid @RequestBody SendMessageRequest request,
            Principal principal) {

        Long senderId = getUserId(principal);

        if (senderId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Authentication required"));
        }

        var exchanges = jdbcTemplate.queryForList(
            """
            SELECT learner_id, teacher_id, status
            FROM exchange_requests
            WHERE request_id = ?
              AND (learner_id = ? OR teacher_id = ?)
            """,
            requestId, senderId, senderId
        );

        if (exchanges.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "Exchange not found"));
        }

        var exchange = exchanges.get(0);

        if (!"accepted".equals(exchange.get("status"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                    "error", "Exchange must be accepted first"
                ));
        }

        Long learnerId =
            ((Number) exchange.get("learner_id")).longValue();

        Long teacherId =
            ((Number) exchange.get("teacher_id")).longValue();

        Long recipientId = senderId.equals(learnerId)
            ? teacherId : learnerId;

        var message = jdbcTemplate.queryForMap(
            """
            INSERT INTO messages
                (sender_id, recipient_id, request_id,
                 message_text, sent_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            RETURNING message_id, sender_id, recipient_id,
                      request_id, message_text, sent_at
            """,
            senderId,
            recipientId,
            requestId,
            request.messageText().trim()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(message);
    }
}
