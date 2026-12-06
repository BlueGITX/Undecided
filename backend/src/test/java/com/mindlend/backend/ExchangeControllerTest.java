
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class ExchangeControllerTest {

    private JdbcTemplate jdbcTemplate;
    private ExchangeController controller;

    private static final Principal LEARNER =
        () -> "learner@example.com";

    private static final Principal TEACHER =
        () -> "teacher@example.com";

    @BeforeEach
    void setUp() {
        jdbcTemplate = mock(JdbcTemplate.class);
        controller = new ExchangeController(jdbcTemplate);
    }

    // Simulate resolving an authenticated user.
    private void mockUser(Principal principal, Long userId) {
        when(jdbcTemplate.query(
            anyString(),
            org.mockito.ArgumentMatchers.<RowMapper<Long>>any(),
            eq(principal.getName())
        )).thenReturn(List.of(userId));
    }

    @Test
    void unauthenticatedUserCannotCreateExchange() {
        var request =
            new ExchangeController.ExchangeRequest(
                9L, 1L, "Teach me Python"
            );

        ResponseEntity<?> result =
            controller.createExchange(request, null);

        assertEquals(401, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    @Test
    void userCannotTeachThemselves() {
        mockUser(LEARNER, 8L);

        var request =
            new ExchangeController.ExchangeRequest(
                8L, 1L, "Teach me Python"
            );

        ResponseEntity<?> result =
            controller.createExchange(request, LEARNER);

        assertEquals(400, result.getStatusCode().value());
    }

    @Test
    void exchangeRequiresTeacherOfferingSkill() {
        mockUser(LEARNER, 8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(9L),
            eq(1L)
        )).thenReturn(false);

        var request =
            new ExchangeController.ExchangeRequest(
                9L, 1L, "Teach me Python"
            );

        ResponseEntity<?> result =
            controller.createExchange(request, LEARNER);

        assertEquals(400, result.getStatusCode().value());
    }

    @Test
    void authenticatedLearnerCanCreateExchange() {
        mockUser(LEARNER, 8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(9L),
            eq(1L)
        )).thenReturn(true);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Long.class),
            eq(8L),
            eq(9L),
            eq(1L),
            eq("Teach me Python")
        )).thenReturn(4L);

        var request =
            new ExchangeController.ExchangeRequest(
                9L, 1L, "Teach me Python"
            );

        ResponseEntity<?> result =
            controller.createExchange(request, LEARNER);

        assertEquals(201, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "message", "Exchange request created",
                "request_id", 4L,
                "status", "pending"
            ),
            result.getBody()
        );
    }

    @Test
    void unauthenticatedUserCannotListExchanges() {
        ResponseEntity<?> result =
            controller.getExchanges(null);

        assertEquals(401, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    @Test
    void exchangeListUsesAuthenticatedUserId() {
        mockUser(LEARNER, 8L);

        Map<String, Object> exchange = Map.of(
            "request_id", 4L,
            "learner_id", 8L,
            "teacher_id", 9L,
            "status", "accepted"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(8L),
            eq(8L)
        )).thenReturn(List.of(exchange));

        ResponseEntity<?> result =
            controller.getExchanges(LEARNER);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(List.of(exchange), result.getBody());

        verify(jdbcTemplate).queryForList(
            anyString(),
            eq(8L),
            eq(8L)
        );
    }

    @Test
    void assignedTeacherCanAcceptExchange() {
        mockUser(TEACHER, 9L);

        Map<String, Object> updated = Map.of(
            "request_id", 4L,
            "status", "accepted"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq("accepted"),
            eq(4L),
            eq(9L)
        )).thenReturn(List.of(updated));

        var request =
            new ExchangeController.StatusUpdateRequest(
                "accepted"
            );

        ResponseEntity<?> result =
            controller.updateExchangeStatus(
                4L, request, TEACHER
            );

        assertEquals(200, result.getStatusCode().value());
        assertEquals(updated, result.getBody());
    }

    @Test
    void learnerCannotAcceptOwnExchange() {
        mockUser(LEARNER, 8L);

        when(jdbcTemplate.queryForList(
            anyString(),
            eq("accepted"),
            eq(4L),
            eq(8L)
        )).thenReturn(List.of());

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(String.class),
            eq(4L),
            eq(8L)
        )).thenReturn(List.of());

        var request =
            new ExchangeController.StatusUpdateRequest(
                "accepted"
            );

        ResponseEntity<?> result =
            controller.updateExchangeStatus(
                4L, request, LEARNER
            );

        assertEquals(404, result.getStatusCode().value());
    }

    @Test
    void learnerCanCompleteAcceptedExchange() {
        mockUser(LEARNER, 8L);

        Map<String, Object> updated = Map.of(
            "request_id", 4L,
            "status", "completed"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(8L)
        )).thenReturn(List.of(updated));

        ResponseEntity<?> result =
            controller.completeExchange(4L, LEARNER);

        assertEquals(200, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "message", "Exchange completed successfully",
                "request_id", 4L,
                "status", "completed"
            ),
            result.getBody()
        );
    }

    @Test
    void teacherCannotCompleteLearnersExchange() {
        mockUser(TEACHER, 9L);

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(9L)
        )).thenReturn(List.of());

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(String.class),
            eq(4L),
            eq(9L)
        )).thenReturn(List.of());

        ResponseEntity<?> result =
            controller.completeExchange(4L, TEACHER);

        assertEquals(404, result.getStatusCode().value());
    }

    @Test
    void completedExchangeCannotBeCompletedAgain() {
        mockUser(LEARNER, 8L);

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(8L)
        )).thenReturn(List.of());

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(String.class),
            eq(4L),
            eq(8L)
        )).thenReturn(List.of("completed"));

        ResponseEntity<?> result =
            controller.completeExchange(4L, LEARNER);

        assertEquals(409, result.getStatusCode().value());
    }
}
