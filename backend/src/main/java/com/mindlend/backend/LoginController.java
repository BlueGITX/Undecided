
package com.mindlend.backend;

import java.security.Principal;
import java.util.Locale;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class LoginController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;

    public LoginController(
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository) {

        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
    }

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    // API 1: Obtain a CSRF token
    @GetMapping("/csrf")
    public Map<String, String> getCsrfToken(
            HttpServletRequest request) {

        CsrfToken csrfToken =
            (CsrfToken) request.getAttribute("_csrf");

        return Map.of(
            "headerName", csrfToken.getHeaderName(),
            "token", csrfToken.getToken()
        );
    }

    // API 2: Log in and create a session
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest loginRequest,
            HttpServletRequest request,
            HttpServletResponse response) {

        String email = loginRequest.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        try {
            Authentication authentication =
                authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken
                        .unauthenticated(
                            email,
                            loginRequest.password()
                        )
                );

            // Create a session and rotate its ID
            request.getSession(true);
            request.changeSessionId();

            // Save authentication for future requests
            SecurityContext context =
                SecurityContextHolder.createEmptyContext();

            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);

            securityContextRepository.saveContext(
                context,
                request,
                response
            );

            return ResponseEntity.ok(
                Map.of(
                    "message", "Login successful",
                    "email", authentication.getName()
                )
            );

        } catch (AuthenticationException e) {
            return ResponseEntity.status(
                HttpStatus.UNAUTHORIZED
            ).body(
                Map.of(
                    "error", "Invalid email or password"
                )
            );
        }
    }

    // API 3: Check the current logged-in user
    @GetMapping("/me")
    public ResponseEntity<?> currentUser(
            Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(
                HttpStatus.UNAUTHORIZED
            ).body(
                Map.of("error", "Not logged in")
            );
        }

        return ResponseEntity.ok(
            Map.of(
                "authenticated", true,
                "email", principal.getName()
            )
        );
    }
}
