# Week 10 — Explain It

1. **The unit tests pass with a fake `PrismaService`. Name two bugs they can never find, and the kind of test that finds them.**
   Unit tests with a mocked `PrismaService` cannot catch database-level bugs such as missing unique constraints, wrong Prisma query/filter behaviour against PostgreSQL, or concurrent transaction race conditions. They also cannot catch HTTP-layer wiring bugs outside the service—such as broken route paths, missing DTO validation pipes, guard metadata mistakes, or NestJS status-code mapping. **End-to-end (`e2e`) tests** running the real NestJS app against a real PostgreSQL database find both kinds of bugs.

2. **Why do the e2e tests use their own database, reset before every test, and run one file at a time?**
   A dedicated test database (`campus_events_test`) keeps test runs from wiping or polluting your development database. Resetting the database before each test ensures test isolation so leftover rows from earlier tests never cause false passes or flaky failures. Running one test file at a time prevents multiple suites from racing against each other's table resets and inserts.

3. **A double click sends two bookings at the same moment. Why does "find a booking first, then create one" not stop it, when the unique constraint does?**
   With a check-then-insert (`findUnique` then `create`), both concurrent requests can read "no booking exists" before either inserts, so both proceed to create duplicate bookings (a time-of-check to time-of-use race condition). A database unique constraint (`@@unique([userId, eventId])`) is enforced atomically by PostgreSQL at write time: only one insert can succeed, while the second fails with `P2002`, rolls back its transaction, and is mapped to `409 Conflict`.

4. **Coverage is 100% for a service. Does that mean the service has no bugs? Give an example.**
   No—coverage only measures which lines executed during tests, not whether the logic or assertions cover every edge case. For example, `BookingsService.create` could hit 100% line coverage while still having an off-by-one bug (`lt` instead of `lte` when checking `capacity - dto.seats`), or while failing to handle a boundary case like `0` seats left unless a test explicitly asserts that behaviour.

5. **In Part B you checked what the app sent to the API and what the user sees, not the component's variables. Why is that better?**
   Real users only see the rendered DOM and the backend only sees the HTTP requests, never internal Vue `ref`s or component state. Testing through user-visible text/roles and outgoing `fetch` payloads verifies the actual user contract and lets you refactor component internals without breaking tests.
