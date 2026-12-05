
package com.mindlend.backend;

import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class HealthControllerTest {

    @Test
    void healthEndpointReturnsHealthyStatus() {

        HealthController controller =
            new HealthController();

        Map<String, String> result = controller.health();

        assertEquals("ok", result.get("status"));
        assertEquals("MindLend", result.get("application"));
    }
}
