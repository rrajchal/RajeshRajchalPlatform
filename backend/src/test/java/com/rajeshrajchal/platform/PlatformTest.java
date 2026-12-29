package com.rajeshrajchal.platform;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@DirtiesContext
abstract class DatabaseTest {
    @TempDir
    static Path directory;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) throws Exception {
        Path file = Files.createTempFile(directory, "test database", ".db");
        registry.add("platform.database-path", file::toString);
    }

    @Autowired
    MockMvc mvc;
}

@SpringBootTest
class PlatformTest extends DatabaseTest {
    @Test
    void rejectsLegacySchema(@Autowired JdbcTemplate jdbc) {
        jdbc.execute("CREATE TABLE person (id INTEGER, first_name TEXT, last_name TEXT, email TEXT)");
        var check = new DatabaseConfiguration().checkPeopleSchema(jdbc);
        assertThrows(DataAccessException.class, () -> check.run(null));
    }

    @Test
    void exposesOnlyHealthByDefault() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
        mvc.perform(get("/api/people")).andExpect(status().isNotFound());
    }

    @Test
    void refusesMissingOrRelativeFiles() {
        DatabaseConfiguration config = new DatabaseConfiguration();
        Path missing = directory.resolve("missing.db");
        assertThrows(IllegalArgumentException.class, () -> config.dataSource(missing.toString()));
        assertFalse(Files.exists(missing));
        assertThrows(IllegalArgumentException.class, () -> config.dataSource("relative.db"));
    }
}

@SpringBootTest(properties = {"platform.people-enabled=true", "spring.jpa.hibernate.ddl-auto=create"})
class PeopleTest extends DatabaseTest {
    @Test
    void persistsPhoneChanges() throws Exception {
        String body = """
                {"firstName":"Test","lastName":"User","email":"user@example.org","phoneNumber":"123"}
                """;
        mvc.perform(post("/api/people/add").contentType("application/json").content(body))
                .andExpect(status().isOk());
        mvc.perform(put("/api/people/update/1").contentType("application/json")
                .content(body.replace("123", "456"))).andExpect(status().isOk());
        mvc.perform(get("/api/people/1")).andExpect(jsonPath("$.phoneNumber").value("456"));
    }
}
