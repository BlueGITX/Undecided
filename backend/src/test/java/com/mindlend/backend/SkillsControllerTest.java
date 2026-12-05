
package com.mindlend.backend;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class SkillsControllerTest {

    private JdbcTemplate jdbcTemplate;
    private SkillsController controller;

    @BeforeEach
    void setUp() {
        jdbcTemplate = mock(JdbcTemplate.class);
        controller = new SkillsController(jdbcTemplate);
    }

    @Test
    void allSkillsCanBeRetrieved() {
        Map<String, Object> skill = Map.of(
            "skill_id", 1L,
            "skill_name", "Python Programming",
            "category", "Technology"
        );

        when(jdbcTemplate.queryForList(
            anyString()
        )).thenReturn(List.of(skill));

        var result = controller.getSkills(null);

        assertEquals(List.of(skill), result);
        verify(jdbcTemplate).queryForList(anyString());
    }

    @Test
    void skillsCanBeSearchedByName() {
        Map<String, Object> skill = Map.of(
            "skill_id", 1L,
            "skill_name", "Python Programming",
            "category", "Technology"
        );

        when(jdbcTemplate.queryForList(
            anyString(),
            eq("%Python%")
        )).thenReturn(List.of(skill));

        var result = controller.getSkills("Python");

        assertEquals(List.of(skill), result);

        verify(jdbcTemplate).queryForList(
            argThat(sql -> sql.contains("ILIKE")),
            eq("%Python%")
        );
    }

    @Test
    void emptySearchReturnsAllSkills() {
        when(jdbcTemplate.queryForList(
            anyString()
        )).thenReturn(List.of());

        var result = controller.getSkills("");

        assertTrue(result.isEmpty());
        verify(jdbcTemplate).queryForList(anyString());
    }

    @Test
    void whitespaceSearchReturnsAllSkills() {
        when(jdbcTemplate.queryForList(
            anyString()
        )).thenReturn(List.of());

        var result = controller.getSkills("   ");

        assertTrue(result.isEmpty());
        verify(jdbcTemplate).queryForList(anyString());
    }
}
