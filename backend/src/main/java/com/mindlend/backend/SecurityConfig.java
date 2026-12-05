
package com.mindlend.backend;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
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

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    // Allow approved frontend origins to access the API.
    // The environment variable can override local development origins.
    @Bean
    public CorsConfigurationSource corsConfigurationSource(
        @Value("${MINDLEND_FRONTEND_ORIGINS:http://localhost:5500,http://127.0.0.1:5500,http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000}")
        String frontendOrigins
    ) {

        CorsConfiguration config = new CorsConfiguration();

        List<String> allowedOrigins = Arrays.stream(
                frontendOrigins.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isEmpty())
            .toList();

        config.setAllowedOrigins(allowedOrigins);

        config.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
            "Content-Type",
            "Accept",
            "X-CSRF-TOKEN",
            "X-XSRF-TOKEN"
        ));

        // Allow browser session cookies.
        config.setAllowCredentials(true);

        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);

        return source;
    }

    // Configure MindLend security.
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository securityContextRepository
    ) throws Exception {

        http
            // Enable CORS support.
            .cors(Customizer.withDefaults())

            // Persist authentication using HTTP sessions.
            .securityContext(context ->
                context.securityContextRepository(
                    securityContextRepository
                )
            )

            .authorizeHttpRequests(auth -> auth

                // Public GET endpoints.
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

                // Public registration and login.
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login"
                ).permitAll()

                // Other endpoints require authentication.
                .anyRequest().authenticated()
            )

            // Keep CSRF protection enabled.
            .csrf(Customizer.withDefaults())

            // Disable default HTML and Basic authentication.
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)

            // Session-based logout.
            .logout(logout -> logout
                .logoutUrl("/api/auth/logout")
                .logoutSuccessHandler(
                    (request, response, authentication) ->
                        response.setStatus(
                            HttpServletResponse.SC_NO_CONTENT
                        )
                )
            )

            // Unauthenticated API requests return HTTP 401.
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(
                    (request, response, exception) ->
                        response.sendError(401)
                )
            );

        return http.build();
    }

    // Store authenticated users in HTTP sessions.
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    // Secure password hashing.
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Load users from Neon PostgreSQL.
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

    // Verify credentials against stored password hashes.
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
