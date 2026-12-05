
package com.mindlend.backend;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import org.mockito.ArgumentCaptor;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class RegistrationControllerTest {

    private JdbcTemplate jdbcTemplate;
    private RegistrationController controller;

    @BeforeEach
    void setUp() {
        jdbcTemplate = mock(JdbcTemplate.class);
        controller = new RegistrationController(jdbcTemplate);
    }

    // TEST 1: Valid registration creates an account
    @Test
    void validRegistrationCreatesAccount() {

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Long.class),
            eq("Test Learner"),
            eq("learner@example.com"),
            anyString()
        )).thenReturn(11L);

        var request =
            new RegistrationController.RegisterRequest(
                "Test Learner",
                "learner@example.com",
                "TestPassword123"
            );

        ResponseEntity<?> result =
            controller.register(request);

        assertEquals(201, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "message", "Registration successful",
                "user_id", 11L
            ),
            result.getBody()
        );
    }

    // TEST 2: Email is normalized and name is trimmed
    @Test
    void registrationNormalizesEmailAndName() {

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Long.class),
            eq("Test Learner"),
            eq("learner@example.com"),
            anyString()
        )).thenReturn(12L);

        var request =
            new RegistrationController.RegisterRequest(
                "  Test Learner  ",
                "  LEARNER@EXAMPLE.COM  ",
                "TestPassword123"
            );

        ResponseEntity<?> result =
            controller.register(request);

        assertEquals(201, result.getStatusCode().value());

        verify(jdbcTemplate).queryForObject(
            anyString(),
            eq(Long.class),
            eq("Test Learner"),
            eq("learner@example.com"),
            anyString()
        );
    }

    // TEST 3: Password must be hashed before storage
    @Test
    void passwordIsHashedBeforeStorage() {

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Long.class),
            eq("Test Learner"),
            eq("learner@example.com"),
            anyString()
        )).thenReturn(13L);

        var request =
            new RegistrationController.RegisterRequest(
                "Test Learner",
                "learner@example.com",
                "SecurePassword123"
            );

        controller.register(request);

        ArgumentCaptor<String> hashCaptor =
            ArgumentCaptor.forClass(String.class);

        verify(jdbcTemplate).queryForObject(
            anyString(),
            eq(Long.class),
            eq("Test Learner"),
            eq("learner@example.com"),
            hashCaptor.capture()
        );

        String storedHash = hashCaptor.getValue();

        assertNotEquals(
            "SecurePassword123",
            storedHash
        );

        assertTrue(
            new BCryptPasswordEncoder().matches(
                "SecurePassword123",
                storedHash
            )
        );
    }

    // TEST 4: Duplicate emails return HTTP 409
    @Test
    void duplicateEmailIsRejected() {

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Long.class),
            eq("Test Learner"),
            eq("learner@example.com"),
            anyString()
        )).thenThrow(
            new DuplicateKeyException(
                "Email already registered"
            )
        );

        var request =
            new RegistrationController.RegisterRequest(
                "Test Learner",
                "learner@example.com",
                "TestPassword123"
            );

        ResponseEntity<?> result =
            controller.register(request);

        assertEquals(409, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "error", "Email already registered"
            ),
            result.getBody()
        );
    }

    // TEST 5: Password longer than 72 bytes is rejected
    @Test
    void excessivelyLongPasswordIsRejected() {

        String longPassword = "a".repeat(73);

        var request =
            new RegistrationController.RegisterRequest(
                "Test Learner",
                "learner@example.com",
                longPassword
            );

        ResponseEntity<?> result =
            controller.register(request);

        assertEquals(400, result.getStatusCode().value());

        assertEquals(
            Map.of("error", "Password is too long"),
            result.getBody()
        );

        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 6: Multibyte passwords use byte length
    @Test
    void unicodePasswordOver72BytesIsRejected() {

        // 37 accented characters occupy 74 UTF-8 bytes
        String longPassword = "\u00e9".repeat(37);

        var request =
            new RegistrationController.RegisterRequest(
                "Test Learner",
                "learner@example.com",
                longPassword
            );

        ResponseEntity<?> result =
            controller.register(request);

        assertEquals(400, result.getStatusCode().value());

        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 7: Password of exactly 72 bytes is accepted
    @Test
    void passwordOfExactly72BytesIsAccepted() {

        String password = "P".repeat(72);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Long.class),
            eq("Test Learner"),
            eq("learner@example.com"),
            anyString()
        )).thenReturn(14L);

        var request =
            new RegistrationController.RegisterRequest(
                "Test Learner",
                "learner@example.com",
                password
            );

        ResponseEntity<?> result =
            controller.register(request);

        assertEquals(201, result.getStatusCode().value());
    }
}
