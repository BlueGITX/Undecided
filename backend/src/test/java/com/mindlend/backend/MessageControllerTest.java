
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class MessageControllerTest {

    private JdbcTemplate jdbcTemplate;
    private MessageController controller;

    private static final Principal LEARNER =
        () -> "learner@example.com";

    private static final Principal TEACHER =
        () -> "teacher@example.com";

    private static final Principal OUTSIDER =
        () -> "outsider@example.com";

    @BeforeEach
    void setUp() {
        jdbcTemplate = mock(JdbcTemplate.class);
        controller = new MessageController(jdbcTemplate);
    }

    private void mockUser(Principal principal, Long userId) {
        when(jdbcTemplate.query(
            anyString(),
            org.mockito.ArgumentMatchers.<RowMapper<Long>>any(),
            eq(principal.getName())
        )).thenReturn(List.of(userId));
    }

    private void mockExchange(Long userId, String status) {
        Map<String, Object> exchange = Map.of(
            "learner_id", 8L,
            "teacher_id", 9L,
            "status", status
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(userId),
            eq(userId)
        )).thenReturn(List.of(exchange));
    }

    @Test
    void unauthenticatedUserCannotReadMessages() {
        ResponseEntity<?> result =
            controller.getMessages(4L, null);

        assertEquals(401, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    @Test
    void outsiderCannotReadMessages() {
        mockUser(OUTSIDER, 10L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(4L),
            eq(10L),
            eq(10L)
        )).thenReturn(false);

        ResponseEntity<?> result =
            controller.getMessages(4L, OUTSIDER);

        assertEquals(404, result.getStatusCode().value());

        verify(jdbcTemplate, never()).queryForList(
            anyString(), eq(4L)
        );
    }

    @Test
    void learnerCanReadExchangeMessages() {
        mockUser(LEARNER, 8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(4L),
            eq(8L),
            eq(8L)
        )).thenReturn(true);

        Map<String, Object> message = Map.of(
            "message_id", 4L,
            "sender_id", 9L,
            "recipient_id", 8L,
            "request_id", 4L,
            "message_text", "Hello!"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L)
        )).thenReturn(List.of(message));

        ResponseEntity<?> result =
            controller.getMessages(4L, LEARNER);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(List.of(message), result.getBody());
    }

    @Test
    void unauthenticatedUserCannotSendMessages() {
        var request =
            new MessageController.SendMessageRequest(
                "Hello!"
            );

        ResponseEntity<?> result =
            controller.sendMessage(4L, request, null);

        assertEquals(401, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    @Test
    void outsiderCannotSendMessages() {
        mockUser(OUTSIDER, 10L);

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(4L),
            eq(10L),
            eq(10L)
        )).thenReturn(List.of());

        var request =
            new MessageController.SendMessageRequest(
                "Unauthorized message"
            );

        ResponseEntity<?> result =
            controller.sendMessage(4L, request, OUTSIDER);

        assertEquals(404, result.getStatusCode().value());

        verify(jdbcTemplate, never()).queryForMap(
            anyString(), any(), any(), any(), any()
        );
    }

    @Test
    void pendingExchangeCannotReceiveMessages() {
        mockUser(LEARNER, 8L);
        mockExchange(8L, "pending");

        var request =
            new MessageController.SendMessageRequest(
                "Hello!"
            );

        ResponseEntity<?> result =
            controller.sendMessage(4L, request, LEARNER);

        assertEquals(409, result.getStatusCode().value());
    }

    @Test
    void teacherCanSendMessageToLearner() {
        mockUser(TEACHER, 9L);
        mockExchange(9L, "accepted");

        Map<String, Object> savedMessage = Map.of(
            "message_id", 4L,
            "sender_id", 9L,
            "recipient_id", 8L,
            "request_id", 4L,
            "message_text", "Python lesson confirmed"
        );

        when(jdbcTemplate.queryForMap(
            anyString(),
            eq(9L),
            eq(8L),
            eq(4L),
            eq("Python lesson confirmed")
        )).thenReturn(savedMessage);

        var request =
            new MessageController.SendMessageRequest(
                " Python lesson confirmed "
            );

        ResponseEntity<?> result =
            controller.sendMessage(4L, request, TEACHER);

        assertEquals(201, result.getStatusCode().value());
        assertEquals(savedMessage, result.getBody());
    }

    @Test
    void learnerCanSendMessageToTeacher() {
        mockUser(LEARNER, 8L);
        mockExchange(8L, "accepted");

        Map<String, Object> savedMessage = Map.of(
            "message_id", 5L,
            "sender_id", 8L,
            "recipient_id", 9L,
            "request_id", 4L,
            "message_text", "Thank you!"
        );

        when(jdbcTemplate.queryForMap(
            anyString(),
            eq(8L),
            eq(9L),
            eq(4L),
            eq("Thank you!")
        )).thenReturn(savedMessage);

        var request =
            new MessageController.SendMessageRequest(
                "Thank you!"
            );

        ResponseEntity<?> result =
            controller.sendMessage(4L, request, LEARNER);

        assertEquals(201, result.getStatusCode().value());
        assertEquals(savedMessage, result.getBody());
    }

    @Test
    void completedExchangeCannotReceiveNewMessages() {
        mockUser(LEARNER, 8L);
        mockExchange(8L, "completed");

        var request =
            new MessageController.SendMessageRequest(
                "Another message"
            );

        ResponseEntity<?> result =
            controller.sendMessage(4L, request, LEARNER);

        assertEquals(409, result.getStatusCode().value());
    }
}
