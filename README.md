<p align="center">
  <img src="public/logo.png" width="128" alt="Qingyu logo">
</p>

<h1 align="center">Qingyu</h1>

<p align="center">A cute, self-hosted weight tracker for you and your friends, with an MCP server so your AI agent can log your weight for you.</p>

<p align="center">English | <a href="README.zh-CN.md">简体中文</a></p>

## Screenshots

<table>
  <tr>
    <th width="25%">Weight log</th>
    <th width="25%">BMI and calories</th>
    <th width="25%">Community</th>
    <th width="25%">BMI distribution (dark)</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/log.webp" alt="Weight log"></td>
    <td><img src="docs/screenshots/en/bmi.webp" alt="BMI and calories"></td>
    <td><img src="docs/screenshots/en/plaza.webp" alt="Community"></td>
    <td><img src="docs/screenshots/en/distribution-dark.webp" alt="BMI distribution (dark)"></td>
  </tr>
</table>

<p align="center"><sub>All names and figures are made-up demo data.</sub></p>

## Features

- **Weight log**: one record per day, with a trend chart, the change over 7 days, 30 days and in total, and a page with the whole history.
- **BMI**: graded by the Chinese adult standard WS/T 428-2013 (underweight <18.5, normal 18.5–23.9, overweight 24–27.9, obese ≥28, same for men and women). Shows how far the next goal is; the final goal is BMI 21.2, the middle of the healthy range. Confetti when you get closer to it than last time.
- **Calories**: basal metabolic rate and, once an activity level is chosen, the daily total (Mifflin-St Jeor, from gender, age, height and latest weight) with a suggested intake range by BMI: 70–80% of the total when overweight, but not under 1500 kcal for men or 1200 for women (or the basal rate where that is lower), after China's 2024 guideline on adult obesity; 110–120% when underweight; and in between a gentle move towards BMI 21.2, never below the basal rate. Diets show the theoretical weekly loss. For adults only, and visible only to yourself.
- **Community**: members are ranked by total change, percentage, last 30 days or BMI. Only nickname, current weight, BMI and changes are shown, never the history. The BMI tab shows where everyone sits across the four categories: an avatar each for up to 20 members, a histogram beyond that. Each ranking lists the top 20 and yourself; by BMI, the closest to 21.2 ranks first.
- **Multiple users**: sign up by email; the admin controls who can join with an invite code and invite link.
- **AI access**: built-in MCP server.
- **Interface**: mobile-first, liquid glass navigation, light and dark themes that follow the system or can be fixed, and three color palettes (lime, green, orange).
- **Languages**: Chinese and English, following the system by default and switchable under Me → Settings or on the sign-in page. Error messages and MCP tool descriptions follow the request's `Accept-Language`.

## Add to your phone's home screen

Once deployed, open the site on your phone and you can use it full screen like an app:

- **iPhone / iPad**: in Safari, tap Share → Add to Home Screen.
- **Android**: in the Chrome menu, tap Install app or Add to Home screen. This needs HTTPS; without it you only get a browser shortcut.

The name under the icon follows the interface language at the time of adding. The app needs a connection to the server and doesn't work offline.

## Deploy with Docker

You need Docker and Compose. In the project directory, run:

```bash
docker compose up -d
```

Open `http://your-server:8080` and **register the first account right away**: it becomes the admin and needs no invite code.

| Variable | Default | Description |
| --- | --- | --- |
| `WEB_PORT` | `8080` | Public port |
| `TZ` | `Asia/Shanghai` | Time zone, which decides what day "today" is |

Set them in a `.env` file in the project directory, or for a single run: `WEB_PORT=80 docker compose up -d`.

- **Update**: pull the new code, then run `docker compose up -d --build`.
- **Stop**: `docker compose down`. The data stays in the `qingyu_data` volume; adding `-v` **deletes the data**.
- **Backup**: `docker compose stop api && docker compose cp api:/data/weight.db ./weight-backup.db && docker compose start api`
- **HTTPS**: on the public internet, put an HTTPS reverse proxy in front (it must pass `X-Forwarded-Proto`). Over plain HTTP, passwords travel unencrypted and browsers don't let the copy buttons write to the clipboard. Behind such a proxy, the sign-in rate limit counts the proxy's IP, so it is shared by the whole site.

### Moving data from a development setup

To bring your local development data into the container, stop the dev servers and the `api` container, then run the commands below. They **overwrite** the data in the container.

```bash
docker compose build
docker compose run --rm --no-deps --user root -v "$PWD/backend/data:/from:ro" api \
  sh -c "cp /from/weight.db /data/ && chown node:node /data/weight.db"
docker compose up -d
```

## Local development

Requires Node.js 24 or later; the script also needs `lsof`.

```bash
./scripts/dev.sh
```

The script installs dependencies if needed and starts the frontend and backend. It first stops whatever is using their ports. Press `Ctrl+C` to stop.

| Service | Address |
| --- | --- |
| Frontend | http://localhost:23092 |
| Backend | http://127.0.0.1:30806 |

The frontend dev server proxies `/api` to the backend. You can also start them separately with `npm run dev:server` and `npm run dev`.

Checks and build:

```bash
npm run lint
npm run build

npm run typecheck --prefix backend
npm test --prefix backend
```

## Rules

### Records

The backend enforces these for both the web app and MCP:

- Only **today and the two days before** can be recorded, changed or deleted. Older records are locked and can't be backfilled.
- Future dates can't be recorded.
- "Today" is based on the server's time zone. If your browser is ahead of the server, a date around midnight may be rejected as being in the future.

### Accounts

- **The first account to register is the admin.** Weight and height data left over from the single-user version move to this account.
- The admin manages the invite code on the Me page: it is reusable and can be regenerated. The code requirement, or registration as a whole, can also be turned off.
- Copy invite link gives `<current address>/?invite=<code>`, which opens the sign-up page with the code filled in.
- The email is only a sign-in name: it is not verified and never shown to others. Nicknames are unique.
- Changing or resetting passwords is not supported yet.

## AI assistant access (MCP)

The endpoint is `/api/mcp` (Streamable HTTP, stateless, supports both the 2025 and 2026-07-28 protocol versions).

Generate an access token on the Me page and add the config shown there to your agent. The general format is below; field names may differ slightly between clients:

```json
{
  "mcpServers": {
    "qingyu": {
      "type": "http",
      "url": "http://localhost:23092/api/mcp",
      "headers": {
        "Authorization": "Bearer wm_...",
        "Accept-Language": "en"
      }
    }
  }
}
```

| Tool | Parameters | Description |
| --- | --- | --- |
| `get_weights` | `days` (default 30) | Weight records, height, current BMI, estimated energy use and suggested intake |
| `save_weight` | `weight`, `date` (default today) | Record or replace a weight, within the last 3 days |
| `get_plaza` | none | Community data |

- Agents can't delete records.
- One token per user, shown only once. Regenerating or disabling it revokes the old one immediately. Signing out doesn't affect it.
- A token only works on `/api/mcp`, not on other endpoints. The server stores only its hash.
- The development setup only listens on your own machine. For agents on other machines, deploy to a server first.

## Tech stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, Recharts, Motion
- **Backend**: Fastify, TypeScript, SQLite (Node's built-in `node:sqlite`)
- **Deployment**: Docker Compose, Nginx

```text
src/              Frontend
backend/src/      Backend and MCP server
src/lib/i18n/     Interface text (zh.ts, en.ts)
backend/test/     Backend tests
docs/screenshots/ Images in this README
scripts/dev.sh    Local development script
docker-compose.yml, Dockerfile, nginx.conf    Deployment
```

## Data and security

Local development data lives in `backend/data/weight.db`. Stop the backend before copying it as a backup. The directory is not committed to Git or baked into the image.

Backend environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `30806` | If changed, update `vite.config.ts` and `scripts/dev.sh` too |
| `HOST` | `127.0.0.1` | Listen address |
| `DB_PATH` | `backend/data/weight.db` | Database file |
| `TRUST_PROXY` | off | Set to `true` behind a reverse proxy |

Sessions are kept in an HttpOnly cookie for 30 days; passwords are stored as salted scrypt hashes. Sign-up and sign-in are limited to 30 requests per minute (shared by the whole site when going through the Vite proxy). Always use HTTPS on the public internet.

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/auth/config` | Whether setup is needed, registration is open and an invite code is required |
| `POST` | `/api/auth/register` | `{ "email", "password", "inviteCode" }` |
| `POST` | `/api/auth/login` | `{ "email", "password" }` |
| `POST` | `/api/auth/logout` | Sign out |
| `GET` | `/api/auth/me` | Current user |
| `PUT` | `/api/account` | `{ "nickname", "gender": "male" \| "female", "birthday": "YYYY-MM-DD" }`; other data endpoints return 403 until the profile is complete |
| `GET` `PATCH` | `/api/admin/settings` | Admin: registration settings |
| `POST` | `/api/admin/invite-code` | Admin: regenerate the invite code |
| `GET` | `/api/plaza?today=YYYY-MM-DD` | Community data |
| `GET` | `/api/profile` | Returns `{ "height": 170, "activity": "light" }`, with `null` for what is not set |
| `PUT` | `/api/profile` | Save `height` (cm, from 50 to 250) and/or `activity` (`sedentary`, `light`, `moderate` or `high`) |
| `GET` | `/api/weights` | The current user's records, oldest first |
| `PUT` | `/api/weights/:date` | Add or replace a day's record `{ "weight": 65.5 }`; 403 if the record rules forbid it |
| `DELETE` | `/api/weights/:date` | Delete a day's record; 403 if the record rules forbid it |
| `GET` `POST` `DELETE` | `/api/mcp-token` | Check, generate or disable the MCP access token |
| `POST` | `/api/mcp` | MCP endpoint, with `Authorization: Bearer <token>` |

Everything except `/api/auth/*` and `/api/mcp` requires signing in. Dates are `YYYY-MM-DD`; weights are in kg, from 20 to 500.
