package com.nexus.gateway;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.List;

/**
 * Validates incoming Bearer JWTs at the API Gateway perimeter and propagates
 * authenticated identity and RBAC scope headers downstream to microservices.
 */
@Component
public class JwtGatewayFilter implements GlobalFilter, Ordered {

    private static final List<String> PUBLIC_PATHS = List.of(
            "/api/auth/",
            "/api/finance/razorpay/webhook",
            "/actuator/",
            "/fallback/");

    @Value("${app.jwt.secret:nexus-erp-dev-default-jwt-secret-key-2026-32b}")
    private String jwtSecret;

    @Value("${app.gateway.delegate-auth:false}")
    private boolean delegateAuth;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        if (delegateAuth) {
            // The cloud gateway routes to the existing Spring Security backend.
            // Keep the caller's JWT; do not trust or forward client-supplied identity headers.
            ServerHttpRequest sanitized = request.mutate().headers(headers -> {
                for (String name : List.of("X-User-Id", "X-User-Role", "X-Data-Scope",
                        "X-Department-Id", "X-Service-Scope", "X-Duty-Tags")) {
                    headers.remove(name);
                }
            }).build();
            return chain.filter(exchange.mutate().request(sanitized).build());
        }
        if (request.getMethod() == HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }

        String path = request.getURI().getPath();
        if (path.equals("/") || PUBLIC_PATHS.stream().anyMatch(path::startsWith)) {
            return chain.filter(exchange);
        }

        String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        String token = authHeader.substring(7);
        try {
            Key key = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
            Claims claims = Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token).getBody();

            ServerHttpRequest mutated = request.mutate()
                    .header("X-User-Id", claims.getSubject() != null ? claims.getSubject() : "")
                    .header("X-User-Role", claims.get("role", String.class) != null ? claims.get("role", String.class) : "")
                    .header("X-Data-Scope", claims.get("dataScope", String.class) != null ? claims.get("dataScope", String.class) : "")
                    .header("X-Department-Id", claims.get("departmentId", String.class) != null ? claims.get("departmentId", String.class) : "")
                    .header("X-Service-Scope", claims.get("serviceScope", String.class) != null ? claims.get("serviceScope", String.class) : "")
                    .header("X-Duty-Tags", claims.get("dutyTags", String.class) != null ? claims.get("dutyTags", String.class) : "")
                    .build();

            return chain.filter(exchange.mutate().request(mutated).build());
        } catch (Exception ex) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }
    }

    @Override
    public int getOrder() {
        return -10;
    }
}
