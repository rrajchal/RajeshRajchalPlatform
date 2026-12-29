package com.rajeshrajchal.platform;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import java.nio.file.Files;
import java.nio.file.Path;

@Configuration
class DatabaseConfiguration {
    @Bean
    @ConditionalOnProperty(name = "platform.people-enabled", havingValue = "true")
    ApplicationRunner checkPeopleSchema(JdbcTemplate jdbc) {
        return args -> jdbc.execute(
                "SELECT id, first_name, last_name, email, phone_number FROM person WHERE 1 = 0");
    }

    @Bean
    HikariDataSource dataSource(@Value("${platform.database-path}") String databasePath) {
        Path file = Path.of(databasePath);
        if (!file.isAbsolute() || !Files.isRegularFile(file)) {
            throw new IllegalArgumentException("Set DATABASE_PATH to an existing absolute SQLite file path");
        }

        HikariDataSource pool = new HikariDataSource();
        pool.setJdbcUrl("jdbc:sqlite:" + file.toUri().toASCIIString() + "?mode=rw");
        pool.setMaximumPoolSize(4);
        return pool;
    }
}
