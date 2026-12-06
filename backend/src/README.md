# MindLend database (Member 3)

PostgreSQL schema and data only. **No frontend and no Java API code is changed.**

## Tables

- `users`: accounts and hashed passwords (backend handles hashing)
- `skills`: skill catalog
- `user_skills`: users teaching/learning skills
- `exchange_requests`: learner-to-teacher requests and statuses
- `messages`: messages between distinct users
- `reviews`: ratings (1–5), one review per user per exchange

All foreign keys, checks, and indexes are defined under `migrations/`. The names of the initial four tables and existing columns match the `backend-db` branch. Migration V1 adds `ON DELETE CASCADE` for `user_skills` only when building a **new** database; `CREATE TABLE IF NOT EXISTS` does not alter preexisting tables.

## Run on macOS or Windows (Docker Desktop)

From the repository root after copying these files into it:

```sh
docker compose -f compose.database.yaml up -d
```

Apply SQL in order using the PostgreSQL CLI inside the container (works in either terminal):

```sh
docker exec -i mindlend-postgres psql -v ON_ERROR_STOP=1 -U mindlend -d mindlend < backend/src/database/migrations/V1__initial_schema.sql
docker exec -i mindlend-postgres psql -v ON_ERROR_STOP=1 -U mindlend -d mindlend < backend/src/database/migrations/V2__messages_and_reviews.sql
docker exec -i mindlend-postgres psql -v ON_ERROR_STOP=1 -U mindlend -d mindlend < backend/src/database/migrations/V3__indexes.sql
docker exec -i mindlend-postgres psql -v ON_ERROR_STOP=1 -U mindlend -d mindlend < backend/src/database/seed.sql
docker exec -i mindlend-postgres psql -v ON_ERROR_STOP=1 -U mindlend -d mindlend < backend/src/database/tests/smoke_test.sql
```

In Windows PowerShell, shell input redirection (`<`) may fail; run those commands from Git Bash (installed with Git for Windows) instead. Alternatively use `Get-Content -Raw FILE | docker exec -i ... psql ...` in PowerShell for each SQL file.

The schema is intended for a **fresh** database. Existing databases that were manually created with an earlier version should be backed up and migrated deliberately; `CREATE TABLE IF NOT EXISTS` does not fix changed constraints.

## Connect Spring Boot / hosted PostgreSQL

The API developer should configure Spring datasource from environment variables (`.env.example`). A hosted PostgreSQL instance works from both Mac and Windows, so teammates do not need to access a database hosted on one person's laptop. Enable TLS for cloud DB connections and use unique strong credentials; never commit them. For production, restrict database network access and apply versioned migrations through Flyway (or equivalent), not a schema auto-create setting.

## Rules for API member

- Hash passwords using a secure password hasher. Never store plaintext passwords.
- Authorize every mutation (e.g. only the teacher can accept a request).
- Validate that a review refers to an exchange involving its reviewer/reviewee and is only allowed once completed. SQL alone does not enforce these business rules.
- Validate that messages for an exchange belong to its participants.
- Use database transactions where multi-table state changes must be atomic.
- Never expose `password_hash` in API responses.

## Testing limitations

`tests/smoke_test.sql` inserts sample users, a request, a message and a review, and rolls everything back. It tests happy-path table connections only. Run it against PostgreSQL to validate the schema, and add API-level tests for authorization, duplicate registration, status changes, and invalid input.
