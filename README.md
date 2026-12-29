# WorshipHub

Church worship ministry workspace for coordinating songs, schedules, setlists, team assignments and announcements.

## Current state

- Static multi-page app: plain HTML, CSS, and vanilla JavaScript (no build step yet).
- **Demo mode** by default (`AUTH_MODE: "demo"` in `js/config.js`): all data lives in `localStorage`.
- `js/auth.js` already contains a Supabase branch (sign in, session, password reset, profile/password updates), but the feature modules still read and write `localStorage` directly.

## Running locally

Open `index.html` in a browser, or serve the folder with any static server:

```bash
python -m http.server 8765
# then open http://localhost:8765/index.html
```

## Demo accounts

| Role     | Email                      | Password       | Home page                 |
|----------|----------------------------|----------------|---------------------------|
| Admin    | admin@worshiphub.test      | AdminDemo123!  | admin-dashboard.html      |
| Musician | musician@worshiphub.test   | MusicDemo123!  | musician-dashboard.html   |
| Singer   | singer@worshiphub.test     | SingerDemo123! | singer-dashboard.html     |

The sign-in page has buttons that fill these credentials automatically.

## Project layout

```text
frontend/
├─ index.html                  Sign in
├─ forgot-password.html        Request password reset
├─ update-password.html        Choose new password
├─ admin-dashboard.html        Admin overview
├─ musician-dashboard.html     Musician overview
├─ singer-dashboard.html       Singer overview
├─ my-assignments.html         Musician assignments + song viewer
├─ singer-assignments.html     Singer assignments + song viewer
├─ manage-assignments.html     Admin: build weekly lineups
├─ schedules.html              Service schedules
├─ song-library.html           Songs, chords, transposition, YouTube viewer
├─ setlists.html               Setlists per service
├─ members-teams.html          Members and teams
├─ notifications.html          Announcements + notification feed
├─ my-profile.html             Profile and password settings
├─ css/styles.css              Single stylesheet (tokens in section 1, shared helpers in section 16)
└─ js/
   ├─ config.js                App config (AUTH_MODE, Supabase keys)
   ├─ shared.js                Shared helpers: roles, sidebar renderer, escapeHTML,
   │                           safe storage, date/time formatting, toasts
   ├─ auth.js                  Auth service (demo + Supabase modes)
   ├─ dashboard.js             Session/role guard, sidebar, dashboard stats, logout
   ├─ mobile-sidebar.js        Mobile navigation drawer
   ├─ login.js / forgot-password.js / update-password.js
   └─ <page>.js                One module per feature page
```

## Conventions

- Every page loads, in order: `config.js` → `shared.js` → `auth.js` → page scripts.
- New pages should use the shared helpers (`window.WorshipHub`) instead of re-implementing `escapeHTML`, date formatting, storage reads or toasts.
- Rendering the sidebar is done in one place: `WorshipHub.renderSidebar(user)`. Add or reorder navigation links in `js/shared.js` (`ROLE_MENUS`).
- Page access by role is declared in `ROLE_RESTRICTED_PAGES` in `js/dashboard.js`; other pages are open to any signed-in role.
- Never insert user-provided text with raw `innerHTML`; pass it through `escapeHTML()` or use `textContent`.
- Roles: `admin` manages everything; `musician` and `singer` see their dashboards, own assignments, the song library and notifications.
- Client-side role checks are UX only. Once Supabase is wired to the data, Row Level Security must enforce the real rules.

## Storage keys (demo mode)

`worshiphub_songs`, `worshiphub_schedules`, `worshiphub_members`, `worshiphub_assignments`, `worshiphub_setlists`, `worshiphub_notifications`, `worshiphub_tracked_assignments:<member>`, `worshiphub_session`, `worshiphub_demo_users`, `worshiphub_song_font_size`, `worshiphub_singer_lyrics_font_size`.

## Roadmap

1. **Now:** in-place improvements to existing files (stability, UX polish, shared helpers, accessibility).
2. **Next:** Vite + ES modules, shared shell component, services layer, split stylesheets.
3. **Then:** Supabase auth + Postgres schema with RLS, replacing localStorage adapters, Realtime notifications.
