
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ReviewController {

    private final JdbcTemplate jdbcTemplate;

    public ReviewController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record ReviewRequest(
        @NotNull @Positive Long requestId,
        @NotNull @Min(1) @Max(5) Integer rating,
        @Size(max = 2000) String comment
    ) {}

    // API 1: View reviews received by a user
    @GetMapping("/users/{id}/reviews")
    public ResponseEntity<?> getReviews(
            @PathVariable Long id) {

        if (id <= 0) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Invalid user ID")
            );
        }

        var reviews = jdbcTemplate.queryForList(
            """
            SELECT review_id, request_id,
                   reviewer_id, reviewee_id,
                   rating, comment, created_at
            FROM reviews
            WHERE reviewee_id = ?
            ORDER BY created_at DESC, review_id DESC
            LIMIT 100
            """,
            id
        );

        return ResponseEntity.ok(reviews);
    }

    // API 2: Calculate a user's average rating
    @GetMapping("/users/{id}/rating")
    public ResponseEntity<?> getRating(
            @PathVariable Long id) {

        if (id <= 0) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Invalid user ID")
            );
        }

        var result = jdbcTemplate.queryForMap(
            """
            SELECT COALESCE(
                       ROUND(AVG(rating)::numeric, 2), 0
                   ) AS average_rating,
                   COUNT(*) AS review_count
            FROM reviews
            WHERE reviewee_id = ?
            """,
            id
        );

        return ResponseEntity.ok(result);
    }

    // Resolve the authenticated user from their email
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

    // API 3: Submit a review
    // Requires authenticated sessions to be configured
    @PostMapping("/reviews")
    public ResponseEntity<?> createReview(
            @Valid @RequestBody ReviewRequest request,
            Principal principal) {

        Long reviewerId = getUserId(principal);

        if (reviewerId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Authentication required"));
        }

        // Review only an exchange the user participated in
        var exchanges = jdbcTemplate.queryForList(
            """
            SELECT learner_id, teacher_id
            FROM exchange_requests
            WHERE request_id = ?
              AND status = 'completed'
              AND (learner_id = ? OR teacher_id = ?)
            """,
            request.requestId(),
            reviewerId,
            reviewerId
        );

        if (exchanges.isEmpty()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of(
                    "error", "Exchange is not eligible for review"
                ));
        }

        var exchange = exchanges.get(0);

        Long learnerId =
            ((Number) exchange.get("learner_id")).longValue();

        Long teacherId =
            ((Number) exchange.get("teacher_id")).longValue();

        Long revieweeId = reviewerId.equals(learnerId)
            ? teacherId : learnerId;

        // Prevent another review by the same user
        Boolean alreadyReviewed = jdbcTemplate.queryForObject(
            """
            SELECT EXISTS (
                SELECT 1
                FROM reviews
                WHERE request_id = ?
                  AND reviewer_id = ?
            )
            """,
            Boolean.class,
            request.requestId(),
            reviewerId
        );

        if (Boolean.TRUE.equals(alreadyReviewed)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "Already reviewed"));
        }

        try {
            var review = jdbcTemplate.queryForMap(
                """
                INSERT INTO reviews
                    (request_id, reviewer_id, reviewee_id,
                     rating, comment, created_at)
                VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                RETURNING review_id, request_id, reviewer_id,
                          reviewee_id, rating, comment, created_at
                """,
                request.requestId(),
                reviewerId,
                revieweeId,
                request.rating(),
                request.comment()
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                .body(review);

        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "Unable to create review"));
        }
    }
}
