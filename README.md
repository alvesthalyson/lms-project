# Library Management System

Django 5 + DRF + PostgreSQL backend, React 18 + TypeScript + Vite frontend, all runnable with Docker Compose.

```
backend/    Django project (apps/: core, users, books, loans, reservations, dashboard)
frontend/   Vite + React app
docker/     Postgres init script (pg_trgm extension)
docs/       API.md (REST spec), AUTH.md (JWT and roles), TESTING.md (test strategy)
```

## Quick start (development)

Requires Docker with Compose v2.

```bash
# 1. Configuration
cp .env.example .env                       # database credentials, ports
cp backend/.env.example backend/.env       # Django settings
# set POSTGRES_PASSWORD in .env and DJANGO_SECRET_KEY in backend/.env:
python3 -c "import secrets; print(secrets.token_urlsafe(50))"

# 2. Generate the migrations (once; they are not committed yet)
docker compose run --rm --no-deps -e DJANGO_MIGRATE=0 --user "$(id -u):$(id -g)" \
  backend python manage.py makemigrations core users books loans reservations
```

Then open `backend/apps/books/migrations/0001_initial.py` and add `TrigramExtension()` as the **first** operation (`from django.contrib.postgres.operations import TrigramExtension`). The dev database already has the extension, but a real production database will not, and the GIN indexes on book titles and author names need it.

```bash
# 3. Start everything (applies migrations on start)
docker compose up --build

# 4. Create the first admin
docker compose exec backend python manage.py createsuperuser
```

| What | URL |
|---|---|
| Frontend (Vite, hot reload) | http://localhost:5173 |
| API | http://localhost:8000/api/v1/ |
| Swagger UI / ReDoc | http://localhost:8000/api/docs/ , `/api/redoc/` |
| Django admin | http://localhost:8000/admin/ |
| Health check | http://localhost:8000/healthz/ |
| PostgreSQL (localhost only) | `127.0.0.1:5432` |

`createsuperuser` makes a user with role ADMIN (the custom manager sets it). Self-registered accounts are always MEMBERs; librarians are created by an admin.

## Everyday commands

```bash
docker compose up -d                               # start in the background
docker compose logs -f backend                     # follow logs (reservation emails print here)
docker compose exec backend python manage.py shell
docker compose run --rm backend pytest             # backend tests (see docs/TESTING.md)
docker compose run --rm frontend npm test          # frontend tests
docker compose run --rm backend python manage.py expire_reservations   # normally scheduled, every 10-15 min
docker compose down                                # stop (data kept)
docker compose down -v                             # stop AND delete the database and uploaded covers
```

After changing `package.json`, rebuild the frontend image: `docker compose build frontend` (its `node_modules` live in the image, not in your folder).

## Putting it online (Docker, one address, HTTPS)

`docker-compose.prod.yml` turns the stack into something you can publish. Everything is reached through **one address**: a Caddy proxy sends `/api/`, `/admin/` and `/static/` to Django (gunicorn, non-root), `/media/` (uploaded covers) straight from the media volume, and everything else to the built web page (nginx). When the address is a domain, Caddy gets and renews the HTTPS certificate by itself.

A `migrate` step runs before the backend starts, and a `scheduler` container runs `expire_reservations` every 10 minutes and `flushexpiredtokens` once a day, so nothing needs to be scheduled by hand.

**1. Configure** (on the server, in the project folder; Docker Compose >= 2.24):

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

* `.env`: a strong `POSTGRES_PASSWORD`; `SITE_ADDRESS=biblioteca.example.com` (the domain must already point to the server, and ports 80 and 443 must be open); `VITE_API_URL=/api/v1`.
* `backend/.env`: `DJANGO_DEBUG=false`; a real `DJANGO_SECRET_KEY` (`python -c "import secrets; print(secrets.token_urlsafe(50))"`); `DJANGO_ALLOWED_HOSTS=biblioteca.example.com`; `CSRF_TRUSTED_ORIGINS=https://biblioteca.example.com`. `CORS_ALLOWED_ORIGINS` is not needed, because the page and the API share the address.

**2. Start**

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec backend python manage.py createsuperuser
```

Open `https://biblioteca.example.com`. The first start takes a few minutes (it builds both images). Optional, to fill the library with demo books: `... exec backend python manage.py seed_demo`.

**To try it on your own machine first**, leave `SITE_ADDRESS` empty (plain HTTP on port 80), set `SECURE_COOKIES=false` in `backend/.env` (the cookies are `Secure` otherwise) and open `http://localhost`.

**Updating**: `git pull`, then the same `up -d --build` (migrations run by themselves). **Backup**: the data lives in two volumes, `postgres_data` (the database) and `media_data` (covers); `docker compose exec db pg_dump -U lms lms > backup.sql` is the simplest database copy. `docker compose down -v` deletes them.

## Troubleshooting

* **`POSTGRES_PASSWORD is missing`**: copy `.env.example` to `.env` and set it.
* **`extension "pg_trgm" does not exist`**: the init script only runs when the data volume is first created. Either add `TrigramExtension()` to the migration (above) or run `docker compose exec db psql -U lms -d lms -c "CREATE EXTENSION IF NOT EXISTS pg_trgm;"`.
* **Browser shows a CORS error**: `CORS_ALLOWED_ORIGINS` in `backend/.env` must contain the exact frontend origin, including the port if you changed `FRONTEND_PORT`.
* **Hot reload does not pick up edits on Windows/macOS**: file events can be lost across bind mounts. Set `server.watch.usePolling: true` in `frontend/vite.config.ts` (development only).
* **`entrypoint.sh: not found` or `\r` errors on Windows**: the script needs LF line endings. `.gitattributes` enforces this for new checkouts; re-checkout the file if it was already converted.
* **Port already in use**: change `DB_PORT`, `BACKEND_PORT` or `FRONTEND_PORT` in `.env`.
