package com.nexus.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping({"/api/admin/eureka", "/api/services/registry"})
@CrossOrigin(origins = "*")
public class ServiceRegistryController {

    private static final List<ErpServiceRouteSpec> ERP_ROUTE_TOPOLOGY = List.of(
            new ErpServiceRouteSpec("auth-rbac-service", 8081, "/api/auth/**, /api/rbac/**, /api/admin/**", "Authentication, Packages, Users & Governance"),
            new ErpServiceRouteSpec("academic-exam-service", 8082, "/api/academic/**, /api/dashboard/**, /api/lms/**, /api/students/**", "Academics, Exams, Dashboard, LMS & Student Dossiers"),
            new ErpServiceRouteSpec("finance-hr-service", 8083, "/api/finance/**, /api/finance/razorpay/**, /api/admissions/**, /api/hr/**", "Fee Ledgers, Razorpay Gateway, Admissions & HR"),
            new ErpServiceRouteSpec("campus-klerp-service", 8084, "/api/services/**, /api/klerp/**, /api/profile/**", "Hostel Gate Passes, Library, No-Due & Profile"),
            new ErpServiceRouteSpec("workflow-outbox-service", 8085, "/api/workflows/**", "Multi-Stage Approvals & Domain Event Outbox")
    );

    @Autowired(required = false)
    private DiscoveryClient discoveryClient;

    @Value("${spring.application.name:nexus-backend}")
    private String applicationName;

    @Value("${server.port:5000}")
    private int serverPort;

    @Value("${eureka.client.enabled:false}")
    private boolean eurekaEnabled;

    @Value("${eureka.client.service-url.defaultZone:http://localhost:8761/eureka/}")
    private String eurekaDefaultZone;

    @Value("${app.gateway-url:http://localhost:8080}")
    private String gatewayUrl;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ServiceRegistrySummary getRegistryStatus() {
        String eurekaBaseUrl = publicBaseUrl(eurekaDefaultZone.replaceAll("/eureka/?$", ""));
        String publicGatewayUrl = publicBaseUrl(gatewayUrl);
        boolean eurekaReachable = probeHealth(eurekaBaseUrl);
        boolean gatewayReachable = probeHealth(publicGatewayUrl);

        List<RegisteredInstanceView> instances = new ArrayList<>();
        List<String> serviceIds = new ArrayList<>();
        if (discoveryClient != null) {
            try {
                serviceIds.addAll(discoveryClient.getServices());
                for (String serviceId : serviceIds) {
                    for (ServiceInstance inst : discoveryClient.getInstances(serviceId)) {
                        instances.add(new RegisteredInstanceView(
                                serviceId,
                                inst.getInstanceId(),
                                inst.getHost(),
                                inst.getPort(),
                                inst.getUri().toString(),
                                "UP"
                        ));
                    }
                }
            } catch (Exception ignored) {
                // Fallback gracefully when Eureka discovery client is inactive in offline unit runs
            }
        }

        if (instances.isEmpty() && !eurekaEnabled) {
            instances.add(new RegisteredInstanceView(
                    applicationName,
                    applicationName + ":" + serverPort,
                    "localhost",
                    serverPort,
                    "http://localhost:" + serverPort,
                    "UP"
            ));
        }

        return new ServiceRegistrySummary(
                applicationName,
                serverPort,
                eurekaEnabled,
                eurekaBaseUrl,
                eurekaReachable ? "UP" : "OFFLINE",
                publicGatewayUrl,
                gatewayReachable ? "UP" : "OFFLINE",
                Instant.now(),
                instances,
                ERP_ROUTE_TOPOLOGY
        );
    }

    // Eureka client URLs may contain Basic credentials; never return them to the UI.
    static String publicBaseUrl(String configured) {
        try {
            URI uri = URI.create(configured);
            return new URI(uri.getScheme(), null, uri.getHost(), uri.getPort(),
                    uri.getPath(), null, null).toString().replaceAll("/+$", "");
        } catch (Exception ex) {
            return "";
        }
    }

    private boolean probeHealth(String baseUrl) {
        if (baseUrl.isBlank()) return false;
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(baseUrl + "/actuator/health").openConnection();
            conn.setRequestMethod("GET");
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(3500);
            conn.setReadTimeout(3500);
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) return false;
            try (var stream = conn.getInputStream()) {
                String body = new String(stream.readNBytes(8192), StandardCharsets.UTF_8);
                return body.matches("(?s).*\"status\"\\s*:\\s*\"UP\".*");
            }
        } catch (Exception ex) {
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    public record RegisteredInstanceView(
            String serviceId,
            String instanceId,
            String host,
            int port,
            String uri,
            String status
    ) {}

    public record ErpServiceRouteSpec(
            String serviceId,
            int profilePort,
            String routePaths,
            String responsibility
    ) {}

    public record ServiceRegistrySummary(
            String currentService,
            int currentPort,
            boolean eurekaClientEnabled,
            String eurekaServerUrl,
            String eurekaStatus,
            String gatewayUrl,
            String gatewayStatus,
            Instant checkedAt,
            List<RegisteredInstanceView> registeredInstances,
            List<ErpServiceRouteSpec> logicalServices
    ) {}
}
