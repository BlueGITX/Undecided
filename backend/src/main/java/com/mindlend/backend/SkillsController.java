
package com.mindlend.backend;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/skills")
public class SkillsController {

    private final JdbcTemplate jdbcTemplate;

    public SkillsController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public List<Map<String, Object>> getSkills(
            @RequestParam(required = false) String search) {

        if (search != null && !search.isBlank()) {
            return jdbcTemplate.queryForList(
                """
                SELECT skill_id, skill_name, category
                FROM skills
                WHERE skill_name ILIKE ?
                ORDER BY skill_name
                """,
                "%" + search + "%"
            );
        }

        return jdbcTemplate.queryForList(
            """
            SELECT skill_id, skill_name, category
            FROM skills
            ORDER BY skill_id
            """
        );
    }
}
