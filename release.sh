#!/usr/bin/env bash
# Ubuntu helper sent over SSH by deploy.sh. No credentials or database files.
set -euo pipefail
id=$1
digest=$2
[[ $id =~ ^release-[a-zA-Z0-9]{8}$ && $digest =~ ^[0-9a-f]{64}$ ]]
base=/opt/rajeshrajchal
deploy_home=$(getent passwd "${SUDO_UID:?Run through sudo}" | cut -d: -f6)
[[ $deploy_home == /* && $deploy_home != / ]]
stage=$deploy_home/stage-$id
target=$base/releases/$id
service=rajeshrajchal-backend
umask 022
exec 9>"$base/.deploy.lock"
flock -n 9 || { echo "Another deployment is running" >&2; exit 1; }
previous=$(readlink -e "$base/current")
[[ $previous == "$base"/releases/* && -s $previous/backend/app.jar && -s $previous/frontend/index.html ]]
echo "Previous release: $previous"
echo "New release: $target"
mkdir "$target"
cd "$target"
# Copy without following uploaded symlinks. Verify the installed copy before activation.
cp -R -P "$stage/backend" "$stage/frontend" "$stage/SHA256SUMS" .
[[ -z $(find . ! -type f ! -type d -print -quit) ]]
printf '%s  SHA256SUMS\n' "$digest" | sha256sum -c -
sha256sum -c SHA256SUMS
find backend frontend -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum -b | cmp - SHA256SUMS
[[ -s frontend/index.html && -s backend/app.jar ]]
chgrp --reference="$previous/backend/app.jar" backend/app.jar
chmod 640 backend/app.jar
find frontend -type d -exec chmod 755 {} +
find frontend -type f -exec chmod 644 {} +

switch_release() {
    ln -s "$1" "$base/.next-$id" && mv -Tf "$base/.next-$id" "$base/current"
}

healthy() {
    local host=www.rajeshrajchal.com
    local url=http://127.0.0.1
    for attempt in {1..30}; do
        if systemctl is-active --quiet "$service" &&
           [[ $(curl -fs --max-time 3 -H "Host: $host" "$url/api/health") == '{"status":"ok"}' ]] &&
           curl -fs --max-time 3 -H "Host: $host" "$url/" | cmp -s - "$base/current/frontend/index.html"; then
            return 0
        fi
        sleep 2
    done
    return 1
}

rollback() {
    trap - EXIT HUP INT TERM
    echo "Deployment failed. Restoring $previous" >&2
    cd "$base"
    if switch_release "$previous" && systemctl restart "$service" && healthy; then
        echo "Previous release restored." >&2
    else
        echo "Recovery failed. Inspect current and the backend journal immediately." >&2
    fi
    exit 1
}

switch_release "$target"
trap rollback EXIT
trap 'exit 1' HUP INT TERM
systemctl restart "$service"
healthy
trap - EXIT HUP INT TERM
echo "Active release: $target"
