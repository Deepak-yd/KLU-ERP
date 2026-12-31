package com.nexus.gateway;

import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class GatewayFallbackController {

    @Value("${app.gateway.delegate-auth:false}")
    private boolean delegatedAuth;

    @GetMapping("/")
    public Map<String, Object> gatewayStatus() {
        return Map.of(
                "service", "api-gateway",
                "status", "UP",
                "eurekaRouting", !delegatedAuth,
                "routingMode", delegatedAuth ? "hosted-backend" : "service-discovery",
                "timestamp", Instant.now().toString());
    }

    @RequestMapping("/fallback/{service}")
    public ResponseEntity<Map<String, Object>> fallback(@PathVariable String service) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "status", 503,
                "error", "Service Unavailable",
                "service", service,
                "message", "Circuit breaker open for " + service + ". Please retry shortly.",
                "timestamp", Instant.now().toString()
        ));
    }
}
