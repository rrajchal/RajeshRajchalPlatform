#!/usr/bin/env bash
# Run from Git Bash on the Windows development machine.
set -euo pipefail
cd "$(dirname "$0")"
server=portfolio-deploy
case "${1:-}" in
    --check) mode=check ;;
    "") mode=deploy ;;
    *) echo "Usage: ./deploy.sh [--check]" >&2; exit 2 ;;
esac
bash -n release.sh
(cd backend && ./gradlew --rerun-tasks test bootJar)
(cd frontend && npm test && npm run build)

shopt -s nullglob
jars=()
for jar in backend/build/libs/*.jar; do
    [[ $jar == *-plain.jar ]] || jars+=("$jar")
done
if (( ${#jars[@]} != 1 )); then
    echo "Expected one executable JAR. Check backend/build/libs for stale versions." >&2
    exit 1
fi
mkdir -p build
package=$(mktemp -d build/release-XXXXXXXX)
id=$(basename "$package")
mkdir "$package/backend"
cp "${jars[0]}" "$package/backend/app.jar"
cp -R frontend/dist "$package/frontend"
(
    cd "$package"
    test -s frontend/index.html
    test -s backend/app.jar
    if [[ -n $(find frontend \( ! -type f ! -type d \) -print -quit) ||
          -n $(find frontend \( -iname '*.db*' -o -name '.env*' -o -name '*.pem' -o -name '*.key' \) -print -quit) ]]; then
        echo "Unexpected files in frontend output" >&2
        exit 1
    fi
    find backend frontend -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum -b > SHA256SUMS
    sha256sum -c SHA256SUMS
)
echo "Verified local package: $package"
[[ $mode == check ]] && exit 0

echo "Deploying the current working tree to $server. Review changes including any local public resume PDF."
git status --short
read -r -p "Type deploy to switch production to $id: " answer
[[ $answer == deploy ]] || exit 1
digest=$(sha256sum "$package/SHA256SUMS" | cut -d ' ' -f1)
# Stream binary data without a terminal. Only extract into a fresh private directory.
echo "Uploading $id over SSH..."
if ! tar -C "$package" -cf - backend frontend SHA256SUMS |
    ssh -T "$server" "mkdir -m 700 stage-$id && cd stage-$id && tar -xf - && sha256sum -c SHA256SUMS"; then
    echo "Upload or verification failed. Activation skipped. Retry with ./deploy.sh." >&2
    exit 1
fi
# Pass the locally reviewed script as a single quoted argument. Reserve stdin for sudo.
script=$(tr -d '\r' < release.sh)
script=${script//\'/\'\\\'\'}
MSYS2_ARG_CONV_EXCL='*' ssh -t "$server" "sudo bash -c '$script' release '$id' '$digest'"
echo "Check https://www.rajeshrajchal.com and its API button from a browser."
