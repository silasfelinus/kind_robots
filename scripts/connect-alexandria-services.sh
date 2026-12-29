#!/bin/bash
# Connects Serendipity to the apps that already run on this server
# (serendipity/t-074). Run it on Alexandria, by hand:
#
#   bash /mnt/user/appdata/kind_robots/scripts/connect-alexandria-services.sh
#
# It looks for apps it knows by their image, reads the address and, where the
# app keeps one, the key from that app's own settings, and saves them in the
# settings file Kind Robots reads when it starts. For apps whose key only you
# can make, it asks you to paste one here, without showing it. Enter skips.
#
# It prints names, never a key or an address. It changes no app, replaces no
# setting that is already saved, and leaves every app it doesn't know alone.
# Add --check to see what it would do and change nothing.
set -euo pipefail
umask 077

APP="${KIND_ROBOTS_CONTAINER:-KindRobots}"
ENV_TARGET="/config/kind-robots.env"
CHECK=0
[[ "${1:-}" == "--check" ]] && CHECK=1

say() { printf '%s\n' "$*"; }
stop() {
  printf '%s\n' "$*" >&2
  exit 1
}

command -v docker >/dev/null || stop "This needs to run on Alexandria itself, where Docker is."
docker inspect "$APP" >/dev/null 2>&1 || stop "I can't find the $APP container here."

mount_of() {
  docker inspect --format "{{range .Mounts}}{{if eq .Destination \"$2\"}}{{.Source}}{{end}}{{end}}" "$1" 2>/dev/null
}

ENV_FILE="$(mount_of "$APP" "$ENV_TARGET")"
[[ -n "$ENV_FILE" && -f "$ENV_FILE" ]] || stop "$APP has no settings file at $ENV_TARGET, so I changed nothing."
[[ -w "$ENV_FILE" ]] || stop "I can't write to the settings file of $APP, so I changed nothing."

HOST_IP="${KIND_ROBOTS_LAN_IP:-$(ip -4 -o addr show br0 2>/dev/null | awk '{sub(/\/.*/, "", $4); print $4; exit}')}"
[[ -n "$HOST_IP" ]] || HOST_IP="$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -1)"
[[ "$HOST_IP" =~ ^[0-9]+(\.[0-9]+){3}$ ]] || stop "I couldn't work out this server's own number on the network, so I changed nothing."

NEW="$(mktemp)"
trap 'rm -f "$NEW"' EXIT
ADDED=()
KEPT=()
LATER=()
ABSENT=()

APP_ENV="$(docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$APP")"
saved() {
  grep -qE "^[[:space:]]*(export[[:space:]]+)?$1[[:space:]]*=[[:space:]]*[^[:space:]]" "$ENV_FILE" ||
    grep -qE "^$1=." <<<"$APP_ENV"
}

# Quotes a value the way Node reads its settings file.
keep() {
  local name="$1" value="$2" quote
  if [[ "$value" =~ ^[A-Za-z0-9_./:+-]+$ ]]; then
    printf '%s=%s\n' "$name" "$value" >>"$NEW"
    return
  fi
  for quote in "'" '`' '"'; do
    if [[ "$value" != *"$quote"* && ("$quote" != '"' || "$value" != *\\*) ]]; then
      printf '%s=%s%s%s\n' "$name" "$quote" "$value" "$quote" >>"$NEW"
      return
    fi
  done
  return 1
}

find_app() {
  local name image
  while read -r name; do
    image="$(docker inspect --format '{{.Config.Image}}' "$name" 2>/dev/null)" || continue
    if [[ "$image" =~ $1 ]]; then
      printf '%s' "$name"
      return
    fi
  done < <(docker ps --format '{{.Names}}')
}

# The port other machines reach it on, from the one it uses inside.
port_of() {
  local found
  if [[ "$(docker inspect --format '{{.HostConfig.NetworkMode}}' "$1")" == host ]]; then
    printf '%s' "$2"
    return
  fi
  found="$(docker port "$1" "$2/tcp" 2>/dev/null | sed -n 's/.*:\([0-9]*\)$/\1/p' | head -1)" || true
  if [[ -z "$found" ]]; then
    found="$(docker port "$1" 2>/dev/null | sed -n 's/^[0-9]*\/tcp.*:\([0-9]*\)$/\1/p' | sort -u)" || true
    [[ "$found" == *$'\n'* ]] && found=""
  fi
  printf '%s' "$found"
}

plain() { tr -d "\"' \t\r"; }
xml_of() { sed -n "s:.*<$2>\([^<]*\)</$2>.*:\1:p" "$1" 2>/dev/null | head -1 | plain; }
ini_of() { sed -n "s/^[[:space:]]*$2[[:space:]]*=[[:space:]]*\(.*\)$/\1/p" "$1" 2>/dev/null | head -1 | plain; }
yaml_of() {
  awk -v section="$2" -v name="$3" '
    /^[^[:space:]#]/ { inside = ($0 ~ "^" section ":") }
    inside && $1 == name ":" { print $2; exit }
  ' "$1" 2>/dev/null | plain
}

# Fills KEY and BASE from the app's own settings, where it has them.
own_settings() {
  local config="$2" file
  KEY=""
  BASE=""
  case "$1" in
    SABnzbd)
      file="$config/sabnzbd.ini"
      KEY="$(ini_of "$file" api_key)"
      BASE="$(ini_of "$file" url_base)"
      ;;
    Prowlarr | Lidarr)
      file="$config/config.xml"
      KEY="$(xml_of "$file" ApiKey)"
      BASE="$(xml_of "$file" UrlBase)"
      ;;
    Overseerr)
      file="$config/settings.json"
      KEY="$(sed -n '/"main"/,$s/.*"apiKey": *"\([^"]*\)".*/\1/p' "$file" 2>/dev/null | sed -n 1p | plain)"
      ;;
    Tautulli)
      file="$config/config.ini"
      KEY="$(ini_of "$file" api_key)"
      BASE="$(ini_of "$file" http_root)"
      ;;
    Bazarr)
      file="$config/config/config.yaml"
      KEY="$(yaml_of "$file" auth apikey)"
      BASE="$(yaml_of "$file" general base_url)"
      ;;
  esac
  BASE="${BASE#/}"
  BASE="${BASE%/}"
  [[ "$BASE" =~ ^[A-Za-z0-9_/-]*$ ]] || BASE=""
}

reaches() {
  docker exec "$APP" node -e '
    fetch(process.argv[1], { redirect: "manual", signal: AbortSignal.timeout(4000) })
      .then(() => process.exit(0), () => process.exit(1))
  ' "$1" >/dev/null 2>&1
}

# Asks for one setting without showing it. Nothing is asked without a person.
ask_for() {
  local answer=""
  [[ -t 0 && $CHECK -eq 0 ]] || return 1
  IFS= read -rs -p "   $1 (Enter to skip): " answer || true
  say "" >&2
  answer="${answer#"${answer%%[![:space:]]*}"}"
  answer="${answer%"${answer##*[![:space:]]}"}"
  [[ -n "$answer" ]] || return 1
  printf '%s' "$answer"
}

# label | setting name | image | port inside | settings folder | what else it needs
connect() {
  local label="$1" prefix="SERENDIPITY_$2" image="$3" port="$4" folder="$5" needs="$6" where="${7:-}"
  local app outside url name value missing=() lines=()
  missing=()
  for name in URL $needs; do saved "${prefix}_$name" || missing+=("$name"); done
  if [[ ${#missing[@]} -eq 0 ]]; then
    KEPT+=("$label")
    return
  fi
  app="$(find_app "$image")"
  if [[ -z "$app" ]]; then
    ABSENT+=("$label")
    return
  fi
  outside="$(port_of "$app" "$port")"
  if [[ -z "$outside" ]]; then
    LATER+=("$label: it opens no port I can use")
    return
  fi
  own_settings "$label" "$(mount_of "$app" "$folder")"
  url="http://$HOST_IP:$outside${BASE:+/$BASE}"
  if ! reaches "$url"; then
    LATER+=("$label: $APP can't reach it")
    return
  fi
  if [[ -n "$where" && ${#missing[@]} -gt 0 && -t 0 && $CHECK -eq 0 ]]; then
    say ""
    say "$label needs something only you can give it."
    say "   $where"
  fi
  for name in "${missing[@]}"; do
    case "$name" in
      URL) value="$url" ;;
      API_KEY)
        value="$KEY"
        [[ -n "$value" ]] || value="$(ask_for "Paste the key")" || value=""
        ;;
      USERNAME) value="$(ask_for "User name")" || value="" ;;
      PASSWORD) value="$(ask_for "Password")" || value="" ;;
    esac
    if [[ -z "$value" ]]; then
      LATER+=("$label: needs $(printf '%s' "$name" | tr 'A-Z_' 'a-z ')")
      return
    fi
    lines+=("${prefix}_$name" "$value")
  done
  while [[ ${#lines[@]} -gt 0 ]]; do
    if ! keep "${lines[0]}" "${lines[1]}"; then
      LATER+=("$label: that value has characters I can't save")
      sed -i "/^${prefix}_/d" "$NEW"
      return
    fi
    lines=("${lines[@]:2}")
  done
  ADDED+=("$label")
}

say "Looking for apps Serendipity can use..."
connect SABnzbd SABNZBD 'sabnzbd' 8080 /config API_KEY
connect Lidarr LIDARR 'lidarr' 8686 /config API_KEY
connect Prowlarr PROWLARR 'prowlarr' 9696 /config API_KEY
connect Overseerr OVERSEERR '(over|jelly)?seerr' 5055 /config API_KEY
connect Tautulli TAUTULLI 'tautulli' 8181 /config API_KEY
connect Bazarr BAZARR 'bazarr' 6767 /config API_KEY
connect Calibre CALIBRE '(^|/)calibre(:|@|$)' 8081 /config ""
connect Podgrab PODGRAB 'podgrab' 8080 /config ""
connect Netdata NETDATA '(^|/)netdata(:|@|$)' 19999 /config ""
connect Dozzle DOZZLE '(^|/)dozzle(:|@|$)' 8080 /config ""
connect Audiobookshelf AUDIOBOOKSHELF 'audiobookshelf' 80 /config API_KEY \
  "In Audiobookshelf: Settings, API Keys, Add API Key, for your own user."
connect AudioBookRequest AUDIOBOOKREQUEST 'audiobookrequest' 8000 /config API_KEY \
  "In AudioBookRequest: Settings, Account, API Keys, Create."
connect Tandoor TANDOOR 'vabene1111/recipes' 8080 /config API_KEY \
  "In Tandoor: Settings, API, make a new token."
connect PhotoPrism PHOTOPRISM '(^|/)photoprism(:|@|$)' 2342 /config API_KEY \
  "In PhotoPrism: Settings, Account, Apps and Devices, Add."
connect Jellyfin JELLYFIN 'jellyfin' 8096 /config API_KEY \
  "In Jellyfin: Dashboard, API Keys, New API Key. Only Sabrina uses it."
connect qBittorrent QBITTORRENT 'qbittorrent' 8080 /config "USERNAME PASSWORD" \
  "The name and password you sign in to qBittorrent's page with."

list() {
  local title="$1"
  shift
  [[ $# -eq 0 ]] && return
  say ""
  say "$title"
  printf '  %s\n' "$@"
}
WORD="Connected"
[[ $CHECK -eq 1 ]] && WORD="Would connect"
list "$WORD:" "${ADDED[@]}"
list "Already set:" "${KEPT[@]}"
list "Not yet:" "${LATER[@]}"
list "Not running here:" "${ABSENT[@]}"
say ""

if [[ $CHECK -eq 1 ]]; then
  say "Nothing was changed."
  exit 0
fi
if [[ ! -s "$NEW" ]]; then
  say "Nothing new to save."
  exit 0
fi

# Written into the same file, because the container holds on to that one.
{
  [[ -s "$ENV_FILE" && -n "$(tail -c1 "$ENV_FILE")" ]] && printf '\n'
  cat "$NEW"
} >>"$ENV_FILE"

ANSWER=y
if [[ -t 0 ]]; then
  read -r -p "Kind Robots reads these when it starts. Restart it now? [Y/n] " ANSWER || ANSWER=n
fi
if [[ "${ANSWER:-y}" =~ ^[Yy] ]]; then
  docker restart "$APP" >/dev/null
  say "Restarted. Open Serendipity's Connections page and press Check all."
else
  say "Saved. They start working after the next restart of $APP."
fi
