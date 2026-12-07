# Tech Stack

- Backend: Java 17, Spring Boot 4.2.0, Spring Web, Spring Security, Spring Data JPA, Spring JDBC, Flyway, PostgreSQL JDBC.
- Database: PostgreSQL; test context uses H2 PostgreSQL compatibility mode.
- Frontend: React 19.3.1, React Router 7.18.7, Vite 8.4.0, oxlint.
- Runtime config: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `DB_POOL_SIZE`, `PORT`, `VITE_API_BASE_URL`.
- Build: Maven Wrapper in `backend/`; npm scripts in `clinic-management-system/`.
