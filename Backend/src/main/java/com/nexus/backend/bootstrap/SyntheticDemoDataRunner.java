package com.nexus.backend.bootstrap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;

@Component
@Profile("demo-data")
public class SyntheticDemoDataRunner implements CommandLineRunner {
    private static final Logger LOGGER = LoggerFactory.getLogger(SyntheticDemoDataRunner.class);
    private final String credentialsFileValue;
    private final DataSource dataSource;
    private final SyntheticDemoDataService demoDataService;

    public SyntheticDemoDataRunner(
            @Value("${KLU_ERP_DEMO_CREDENTIALS_FILE:}") String credentialsFileValue,
            DataSource dataSource,
            SyntheticDemoDataService demoDataService
    ) {
        this.credentialsFileValue = credentialsFileValue;
        this.dataSource = dataSource;
        this.demoDataService = demoDataService;
    }

    @Override
    public void run(String... args) throws Exception {
        verifyDemoDatabase();
        if (demoDataService.isComplete()) {
            LOGGER.info("Synthetic demo dataset already exists; no records were added.");
            return;
        }
        if (!demoDataService.isEmpty()) {
            throw new IllegalStateException(
                    "Refusing to create synthetic records because the local demo database is not empty."
            );
        }

        Path credentialsFile = getCredentialsFile();
        Path parent = credentialsFile.getParent();
        if (parent != null) Files.createDirectories(parent);
        Files.createFile(credentialsFile);
        try {
            demoDataService.seed(credentialsFile);
            LOGGER.warn(
                    "Created 1,000 synthetic demo student accounts and related academic records. "
                            + "Credentials are in {} and must be stored securely.",
                    credentialsFile
            );
        } catch (Exception exception) {
            try {
                Files.deleteIfExists(credentialsFile);
            } catch (IOException cleanupException) {
                exception.addSuppressed(cleanupException);
            }
            throw exception;
        }
    }

    private Path getCredentialsFile() {
        if (credentialsFileValue.isBlank()) {
            throw new IllegalStateException(
                    "Set KLU_ERP_DEMO_CREDENTIALS_FILE to an absolute path for the generated credentials CSV."
            );
        }
        Path path = Path.of(credentialsFileValue);
        if (!path.isAbsolute()) {
            throw new IllegalStateException("KLU_ERP_DEMO_CREDENTIALS_FILE must be an absolute path.");
        }
        return path;
    }

    private void verifyDemoDatabase() throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            String url = connection.getMetaData().getURL();
            if (url == null || !(url.startsWith("jdbc:mysql://localhost:3306/nexus_erp_demo")
                    || url.startsWith("jdbc:mysql://127.0.0.1:3306/nexus_erp_demo"))) {
                throw new IllegalStateException(
                        "The demo-data profile may only write to localhost:3306/nexus_erp_demo."
                );
            }
        }
    }
}
