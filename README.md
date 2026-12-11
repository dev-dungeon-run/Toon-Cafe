# Toon Café ☕📺

Toon Café is a make-believe cartoon café on the web: a retro Saturday-morning TV guide for animated shows and movies, a playful sample café menu, and member accounts for saving favorites and placing (pretend) orders.

It is built with plain **HTML, CSS and JavaScript** on the front end and an **Express + PostgreSQL** API on the back end. No front-end framework and no build step.

## What's inside

| Page | What it does |
| --- | --- |
| **Home** (`frontend/home/home.html`, where the site opens) | The TV guide: Fan Favorites carousel, "Airing in the Theater Room Today", a 7-day calendar, and the Morning / Afternoon / Night lineup. Filter everything by All, Shows or Movies. |
| **Showtimes** (`frontend/showTimes/showTimes.html`) | The full program grid with filters (type, date, time of day, search) and a theater-style featured player. Members can save favorites. |
| **Menu** (`frontend/menu/menu.html`) | A sample café menu with categories, search, a specials board and a pretend order tray. |
| **About** (`frontend/about/about.html`) | The story of the café. |
| **Log in / Register** (`frontend/auth/`) | Account access. |
| **Profile & Settings** (`frontend/profile/`) | Member card, avatar, username, bio, email and password. |
| **Admin dashboard** (`frontend/admin/dashboard.html`) | Manage programs, airing times and user accounts (admins only). |

## Who can do what

| | Guest (no account) | Member | Admin |
| --- | :---: | :---: | :---: |
| Browse the guide, showtimes, menu and about pages | ✅ | ✅ | ✅ |
| Build an order on the menu | ✅ | ✅ | ✅ |
| **Place** an order (pretend — nothing is charged) | 🔒 asked to log in | ✅ | ✅ |
| Save favorite shows and movies | 🔒 asked to log in | ✅ | ✅ |
| Profile and settings | — | ✅ | ✅ |
| Admin dashboard: programs, airing times, users | — | — | ✅ |

Guests never need an account to look around. They are only asked to log in or sign up when they try to do something that belongs to an account, such as placing an order or saving a favorite. After logging in they are sent back to where they were, and an order they had built is still waiting.

> The menu and orders are pretend: prices are samples, there is no payment, and no food is made.

## Test accounts

Use these to try the member and admin views:

| Role | Email | Password | Name |
| --- | --- | --- | --- |
| Admin | `admin@tooncafe.test` | `ToonCafeAdmin2026!` | Toon Café Admin |
| Member 1 | `member@tooncafe.test` | `ToonCafeMember1!` | Toon Fan |
| Member 2 | `member2@tooncafe.test` | `ToonCafeMember2!` | Popcorn Pal |

**On the live site (GitHub Pages)**, open [Log in](https://dev-dungeon-run.github.io/Toon-Cafe/frontend/auth/login.html) and type any of these, or press the **Member 1 / Member 2 / Admin** buttons. There's no server there, so these open browser-only demo accounts: profile edits, favorites and orders are kept in that browser, and the admin dashboard is look-only.

**On your own computer**, `npm.cmd run db:seed-users` creates them as real accounts in the database:

```powershell
npm.cmd run db:seed-users
```

> ⚠️ These passwords are public, so they're for testing only. The command only uses them when `NODE_ENV` isn't `production`. On a real server, set your own passwords in `.env` (`SEED_ADMIN_PASSWORD`, `SEED_MEMBER_PASSWORD`, `SEED_MEMBER2_PASSWORD`), or leave them blank and the command generates strong ones and prints them once.

Running the command again is safe: accounts that already exist are left unchanged. New sign-ups through the Register page are always regular members; only an admin (or the setup commands) can make someone an admin.

## Running it locally (full version with accounts)

1. Install **Node.js 20+** and **PostgreSQL**.
2. Create a PostgreSQL database and a user that can access it.
3. Install dependencies and create your private settings file:

   ```powershell
   npm.cmd install
   Copy-Item .env.example .env
   ```

4. Edit `.env`: set `DATABASE_URL`, a random `SESSION_SECRET` of at least 32 characters, and optionally the starter account settings. Never commit `.env`.
5. Create the tables, add the show catalog and create the test accounts:

   ```powershell
   npm.cmd run db:migrate
   npm.cmd run db:seed
   npm.cmd run db:seed-users
   ```

6. Start the site and open <http://localhost:3000>:

   ```powershell
   npm.cmd run dev
   ```

Other commands:

- `npm.cmd run admin:create` creates an extra administrator interactively (the password is typed hidden).
- `npm.cmd test` runs the automated security and validation tests.

## GitHub Pages and demo mode

The site is also published as static files on **GitHub Pages**. Pages can't run the Express server or a database, so the site notices the server is missing and switches to **demo mode**:

- Everything still looks and moves the same, and all links work (every path is relative, so it runs from a project folder like `/Toon-Cafe/`).
- Logging in with a [test account](#test-accounts), or with the **Member 1 / Member 2 / Admin** buttons, opens a demo account right in the browser. Profile edits, favorites and orders are remembered in that browser only (localStorage). Nothing is sent anywhere, and demo accounts can't change email or password.
- The demo admin dashboard is look-only: it shows the catalog and the three test users, but edits aren't saved.
- The home-page lineup uses a **sample weekly schedule** (clearly labeled) until real airing times are added in the admin dashboard on a server.

To publish: push to `main` and, in the repository's **Settings → Pages**, deploy from the `main` branch root.

## Project layout

```
index.html                 Site root: forwards visitors to the TV guide
frontend/
  home/ showTimes/ menu/   Page markup
  about/
  auth/ profile/ admin/
  features/                Page scripts (home TV guide, showtimes, menu + orders, auth, admin…)
  shared/                  Navigation, API client, demo mode, paths, motion effects, mascot
styles/                    shared.css (design system) + one stylesheet per page
images/                    Pictures, show and movie posters (showTimesImg/), CREDITS.md
backend/src/               Express app: routes → controllers → services → repositories
  cli/                     migrate, seed, seed-users, create-admin
database/                  SQL migrations and the program catalog seed
```

## Security notes

- Passwords are hashed with Argon2id; sessions are stored in PostgreSQL; write requests need a session-bound CSRF token.
- Admin rights are checked on the server for every admin API route. The dashboard page itself is not the security boundary.
- Admins can't demote, deactivate or delete themselves, and the last active admin can't be removed.
- In production use HTTPS and set `NODE_ENV=production` so session cookies are Secure. Keep `DATABASE_URL` and `SESSION_SECRET` in private settings, never in the repository.
- No password-reset email flow is set up yet.

## Images and credits

- **The café pictures and backgrounds** were collected from Pinterest and other sites, and **the cartoon and movie images** belong to their studios (Cartoon Network, Warner Bros., Disney/Pixar). They're used for this portfolio version only and need replacing or permission before any real or commercial launch.
- The Cuppy mascot, the TV logo and the other code-drawn decorations are original.
- Every image, its source and its license status are listed in [`images/CREDITS.md`](images/CREDITS.md).

Toon Café is a fan-made, make-believe project. The shows, movies and characters belong to their creators.
