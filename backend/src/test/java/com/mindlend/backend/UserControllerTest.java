
package com.mindlend.backend;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class UserControllerTest {

    private JdbcTemplate jdbcTemplate;
    private UserController controller;

    @BeforeEach
    void setUp() {
        jdbcTemplate = mock(JdbcTemplate.class);
        controller = new UserController(jdbcTemplate);
    }

    @Test
    void existingUserCanBeRetrieved() {
        Map<String, Object> user = Map.of(
            "user_id", 8L,
            "full_name", "Test Learner",
            "bio", "Learning Python"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(8L)
        )).thenReturn(List.of(user));

        ResponseEntity<Map<String, Object>> result =
            controller.getUser(8L);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(user, result.getBody());
    }

    @Test
    void nonexistentUserReturnsNotFound() {
        when(jdbcTemplate.queryForList(
            anyString(),
            eq(999L)
        )).thenReturn(List.of());

        ResponseEntity<Map<String, Object>> result =
            controller.getUser(999L);

        assertEquals(404, result.getStatusCode().value());
    }
}
