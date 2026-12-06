
package com.mindlend.backend;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT
)
class SecurityHttpIntegrationTest {

    @Value("${local.server.port}")
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private HttpClient client;

    private static final String TEST_EMAIL =
        "security-test@example.com";

    private static final String TEST_PASSWORD =
        "SecureTestPassword123";

    @BeforeEach
    void setUp() {

        CookieManager cookies = new CookieManager(
            null,
            CookiePolicy.ACCEPT_ALL
        );

        client = HttpClient.newBuilder()
            .cookieHandler(cookies)
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

        // H2 test database only - no Neon changes.
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS users (
                email VARCHAR(255) PRIMARY KEY,
                password_hash VARCHAR(255) NOT NULL
            )
            """);

        jdbcTemplate.update(
            "DELETE FROM users WHERE email = ?",
            TEST_EMAIL
        );

        jdbcTemplate.update(
            """
            INSERT INTO users (email, password_hash)
            VALUES (?, ?)
            """,
            TEST_EMAIL,
            passwordEncoder.encode(TEST_PASSWORD)
        );
    }

    private URI url(String path) {
        return URI.create(
            "http://localhost:" + port + path
        );
    }

    private HttpResponse<String> send(
            HttpRequest request) throws Exception {

        return client.send(
            request,
            HttpResponse.BodyHandlers.ofString()
        );
    }

    private HttpResponse<String> get(
            String path) throws Exception {

        return send(
            HttpRequest.newBuilder(url(path))
                .GET()
                .build()
        );
    }

    private HttpResponse<String> post(
            String path,
            String body,
            String csrfToken) throws Exception {

        HttpRequest.Builder builder =
            HttpRequest.newBuilder(url(path))
                .header("Content-Type", "application/json");

        if (csrfToken != null) {
            builder.header(
                "X-CSRF-TOKEN",
                csrfToken
            );
        }

        return send(
            builder.POST(
                HttpRequest.BodyPublishers.ofString(body)
            ).build()
        );
    }

    private String obtainCsrfToken() throws Exception {

        HttpResponse<String> response =
            get("/api/auth/csrf");

        assertEquals(200, response.statusCode());

        Matcher matcher = Pattern.compile(
            "\"token\"\\s*:\\s*\"([^\"]+)\""
        ).matcher(response.body());

        assertTrue(
            matcher.find(),
            "CSRF token missing from response"
        );

        return matcher.group(1);
    }

    // TEST 1: Public health endpoint
    @Test
    void healthEndpointIsPublic() throws Exception {

        HttpResponse<String> response =
            get("/api/health");

        assertEquals(200, response.statusCode());

        assertTrue(
            response.body().contains("\"ok\"")
        );
    }

    // TEST 2: Anonymous users cannot view exchanges
    @Test
    void unauthenticatedUsersCannotViewExchanges()
            throws Exception {

        HttpResponse<String> response =
            get("/api/exchanges");

        assertEquals(401, response.statusCode());
    }

    // TEST 3: Missing CSRF token blocks login
    @Test
    void loginWithoutCsrfTokenIsBlocked()
            throws Exception {

        String body = """
            {
                "email": "security-test@example.com",
                "password": "SecureTestPassword123"
            }
            """;

        HttpResponse<String> response =
            post("/api/auth/login", body, null);

        // This application's security entry point
        // may return 401 for an anonymous request.
        // Either rejection status is acceptable.
        assertTrue(
            List.of(401, 403).contains(
                response.statusCode()
            ),
            "Login without CSRF must be rejected"
        );

        // Verify that no login session was created.
        assertEquals(
            401,
            get("/api/auth/me").statusCode()
        );
    }

    // TEST 4: CSRF token does not replace authentication
    @Test
    void csrfTokenDoesNotReplaceAuthentication()
            throws Exception {

        String csrf = obtainCsrfToken();

        String reviewBody = """
            {
                "requestId": 4,
                "rating": 5,
                "comment": "Unauthorized review"
            }
            """;

        HttpResponse<String> response =
            post("/api/reviews", reviewBody, csrf);

        assertEquals(401, response.statusCode());
    }

    // TEST 5: CORS allows frontend port 8765
    @Test
    void frontendOrigin8765IsAllowed()
            throws Exception {

        HttpRequest request =
            HttpRequest.newBuilder(
                url("/api/auth/login")
            )
            .header(
                "Origin",
                "http://localhost:8765"
            )
            .header(
                "Access-Control-Request-Method",
                "POST"
            )
            .header(
                "Access-Control-Request-Headers",
                "content-type,x-csrf-token"
            )
            .method(
                "OPTIONS",
                HttpRequest.BodyPublishers.noBody()
            )
            .build();

        HttpResponse<String> response =
            send(request);

        assertEquals(200, response.statusCode());

        assertEquals(
            "http://localhost:8765",
            response.headers()
                .firstValue(
                    "Access-Control-Allow-Origin"
                )
                .orElse("")
        );

        assertEquals(
            "true",
            response.headers()
                .firstValue(
                    "Access-Control-Allow-Credentials"
                )
                .orElse("")
        );
    }

    // TEST 6: Unapproved origins are blocked
    @Test
    void unknownFrontendOriginIsBlocked()
            throws Exception {

        HttpRequest request =
            HttpRequest.newBuilder(
                url("/api/auth/login")
            )
            .header(
                "Origin",
                "https://unapproved.example"
            )
            .header(
                "Access-Control-Request-Method",
                "POST"
            )
            .method(
                "OPTIONS",
                HttpRequest.BodyPublishers.noBody()
            )
            .build();

        HttpResponse<String> response =
            send(request);

        assertEquals(403, response.statusCode());
    }

    // TEST 7: Incorrect password is rejected
    @Test
    void wrongPasswordIsRejected()
            throws Exception {

        String csrf = obtainCsrfToken();

        String body = """
            {
                "email": "security-test@example.com",
                "password": "WrongPassword123"
            }
            """;

        HttpResponse<String> response =
            post("/api/auth/login", body, csrf);

        assertEquals(401, response.statusCode());

        assertEquals(
            401,
            get("/api/auth/me").statusCode()
        );
    }

    // TEST 8: Login, session, and logout flow
    @Test
    void loginSessionAndLogoutWork()
            throws Exception {

        String csrf = obtainCsrfToken();

        String body = """
            {
                "email": "security-test@example.com",
                "password": "SecureTestPassword123"
            }
            """;

        HttpResponse<String> login =
            post("/api/auth/login", body, csrf);

        assertEquals(200, login.statusCode());

        // The session must persist after login.
        HttpResponse<String> currentUser =
            get("/api/auth/me");

        assertEquals(
            200,
            currentUser.statusCode()
        );

        assertTrue(
            currentUser.body().contains(TEST_EMAIL)
        );

        // Refresh CSRF after authentication.
        String logoutCsrf = obtainCsrfToken();

        HttpRequest logoutRequest =
            HttpRequest.newBuilder(
                url("/api/auth/logout")
            )
            .header(
                "X-CSRF-TOKEN",
                logoutCsrf
            )
            .POST(
                HttpRequest.BodyPublishers.noBody()
            )
            .build();

        HttpResponse<String> logout =
            send(logoutRequest);

        assertEquals(204, logout.statusCode());

        // The session should no longer be authenticated.
        HttpResponse<String> afterLogout =
            get("/api/auth/me");

        assertEquals(
            401,
            afterLogout.statusCode()
        );
    }
}
