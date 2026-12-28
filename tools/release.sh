#!/bin/sh
# Makes a release: tools/release.sh 1.2.0
# Write the "## 1.2.0" section in CHANGELOG.md first. GitHub Actions does the rest.
set -eu
cd "$(dirname "$0")/.."
version=${1:?"usage: tools/release.sh X.Y.Z"}
grep -q "^## $version" CHANGELOG.md || { echo "CHANGELOG.md has no section for $version"; exit 1; }
git diff --quiet && git diff --cached --quiet || { echo "Commit your changes first"; exit 1; }
[ "$(node -p "require('./package.json').version")" = "$version" ] || {
  npm version "$version" --no-git-tag-version >/dev/null
  git commit -qam "Release $version"
}
git tag -a "v$version" -m "Dawdlemere $version"
git push origin main "v$version"
