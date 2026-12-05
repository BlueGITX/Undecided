
package com.mindlend.backend;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    // Configure access permissions for MindLend APIs
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository securityContextRepository
    ) throws Exception {

        http
            .securityContext(context ->
                context.securityContextRepository(
                    securityContextRepository
                )
            )

            .authorizeHttpRequests(auth -> auth

                // Public endpoints: no login required
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/health",
                    "/api/skills",
                    "/api/teachers",
                    "/api/users/{id}",
                    "/api/users/{id}/skills",
                    "/api/users/{id}/reviews",
                    "/api/users/{id}/rating",
                    "/api/auth/csrf"
                ).permitAll()

                // Public registration and login
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login"
                ).permitAll()

                // All other endpoints require authentication
                .anyRequest().authenticated()
            )

            // Keep CSRF protection enabled
            .csrf(Customizer.withDefaults())

            // Disable default HTML and Basic authentication
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)

            // Session-based logout
            .logout(logout -> logout
                .logoutUrl("/api/auth/logout")
                .logoutSuccessHandler(
                    (request, response, authentication) ->
                        response.setStatus(
                            HttpServletResponse.SC_NO_CONTENT
                        )
                )
            )

            // Return 401 when authentication is required
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(
                    (request, response, exception) ->
                        response.sendError(401)
                )
            );

        return http.build();
    }

    // Store authenticated users in HTTP sessions
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    // Secure password hashing
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Load registered users from Neon PostgreSQL
    @Bean
    public UserDetailsService userDetailsService(
            JdbcTemplate jdbcTemplate) {

        return email -> {

            String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

            List<Map<String, Object>> users =
                jdbcTemplate.queryForList(
                    """
                    SELECT email, password_hash
                    FROM users
                    WHERE LOWER(email) = ?
                    LIMIT 1
                    """,
                    normalizedEmail
                );

            if (users.isEmpty()) {
                throw new UsernameNotFoundException(
                    "User not found"
                );
            }

            Map<String, Object> user = users.get(0);

            return User.withUsername(
                        (String) user.get("email")
                    )
                    .password(
                        (String) user.get("password_hash")
                    )
                    .roles("USER")
                    .build();
        };
    }

    // Authenticate users using database passwords
    @Bean
    public AuthenticationManager authenticationManager(
            UserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder) {

        DaoAuthenticationProvider provider =
            new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return new ProviderManager(provider);
    }
}
