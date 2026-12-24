#!/usr/bin/env bash
# Excellentia CBT: database backup.   Run from a computer you trust (not a shared one).
#
# 1. In Supabase: Project Settings > Database > Connection string > "URI". Copy it and put your DB password in.
# 2. export DATABASE_URL='postgresql://postgres:YOUR-PASSWORD@db.xxxx.supabase.co:5432/postgres'
# 3. (optional, recommended) export BACKUP_PASSPHRASE='a long passphrase'   -> the file is encrypted with GPG
# 4. ./scripts/backup.sh
#
# Keep backups OFF GitHub and away from public places: they contain every student's data.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL first (see the comments at the top of this file)}"
mkdir -p backups
STAMP="$(date +%Y-%m-%d_%H%M)"
OUT="backups/ecbt-${STAMP}.dump"
pg_dump "$DATABASE_URL" --format=custom --no-owner --no-privileges --schema=public --schema=auth --file="$OUT"
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  gpg --batch --yes --passphrase "$BACKUP_PASSPHRASE" --symmetric --cipher-algo AES256 "$OUT" && rm "$OUT"
  OUT="${OUT}.gpg"
fi
echo "Backup written to $OUT"
echo "NOTE: uploaded files (question images, learning materials) live in Supabase Storage and are NOT in this dump."
echo "      Download them from Storage in the dashboard, or with the Supabase CLI, to back them up too."
# Restore (into a NEW, empty Supabase project):
#   gpg --decrypt backup.dump.gpg > backup.dump        (if encrypted)
#   pg_restore --no-owner --no-privileges --dbname "$NEW_DATABASE_URL" backup.dump
# Then re-run the storage bucket parts of migrations 002 and 008 if the buckets are missing.
