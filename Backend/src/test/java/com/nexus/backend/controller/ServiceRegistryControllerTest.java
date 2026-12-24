package com.nexus.backend.controller;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.client.DefaultServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ServiceRegistryControllerTest {

    @Test
    void registryStatusReportsDiscoveredServicesAndLogicalErpRoutes() {
        DiscoveryClient discoveryClient = mock(DiscoveryClient.class);
        when(discoveryClient.getServices()).thenReturn(List.of("nexus-backend", "api-gateway"));
        when(discoveryClient.getInstances("nexus-backend")).thenReturn(List.of(
                new DefaultServiceInstance("nexus-backend:5000", "nexus-backend", "localhost", 5000, false)
        ));
        when(discoveryClient.getInstances("api-gateway")).thenReturn(List.of(
                new DefaultServiceInstance("api-gateway:8080", "api-gateway", "localhost", 8080, false)
        ));

        ServiceRegistryController controller = new ServiceRegistryController();
        ReflectionTestUtils.setField(controller, "discoveryClient", discoveryClient);
        ReflectionTestUtils.setField(controller, "applicationName", "nexus-backend");
        ReflectionTestUtils.setField(controller, "serverPort", 5000);
        ReflectionTestUtils.setField(controller, "eurekaEnabled", true);
        ReflectionTestUtils.setField(controller, "eurekaDefaultZone", "http://127.0.0.1:65531/eureka/");
        ReflectionTestUtils.setField(controller, "gatewayUrl", "http://127.0.0.1:65532");

        var summary = controller.getRegistryStatus();
        assertTrue(summary.eurekaClientEnabled());
        assertEquals(2, summary.registeredInstances().size());
        assertEquals(5, summary.logicalServices().size());
        assertEquals("OFFLINE", summary.eurekaStatus());
        assertEquals("OFFLINE", summary.gatewayStatus());
    }
}
