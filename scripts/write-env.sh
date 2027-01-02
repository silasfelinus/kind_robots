#!/usr/bin/env bash
# Write the .env a maintenance box needs, prompting for each value.
#
# Exists because the Unraid web terminal is an xterm.js canvas that mobile
# browsers refuse to paste into, which makes a multi-line export block painful
# to enter by hand from a phone.
#
# NO DEFAULTS FOR INFRASTRUCTURE VALUES, deliberately. The first version of this
# script shipped the real host, port, database name and user as prompt defaults
# "for convenience", and GitGuardian flagged it immediately -- correctly. A
# tailnet address, a port, a schema name and a username are not secrets in the
# credential sense, but publishing them narrows an attacker's problem from "the
# internet" to "this host, this port, this account, now guess the password."
# Saving four keystrokes is not a reason to put them in a public repository.
#
# A re-run seeds from the existing .env instead, so the values stay on the box
# that needs them and never enter git.
#
#   bash scripts/write-env.sh
set -euo pipefail

cd "$(dirname "$0")/.."

strip_matched_quotes() {
  local val="$1"
  if [[ "$val" == \"*\" && ${#val} -ge 2 ]]; then
    val="${val#\"}"
    val="${val%\"}"
  elif [[ "$val" == \'*\' && ${#val} -ge 2 ]]; then
    val="${val#\'}"
    val="${val%\'}"
  fi
  printf '%s' "$val"
}

read_env_value() {
  local key="$1"
  local raw
  raw="$(grep -E "^${key}=" .env | head -1 | cut -d= -f2- || true)"
  strip_matched_quotes "$raw"
}

CURRENT_URL=""
CURRENT_IMAGES=""
CURRENT_CA_B64=""
CURRENT_CA_PLAIN=""
if [ -f .env ]; then
  CURRENT_URL="$(read_env_value DATABASE_URL)"
  CURRENT_IMAGES="$(read_env_value IMAGES_PATH)"
  CURRENT_CA_B64="$(read_env_value DATABASE_SSL_CA_BASE64)"
  CURRENT_CA_PLAIN="$(read_env_value DATABASE_SSL_CA)"
fi

REUSE=n
if [ -n "$CURRENT_URL" ]; then
  read -rp 'An .env exists. Reuse its DATABASE_URL? [Y/n]: ' REUSE
  REUSE="${REUSE:-Y}"
fi

case "$REUSE" in
  Y | y)
    DB_URL="$CURRENT_URL"
    ;;
  *)
    read -rp 'DB host: ' DBHOST
    read -rp 'DB port: ' DBPORT
    read -rp 'DB name: ' DBNAME
    read -rp 'DB user: ' DBUSER
    read -rsp 'DB password: ' DBPASS
    echo
    DB_URL="mysql://${DBUSER}:${DBPASS}@${DBHOST}:${DBPORT}/${DBNAME}"
    ;;
esac

CA_B64=""
CA_PLAIN=""
if [ -n "$CURRENT_CA_B64" ]; then
  read -rp 'Existing .env has DATABASE_SSL_CA_BASE64. Keep it? [Y/n]: ' KEEP_CA
  KEEP_CA="${KEEP_CA:-Y}"
  case "$KEEP_CA" in
    Y | y)
      CA_B64="$CURRENT_CA_B64"
      ;;
  esac
elif [ -n "$CURRENT_CA_PLAIN" ]; then
  read -rp 'Existing .env has DATABASE_SSL_CA. Keep it? [Y/n]: ' KEEP_CA
  KEEP_CA="${KEEP_CA:-Y}"
  case "$KEEP_CA" in
    Y | y)
      CA_PLAIN="$CURRENT_CA_PLAIN"
      ;;
  esac
fi

if [ -z "$CA_B64" ] && [ -z "$CA_PLAIN" ]; then
  read -rp 'TLS CA PEM file path (optional; leave blank to configure later): ' CA_PEM_PATH
  if [ -n "$CA_PEM_PATH" ]; then
    if [ ! -f "$CA_PEM_PATH" ] || [ ! -r "$CA_PEM_PATH" ]; then
      echo "CA PEM file is not readable: $CA_PEM_PATH. Nothing written." >&2
      exit 1
    fi
    if ! grep -q 'BEGIN CERTIFICATE' "$CA_PEM_PATH"; then
      echo "File does not look like a PEM certificate: $CA_PEM_PATH. Nothing written." >&2
      exit 1
    fi
    CA_B64="$(base64 < "$CA_PEM_PATH" | tr -d '\r\n')"
  fi
fi

if [ -n "$CURRENT_IMAGES" ]; then
  read -rp "IMAGES_PATH [keep existing]: " IMGPATH
  IMGPATH="${IMGPATH:-$CURRENT_IMAGES}"
else
  read -rp 'IMAGES_PATH (media share root): ' IMGPATH
fi

if [ -z "$DB_URL" ] || [ -z "$IMGPATH" ]; then
  echo 'A database URL and IMAGES_PATH are both required. Nothing written.' >&2
  exit 1
fi

umask 077
{
  printf 'DATABASE_URL="%s"\n' "$DB_URL"
  if [ -n "$CA_B64" ]; then
    printf 'DATABASE_SSL_CA_BASE64=%s\n' "$CA_B64"
  elif [ -n "$CA_PLAIN" ]; then
    printf 'DATABASE_SSL_CA="%s"\n' "$CA_PLAIN"
  else
    printf '%s\n' '# TLS certificate verification stays enabled by default.'
    printf '%s\n' '# Set DATABASE_SSL_CA_BASE64 to the base64-encoded ProxySQL CA PEM when'
    printf '%s\n' '# connecting through a custom CA (see docs/runbooks/migration-credential-boundary.md).'
  fi
  printf 'IMAGES_PATH=%s\n' "$IMGPATH"
} > .env
chmod 600 .env

echo "Wrote .env (mode $(stat -c '%a' .env 2>/dev/null || echo 600))."
echo
echo "Do NOT source .env as shell code (values may contain shell-significant characters)."
echo "Pass .env to Docker via --env-file .env (see docs/runbooks/migration-credential-boundary.md)."
echo "For elevated migration commands, source only the dedicated migration handoff file:"
echo "  set -a; . ./.secrets/kindrobots-db-migrate.env; set +a"
if [ -z "$CA_B64" ] && [ -z "$CA_PLAIN" ]; then
  echo
  echo "TLS verification is enabled by default. If your database proxy uses a custom CA,"
  echo "set DATABASE_SSL_CA_BASE64 in .env or re-run this script with the CA PEM path."
fi
if [[ "$DB_URL" == *accept_invalid_certs* ]]; then
  echo
  echo "WARNING: Reused DATABASE_URL still contains accept_invalid_certs."
  echo "Re-run without reusing DATABASE_URL (or remove that query parameter) once"
  echo "DATABASE_SSL_CA_BASE64 is configured."
fi
