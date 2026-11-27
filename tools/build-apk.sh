#!/usr/bin/env bash
# Build a signed, installable CoffeeVault APK without installing Node/Java/Android SDK on the host.
# Everything runs in a container (podman or docker). Output: ./apk/CoffeeVault-<version>.apk
#
# The signing key is created once in ~/.config/coffeevault/ and MUST be kept (back it up!).
# Android only installs an update if it is signed with the same key as the installed app;
# a different key means uninstall → all app data is lost.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KEYDIR="${COFFEEVAULT_KEYDIR:-$HOME/.config/coffeevault}"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/coffeevault-build"
IMAGE=coffeevault-android

if command -v podman >/dev/null; then CT=podman; USERNS=(--userns=keep-id); else CT=docker; USERNS=(--user "$(id -u):$(id -g)"); fi

mkdir -p "$KEYDIR" "$CACHE/gradle" "$CACHE/npm" "$ROOT/apk"
chmod 700 "$KEYDIR"

if ! $CT image exists "$IMAGE" 2>/dev/null && ! $CT image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "==> Building container image (first run only, a few minutes)…"
  $CT build -t "$IMAGE" -f "$ROOT/tools/android-build.Containerfile" "$ROOT/tools"
fi

run() {
  $CT run --rm "${USERNS[@]}" \
    -v "$ROOT:/work:z" -v "$KEYDIR:/keys:z" -v "$CACHE/gradle:/gradle:z" -v "$CACHE/npm:/npm:z" \
    -e GRADLE_USER_HOME=/gradle -e npm_config_cache=/npm -e HOME=/tmp \
    -e CV_KEYSTORE_FILE=/keys/release.jks -e CV_KEY_ALIAS=coffeevault \
    --env-file "$KEYDIR/keystore.env" \
    -w /work/app "$IMAGE" bash -euo pipefail -c "$1"
}

if [ ! -f "$KEYDIR/release.jks" ]; then
  echo "==> Creating signing key in $KEYDIR (one time)…"
  PASS="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)"
  umask 077
  printf 'CV_KEYSTORE_PASSWORD=%s\n' "$PASS" > "$KEYDIR/keystore.env"
  run 'keytool -genkeypair -keystore /keys/release.jks -storetype PKCS12 -alias coffeevault \
        -keyalg RSA -keysize 4096 -validity 36500 -storepass "$CV_KEYSTORE_PASSWORD" \
        -dname "CN=CoffeeVault" >/dev/null'
fi

echo "==> Building app…"
run '
  npm ci --no-fund --no-audit --loglevel=error
  npm test
  npm run build
  npx cap sync android
  cd android && ./gradlew --no-daemon -q assembleRelease
'

VERSION="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$ROOT/app/package.json" | head -1)"
OUT="$ROOT/apk/CoffeeVault-$VERSION.apk"
cp "$ROOT/app/android/app/build/outputs/apk/release/app-release.apk" "$OUT"
echo
echo "Hotovo: $OUT"
