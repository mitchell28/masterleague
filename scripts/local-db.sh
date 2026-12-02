#!/usr/bin/env bash
# A private Postgres for local development and testing (never the hosted Supabase).
# Data lives in .dev-db/ (git-ignored), on port 5433 so it can't clash with another Postgres.
#
#   scripts/local-db.sh setup   # first time: create, push the schema, seed teams/fixtures/main league
#   scripts/local-db.sh start   # start it (after a reboot)
#   scripts/local-db.sh stop
#   scripts/local-db.sh reset   # delete everything and set up again
#
# Then run the website against it with `pnpm dev:local` (emails are printed, not sent).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA="$ROOT/.dev-db/pgdata"
LOG="$ROOT/.dev-db/postgres.log"
PORT=5433
export DATABASE_URL="postgresql://postgres@localhost:$PORT/masterleague_dev"
# Postgres refuses to start without a valid locale.
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8

start() {
	if pg_isready -q -h localhost -p "$PORT"; then echo "Local database already running on $PORT"; return; fi
	pg_ctl -D "$DATA" -o "-p $PORT -c listen_addresses=localhost" -l "$LOG" start >/dev/null
	echo "Local database running on $PORT"
}

setup() {
	if [ -d "$DATA" ]; then echo "Already set up ($DATA). Use 'reset' to start over."; start; return; fi
	mkdir -p "$ROOT/.dev-db"
	initdb -D "$DATA" -U postgres --auth=trust -E UTF8 --locale=en_US.UTF-8 >/dev/null
	start
	createdb -h localhost -p "$PORT" -U postgres masterleague_dev
	cd "$ROOT/masterleague"
	pnpm exec drizzle-kit push --force --strict=false </dev/null
	# Reads football-data.org with FOOTBALL_DATA_API_KEY from .env; writes only to DATABASE_URL above.
	pnpm -s db:init-teams
	pnpm -s db:seed-fixtures
	pnpm -s db:setup-organization
	echo "Done. Run 'pnpm dev:local' for the website on the local database."
}

case "${1:-}" in
	setup) setup ;;
	start) start ;;
	stop) pg_ctl -D "$DATA" stop ;;
	reset)
		pg_ctl -D "$DATA" stop 2>/dev/null || true
		rm -rf "$DATA"
		setup
		;;
	*) sed -n '2,10p' "$0" ;;
esac
