
package com.mindlend.backend;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class LoginControllerTest {

    private AuthenticationManager authenticationManager;
    private SecurityContextRepository securityContextRepository;
    private LoginController controller;

    private HttpServletRequest request;
    private HttpServletResponse response;

    @BeforeEach
    void setUp() {
        authenticationManager =
            mock(AuthenticationManager.class);

        securityContextRepository =
            mock(SecurityContextRepository.class);

        request = mock(HttpServletRequest.class);
        response = mock(HttpServletResponse.class);

        controller = new LoginController(
            authenticationManager,
            securityContextRepository
        );
    }

    @AfterEach
    void cleanUp() {
        SecurityContextHolder.clearContext();
    }

    // TEST 1: CSRF token can be retrieved
    @Test
    void csrfTokenCanBeRetrieved() {
        CsrfToken csrf = mock(CsrfToken.class);

        when(request.getAttribute("_csrf"))
            .thenReturn(csrf);

        when(csrf.getHeaderName())
            .thenReturn("X-CSRF-TOKEN");

        when(csrf.getToken())
            .thenReturn("test-token");

        Map<String, String> result =
            controller.getCsrfToken(request);

        assertEquals(
            "X-CSRF-TOKEN",
            result.get("headerName")
        );

        assertEquals(
            "test-token",
            result.get("token")
        );
    }

    // TEST 2: Valid credentials allow login
    @Test
    void validCredentialsAllowLogin() {
        Authentication authenticated =
            UsernamePasswordAuthenticationToken.authenticated(
                "learner@example.com",
                null,
                List.of()
            );

        when(authenticationManager.authenticate(
            any(Authentication.class)
        )).thenReturn(authenticated);

        var loginRequest =
            new LoginController.LoginRequest(
                "learner@example.com",
                "testPassword123"
            );

        ResponseEntity<?> result = controller.login(
            loginRequest,
            request,
            response
        );

        assertEquals(200, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "message", "Login successful",
                "email", "learner@example.com"
            ),
            result.getBody()
        );

        verify(request).getSession(true);
        verify(request).changeSessionId();

        verify(securityContextRepository).saveContext(
            argThat(context ->
                context.getAuthentication() == authenticated
            ),
            same(request),
            same(response)
        );
    }

    // TEST 3: Email is normalized before authentication
    @Test
    void loginNormalizesEmail() {
        Authentication authenticated =
            UsernamePasswordAuthenticationToken.authenticated(
                "learner@example.com",
                null,
                List.of()
            );

        when(authenticationManager.authenticate(
            any(Authentication.class)
        )).thenReturn(authenticated);

        var loginRequest =
            new LoginController.LoginRequest(
                "  LEARNER@EXAMPLE.COM  ",
                "testPassword123"
            );

        ResponseEntity<?> result = controller.login(
            loginRequest,
            request,
            response
        );

        assertEquals(200, result.getStatusCode().value());

        verify(authenticationManager).authenticate(
            argThat(authentication ->
                authentication.getName().equals(
                    "learner@example.com"
                )
            )
        );
    }

    // TEST 4: Invalid credentials are rejected
    @Test
    void invalidCredentialsAreRejected() {
        when(authenticationManager.authenticate(
            any(Authentication.class)
        )).thenThrow(
            new BadCredentialsException(
                "Invalid credentials"
            )
        );

        var loginRequest =
            new LoginController.LoginRequest(
                "learner@example.com",
                "wrongPassword"
            );

        ResponseEntity<?> result = controller.login(
            loginRequest,
            request,
            response
        );

        assertEquals(401, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "error", "Invalid email or password"
            ),
            result.getBody()
        );

        verify(request, never()).changeSessionId();

        verifyNoInteractions(securityContextRepository);
    }

    // TEST 5: Unauthenticated users cannot view session
    @Test
    void unauthenticatedUserCannotViewCurrentSession() {
        ResponseEntity<?> result =
            controller.currentUser(null);

        assertEquals(401, result.getStatusCode().value());

        assertEquals(
            Map.of("error", "Not logged in"),
            result.getBody()
        );
    }

    // TEST 6: Authenticated user can view session
    @Test
    void authenticatedUserCanViewCurrentSession() {
        Principal principal =
            () -> "learner@example.com";

        ResponseEntity<?> result =
            controller.currentUser(principal);

        assertEquals(200, result.getStatusCode().value());

        assertEquals(
            Map.of(
                "authenticated", true,
                "email", "learner@example.com"
            ),
            result.getBody()
        );
    }
}
