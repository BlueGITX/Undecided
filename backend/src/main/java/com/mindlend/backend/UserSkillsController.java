
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class UserSkillsController {

    private final JdbcTemplate jdbcTemplate;

    public UserSkillsController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Data required to assign a skill
    public record AddSkillRequest(
        @NotNull @Positive Long skillId,

        @NotBlank
        @Pattern(regexp = "teach|learn")
        String skillType
    ) {}

    // Find the authenticated user's ID
    private Long getCurrentUserId(Principal principal) {

        if (principal == null) {
            return null;
        }

        List<Long> users = jdbcTemplate.query(
            """
            SELECT user_id
            FROM users
            WHERE LOWER(email) = LOWER(?)
            LIMIT 1
            """,
            (rs, rowNum) -> rs.getLong("user_id"),
            principal.getName()
        );

        return users.isEmpty() ? null : users.get(0);
    }

    // API 1: Add a skill to the current user's profile
    @PostMapping("/users/me/skills")
    public ResponseEntity<?> addSkill(
            @Valid @RequestBody AddSkillRequest request,
            Principal principal) {

        Long userId = getCurrentUserId(principal);

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                    "error", "Authentication required"
                ));
        }

        Boolean skillExists = jdbcTemplate.queryForObject(
            """
            SELECT EXISTS (
                SELECT 1
                FROM skills
                WHERE skill_id = ?
            )
            """,
            Boolean.class,
            request.skillId()
        );

        if (!Boolean.TRUE.equals(skillExists)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                    "error", "Skill not found"
                ));
        }

        try {
            jdbcTemplate.update(
                """
                INSERT INTO user_skills
                    (user_id, skill_id, skill_type)
                VALUES (?, ?, ?)
                """,
                userId,
                request.skillId(),
                request.skillType()
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of(
                    "message", "Skill added successfully",
                    "skill_id", request.skillId(),
                    "skill_type", request.skillType()
                ));

        } catch (DuplicateKeyException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                    "error", "Skill already added"
                ));

        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.badRequest()
                .body(Map.of(
                    "error", "Unable to add skill"
                ));
        }
    }

    // API 2: View a user's teaching and learning skills
    @GetMapping("/users/{id}/skills")
    public ResponseEntity<?> getUserSkills(
            @PathVariable Long id) {

        if (id <= 0) {
            return ResponseEntity.badRequest()
                .body(Map.of(
                    "error", "Invalid user ID"
                ));
        }

        Boolean userExists = jdbcTemplate.queryForObject(
            """
            SELECT EXISTS (
                SELECT 1
                FROM users
                WHERE user_id = ?
            )
            """,
            Boolean.class,
            id
        );

        if (!Boolean.TRUE.equals(userExists)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                    "error", "User not found"
                ));
        }

        var skills = jdbcTemplate.queryForList(
            """
            SELECT s.skill_id,
                   s.skill_name,
                   s.category,
                   us.skill_type
            FROM user_skills us
            JOIN skills s
                ON us.skill_id = s.skill_id
            WHERE us.user_id = ?
            ORDER BY s.skill_name, us.skill_type
            """,
            id
        );

        return ResponseEntity.ok(skills);
    }

    // API 3: Remove a teaching or learning skill
    @DeleteMapping("/users/me/skills/{skillId}")
    public ResponseEntity<?> removeSkill(
            @PathVariable Long skillId,
            @RequestParam String skillType,
            Principal principal) {

        Long userId = getCurrentUserId(principal);

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                    "error", "Authentication required"
                ));
        }

        if (skillId <= 0 ||
            !("teach".equals(skillType) ||
              "learn".equals(skillType))) {

            return ResponseEntity.badRequest()
                .body(Map.of(
                    "error", "Invalid skill or skill type"
                ));
        }

        int deleted = jdbcTemplate.update(
            """
            DELETE FROM user_skills
            WHERE user_id = ?
              AND skill_id = ?
              AND skill_type = ?
            """,
            userId,
            skillId,
            skillType
        );

        if (deleted == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                    "error", "Assigned skill not found"
                ));
        }

        return ResponseEntity.noContent().build();
    }

    // API 4: Find teachers offering a particular skill
    @GetMapping("/teachers")
    public ResponseEntity<?> findTeachers(
            @RequestParam Long skillId) {

        if (skillId <= 0) {
            return ResponseEntity.badRequest()
                .body(Map.of(
                    "error", "Invalid skill ID"
                ));
        }

        var teachers = jdbcTemplate.queryForList(
            """
            SELECT u.user_id,
                   u.full_name,
                   u.bio
            FROM users u
            JOIN user_skills us
                ON u.user_id = us.user_id
            WHERE us.skill_id = ?
              AND us.skill_type = 'teach'
            ORDER BY u.full_name, u.user_id
            LIMIT 100
            """,
            skillId
        );

        return ResponseEntity.ok(teachers);
    }
}
