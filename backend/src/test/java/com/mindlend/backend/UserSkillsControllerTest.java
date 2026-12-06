
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class UserSkillsControllerTest {

    private JdbcTemplate jdbcTemplate;
    private UserSkillsController controller;

    private static final Principal LEARNER =
        () -> "learner@example.com";

    @BeforeEach
    void setUp() {
        jdbcTemplate = mock(JdbcTemplate.class);
        controller = new UserSkillsController(jdbcTemplate);
    }

    // Simulate resolving the authenticated user's ID.
    private void mockUser(Long userId) {
        when(jdbcTemplate.query(
            anyString(),
            org.mockito.ArgumentMatchers.<RowMapper<Long>>any(),
            eq(LEARNER.getName())
        )).thenReturn(List.of(userId));
    }

    // TEST 1: Unauthenticated users cannot add skills
    @Test
    void unauthenticatedUserCannotAddSkill() {

        var request =
            new UserSkillsController.AddSkillRequest(
                1L, "learn"
            );

        ResponseEntity<?> result =
            controller.addSkill(request, null);

        assertEquals(401, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 2: Nonexistent skills cannot be added
    @Test
    void cannotAddNonexistentSkill() {

        mockUser(8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(999L)
        )).thenReturn(false);

        var request =
            new UserSkillsController.AddSkillRequest(
                999L, "learn"
            );

        ResponseEntity<?> result =
            controller.addSkill(request, LEARNER);

        assertEquals(404, result.getStatusCode().value());
    }

    // TEST 3: Authenticated users can add learning skills
    @Test
    void authenticatedUserCanAddLearningSkill() {

        mockUser(8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(1L)
        )).thenReturn(true);

        when(jdbcTemplate.update(
            anyString(),
            eq(8L),
            eq(1L),
            eq("learn")
        )).thenReturn(1);

        var request =
            new UserSkillsController.AddSkillRequest(
                1L, "learn"
            );

        ResponseEntity<?> result =
            controller.addSkill(request, LEARNER);

        assertEquals(201, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "message", "Skill added successfully",
                "skill_id", 1L,
                "skill_type", "learn"
            ),
            result.getBody()
        );
    }

    // TEST 4: Duplicate skills are rejected
    @Test
    void duplicateSkillIsRejected() {

        mockUser(8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(1L)
        )).thenReturn(true);

        when(jdbcTemplate.update(
            anyString(),
            eq(8L),
            eq(1L),
            eq("teach")
        )).thenThrow(
            new DuplicateKeyException("Duplicate skill")
        );

        var request =
            new UserSkillsController.AddSkillRequest(
                1L, "teach"
            );

        ResponseEntity<?> result =
            controller.addSkill(request, LEARNER);

        assertEquals(409, result.getStatusCode().value());
    }

    // TEST 5: Database constraint errors are handled
    @Test
    void databaseErrorWhenAddingSkillIsHandled() {

        mockUser(8L);

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(1L)
        )).thenReturn(true);

        when(jdbcTemplate.update(
            anyString(),
            eq(8L),
            eq(1L),
            eq("learn")
        )).thenThrow(
            new DataIntegrityViolationException(
                "Invalid skill assignment"
            )
        );

        var request =
            new UserSkillsController.AddSkillRequest(
                1L, "learn"
            );

        ResponseEntity<?> result =
            controller.addSkill(request, LEARNER);

        assertEquals(400, result.getStatusCode().value());
    }

    // TEST 6: Invalid user IDs are rejected
    @Test
    void invalidUserIdIsRejected() {

        ResponseEntity<?> result =
            controller.getUserSkills(-1L);

        assertEquals(400, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 7: Missing users return HTTP 404
    @Test
    void nonexistentUserReturnsNotFound() {

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(999L)
        )).thenReturn(false);

        ResponseEntity<?> result =
            controller.getUserSkills(999L);

        assertEquals(404, result.getStatusCode().value());
    }

    // TEST 8: Existing user skills can be retrieved
    @Test
    void userSkillsCanBeRetrieved() {

        when(jdbcTemplate.queryForObject(
            anyString(),
            eq(Boolean.class),
            eq(8L)
        )).thenReturn(true);

        Map<String, Object> skill = Map.of(
            "skill_id", 1L,
            "skill_name", "Python Programming",
            "category", "Technology",
            "skill_type", "learn"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(8L)
        )).thenReturn(List.of(skill));

        ResponseEntity<?> result =
            controller.getUserSkills(8L);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(List.of(skill), result.getBody());
    }

    // TEST 9: Unauthenticated users cannot remove skills
    @Test
    void unauthenticatedUserCannotRemoveSkill() {

        ResponseEntity<?> result =
            controller.removeSkill(1L, "learn", null);

        assertEquals(401, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 10: Invalid skill types are rejected
    @Test
    void invalidSkillTypeCannotBeRemoved() {

        mockUser(8L);

        ResponseEntity<?> result =
            controller.removeSkill(1L, "invalid", LEARNER);

        assertEquals(400, result.getStatusCode().value());
    }

    // TEST 11: Users can remove their own skills
    @Test
    void authenticatedUserCanRemoveSkill() {

        mockUser(8L);

        when(jdbcTemplate.update(
            anyString(),
            eq(8L),
            eq(1L),
            eq("learn")
        )).thenReturn(1);

        ResponseEntity<?> result =
            controller.removeSkill(1L, "learn", LEARNER);

        assertEquals(204, result.getStatusCode().value());

        verify(jdbcTemplate).update(
            anyString(),
            eq(8L),
            eq(1L),
            eq("learn")
        );
    }

    // TEST 12: Missing skill assignments return HTTP 404
    @Test
    void removingUnassignedSkillReturnsNotFound() {

        mockUser(8L);

        when(jdbcTemplate.update(
            anyString(),
            eq(8L),
            eq(999L),
            eq("teach")
        )).thenReturn(0);

        ResponseEntity<?> result =
            controller.removeSkill(999L, "teach", LEARNER);

        assertEquals(404, result.getStatusCode().value());
    }

    // TEST 13: Invalid teacher searches are rejected
    @Test
    void invalidTeacherSearchIsRejected() {

        ResponseEntity<?> result =
            controller.findTeachers(-1L);

        assertEquals(400, result.getStatusCode().value());
        verifyNoInteractions(jdbcTemplate);
    }

    // TEST 14: Teachers can be found by skill
    @Test
    void teachersCanBeFoundBySkill() {

        Map<String, Object> teacher = Map.of(
            "user_id", 9L,
            "full_name", "MindLend Test Teacher",
            "bio", "I teach Python"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq(1L)
        )).thenReturn(List.of(teacher));

        ResponseEntity<?> result =
            controller.findTeachers(1L);

        assertEquals(200, result.getStatusCode().value());
        assertEquals(List.of(teacher), result.getBody());
    }
}
