package com.nexus.eureka;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

@SpringBootApplication
@EnableEurekaServer
public class EurekaServerApplication {
    // Free cloud web services have a public listener. Never expose registry
    // reads or registration writes without authentication.
    @Bean
    FilterRegistrationBean<OncePerRequestFilter> registryAuthentication(
            @Value("${REGISTRY_AUTH_REQUIRED:false}") boolean required,
            @Value("${REGISTRY_PASSWORD:}") String password) {
        if (required && password.length() < 32) {
            throw new IllegalStateException("A strong registry password is required");
        }
        byte[] expected = ("Basic " + Base64.getEncoder().encodeToString(
                ("registry:" + password).getBytes(StandardCharsets.UTF_8)))
                .getBytes(StandardCharsets.UTF_8);
        var filter = new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                            FilterChain chain) throws ServletException, IOException {
                if (!required || ("GET".equals(request.getMethod()) &&
                        "/actuator/health".equals(request.getRequestURI()))) {
                    chain.doFilter(request, response);
                    return;
                }
                String supplied = request.getHeader("Authorization");
                if (supplied == null || !MessageDigest.isEqual(
                        supplied.getBytes(StandardCharsets.UTF_8), expected)) {
                    response.setHeader("WWW-Authenticate", "Basic realm=\"ERP Registry\"");
                    response.setHeader("Cache-Control", "no-store");
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    return;
                }
                // Prevent cross-origin browser writes with cached Basic credentials.
                if (!"GET".equals(request.getMethod()) && !"HEAD".equals(request.getMethod())
                        && request.getHeader("Origin") != null) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    return;
                }
                chain.doFilter(request, response);
            }
        };
        var registration = new FilterRegistrationBean<OncePerRequestFilter>(filter);
        registration.setOrder(Integer.MIN_VALUE);
        registration.addUrlPatterns("/*");
        return registration;
    }

    public static void main(String[] args) {
        SpringApplication.run(EurekaServerApplication.class, args);
    }
}
