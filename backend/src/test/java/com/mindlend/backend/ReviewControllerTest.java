
package com.mindlend.backend;

import java.security.Principal;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class ReviewControllerTest {

    private JdbcTemplate jdbcTemplate;
    private ReviewController controller;

    private static final Principal LEARNER =
        () -> "learner@example.com";

    private static final Principal TEACHER =
        () -> "teacher@example.com";

    private static final Principal OUTSIDER =
        () -> "outsider@example.com";

    @BeforeEach
    void setUp() {
        jdbcTemplate = mock(JdbcTemplate.class);
        controller = new ReviewController(jdbcTemplate);
    }

    private void mockUser(Principal principal, Long userId) {
        when(jdbcTemplate.query(
            anyString(),
            org.mockito.ArgumentMatchers.<RowMapper<Long>>any(),
            eq(principal.getName())
        )).thenReturn(List.of(userId));
    }

    private void mockCompletedExchange(Long userId) {
        Map<String, Object> exchange = Map.of(
            "learner_id", 8L,
            "teacher_id", 9L
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(userId),
            eq(userId)
        )).thenReturn(List.of(exchange));
    }

    // TEST 1: Invalid reviewee ID
    @Test
    void invalidRevieweeIdIsRejected() {
        ResponseEntity<?> result =
            controller.getReviews(-1L);

        assertEquals(400, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 2: Retrieve user reviews
    @Test
    void userReviewsCanBeRetrieved() {
        Map<String, Object> review = Map.of(
            "review_id", 4L,
            "request_id", 4L,
            "reviewer_id", 8L,
            "reviewee_id", 9L,
            "rating", 5,
            "comment", "Great teacher!"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(9L)
        )).thenReturn(List.of(review));

        ResponseEntity<?> result =
            controller.getReviews(9L);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(List.of(review), result.getBody());
    }

    // TEST 3: Invalid rating user ID
    @Test
    void invalidRatingUserIdIsRejected() {
        ResponseEntity<?> result =
            controller.getRating(-1L);

        assertEquals(400, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 4: Average rating is retrieved
    @Test
    void averageRatingCanBeRetrieved() {
        Map<String, Object> rating = Map.of(
            "average_rating", new BigDecimal("4.50"),
            "review_count", 2L
        );

        when(jdbcTemplate.queryForMap(
            anyString(),
            eq(9L)
        )).thenReturn(rating);

        ResponseEntity<?> result =
            controller.getRating(9L);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(rating, result.getBody());
    }

    // TEST 5: User with no reviews
    @Test
    void userWithNoReviewsHasZeroRating() {
        Map<String, Object> rating = Map.of(
            "average_rating", BigDecimal.ZERO,
            "review_count", 0L
        );

        when(jdbcTemplate.queryForMap(
            anyString(),
            eq(9L)
        )).thenReturn(rating);

        ResponseEntity<?> result =
            controller.getRating(9L);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(rating, result.getBody());
    }

    // TEST 6: Unauthenticated review submission
    @Test
    void unauthenticatedUserCannotSubmitReview() {
        var request =
            new ReviewController.ReviewRequest(
                4L, 5, "Great teacher!"
            );

        ResponseEntity<?> result =
            controller.createReview(request, null);

        assertEquals(401, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 7: Outsider cannot review an exchange
    @Test
    void outsiderCannotReviewExchange() {
        mockUser(OUTSIDER, 10L);

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(10L),
            eq(10L)
        )).thenReturn(List.of());

        var request =
            new ReviewController.ReviewRequest(
                4L, 5, "Unauthorized review"
            );

        ResponseEntity<?> result =
            controller.createReview(request, OUTSIDER);

        assertEquals(403, result.getStatusCode().value());
    }

    // TEST 8: Ineligible exchange cannot be reviewed
    @Test
    void incompleteExchangeCannotBeReviewed() {
        mockUser(LEARNER, 8L);

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(8L),
            eq(8L)
        )).thenReturn(List.of());

        var request =
            new ReviewController.ReviewRequest(
                4L, 5, "Great lesson"
            );

        ResponseEntity<?> result =
            controller.createReview(request, LEARNER);

        assertEquals(403, result.getStatusCode().value());
    }

    // TEST 9: Duplicate reviews are rejected
    @Test
    void duplicateReviewIsRejected() {
        mockUser(LEARNER, 8L);
        mockCompletedExchange(8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(4L),
            eq(8L)
        )).thenReturn(true);

        var request =
            new ReviewController.ReviewRequest(
                4L, 5, "Second review"
            );

        ResponseEntity<?> result =
            controller.createReview(request, LEARNER);

        assertEquals(409, result.getStatusCode().value());
    }

    // TEST 10: Learner reviews teacher successfully
    @Test
    void learnerCanReviewTeacher() {
        mockUser(LEARNER, 8L);
        mockCompletedExchange(8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(4L),
            eq(8L)
        )).thenReturn(false);

        Map<String, Object> review = Map.of(
            "review_id", 4L,
            "request_id", 4L,
            "reviewer_id", 8L,
            "reviewee_id", 9L,
            "rating", 5,
            "comment", "Great Python lesson!"
        );

        when(jdbcTemplate.queryForMap(
            anyString(),
            eq(4L),
            eq(8L),
            eq(9L),
            eq(5),
            eq("Great Python lesson!")
        )).thenReturn(review);

        var request =
            new ReviewController.ReviewRequest(
                4L, 5, "Great Python lesson!"
            );

        ResponseEntity<?> result =
            controller.createReview(request, LEARNER);

        assertEquals(201, result.getStatusCode().value());
        assertEquals(review, result.getBody());
    }

    // TEST 11: Teacher can review learner
    @Test
    void teacherCanReviewLearner() {
        mockUser(TEACHER, 9L);
        mockCompletedExchange(9L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(4L),
            eq(9L)
        )).thenReturn(false);

        Map<String, Object> review = Map.of(
            "review_id", 5L,
            "request_id", 4L,
            "reviewer_id", 9L,
            "reviewee_id", 8L,
            "rating", 5,
            "comment", "Excellent learner!"
        );

        when(jdbcTemplate.queryForMap(
            anyString(),
            eq(4L),
            eq(9L),
            eq(8L),
            eq(5),
            eq("Excellent learner!")
        )).thenReturn(review);

        var request =
            new ReviewController.ReviewRequest(
                4L, 5, "Excellent learner!"
            );

        ResponseEntity<?> result =
            controller.createReview(request, TEACHER);

        assertEquals(201, result.getStatusCode().value());
        assertEquals(review, result.getBody());
    }

    // TEST 12: Database constraint errors
    @Test
    void databaseErrorIsHandled() {
        mockUser(LEARNER, 8L);
        mockCompletedExchange(8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(4L),
            eq(8L)
        )).thenReturn(false);

        when(jdbcTemplate.queryForMap(
            anyString(),
            eq(4L),
            eq(8L),
            eq(9L),
            eq(5),
            eq("Test review")
        )).thenThrow(
            new DataIntegrityViolationException(
                "Database constraint violation"
            )
        );

        var request =
            new ReviewController.ReviewRequest(
                4L, 5, "Test review"
            );

        ResponseEntity<?> result =
            controller.createReview(request, LEARNER);

        assertEquals(409, result.getStatusCode().value());
    }
}
