# Toon Café

Toon Café is a cartoon TV guide built with a vanilla HTML/CSS/JavaScript frontend, an Express API, and PostgreSQL. The frontend is served by the application so its session cookie and API use the same origin.

## Project layout

- `frontend/home`, `frontend/showTimes`, `frontend/auth`, `frontend/profile`, and `frontend/admin` contain page markup.
- `frontend/features` contains page-specific behavior; `frontend/shared` contains the API client and reusable navigation/footer.
- The shared navigation includes a visual-only global search preview; Sticker Shop, Settings, and Notifications remain labeled placeholders until their pages or functionality exist. Account and administrator links use the real session API.
- `frontend/features/menu/mock-data.js` contains clearly labeled sample menu data. The menu is not connected to PostgreSQL or admin CRUD, and has no ordering flow.
- `styles` contains the existing site styling and shared/auth/admin styles.
- `backend/src/routes`, `controllers`, `services`, `repositories`, `middleware`, `validation`, and `security` separate API responsibilities.
- `database/migrations` defines the schema; `database/seeds` contains program catalog entries. The seed does not invent airing times.
- `images` contains locally hosted visual assets.

## Local setup

1. Install Node.js 20 or newer and PostgreSQL.
2. Create a PostgreSQL database and dedicated application user, then grant that user access to the database.
3. Install dependencies and create a private environment file:

   ```powershell
   npm.cmd install
   Copy-Item .env.example .env
   ```

4. Edit `.env` with the PostgreSQL connection URL and a unique, randomly generated `SESSION_SECRET` of at least 32 characters. Do not commit `.env` or put secrets in frontend files.
5. Apply the schema and add the reviewed catalog data:

   ```powershell
   npm.cmd run db:migrate
   npm.cmd run db:seed
   ```

6. Create the first administrator from an interactive terminal. The password prompt does not echo:

   ```powershell
   npm.cmd run admin:create
   ```

7. Start the app at `http://localhost:3000`:

   ```powershell
   npm.cmd run dev
   ```

Run the automated checks with `npm.cmd test`.

## Accounts and access

Registration creates regular users only. Passwords are stored with Argon2id hashes; login state is stored in PostgreSQL-backed sessions. Write requests use a session-bound CSRF token. Admin API routes enforce the administrator role on the server; the dashboard UI is not a security boundary. The first administrator is provisioned with the CLI rather than through public registration.

Users can customize their profile with a unique username, bio, and preset cartoon avatar; manage private email and password settings separately; and save account-specific program favorites. Sticker saves and recently viewed history are not implemented. Administrators can manage programs, verified airing times, and user roles/account status. Admin self-demotion/deactivation/deletion and removal of the last active administrator are blocked.

## Operational notes

- Configure HTTPS in production and set `NODE_ENV=production` so session cookies are Secure. Set `TRUST_PROXY` only when the app is behind a correctly configured trusted proxy.
- Keep database credentials and `SESSION_SECRET` in deployment secrets or a private environment file.
- No password-recovery email flow is configured. There are no scheduled airing records in the seed; administrators should enter only verified times.
- PostgreSQL integration could not be exercised without a configured local database. API and session behavior should be verified against the deployment database before production use.
