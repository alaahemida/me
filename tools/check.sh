#!/usr/bin/env bash
# Checks what is about to be public: no secrets, no private files, no test addresses, and the content rules on every page. Used by GitHub and before every publish.
set -uo pipefail; cd "$(dirname "$0")/.."; bad=0; say(){ echo "BAD  $1"; bad=1; }
files=$(git ls-files -co --exclude-standard 2>/dev/null || find . -type f -not -path './.git/*')
p=$(echo "$files" | grep -Ei '(^|/)(\.env(\..*)?|.*\.(pem|key|p12|pfx|sql|sqlite3?|db|log|map|bak[0-9]*|gs)|keys\.json|pass\.txt|snapshot\.json|plugins-server.*\.js|site-backup-.*\.json|.*PRIVATE.*|SECURITY_.*\.md)$' | grep -v '\.env\.example$'); [ -z "$p" ] || say "private files: $p"
[ -f app.js ] && grep -q 'api\.test\|plugins\.test/' app.js && say "test address in app.js"
grep -Eq 'PIN_H=(0[^;]*)?[1-9][0-9]{3,}' app.js && say "something made from the code is in app.js"
grep -Eq ' on(error|load|click|input|change|submit)=\\?["'"'"'`]' app.js && say "code inside a tag in app.js: the content rules stop it"
n=0; for f in $(echo "$files" | grep '\.html$' | grep -v '^tools/404\.html$'); do grep -q 'http-equiv="refresh"' "$f" && [ "$(wc -c <"$f")" -lt 600 ] && continue; grep -q 'Content-Security-Policy' "$f" || { say "no content rules: $f"; }; n=$((n+1)); grep -q "script-src[^;]*'unsafe-\(inline\|eval\)'" "$f" && say "scripts are open in $f"; done
if [ -n "${GITLEAKS:-}" ]; then "$GITLEAKS" git . -c .gitleaks.toml --redact=100 --no-banner || say "a secret is in the history"; "$GITLEAKS" dir . -c .gitleaks.toml --redact=100 --no-banner || say "a secret is in the files"; fi
[ $bad = 0 ] && echo "OK  $n pages, nothing private"; exit $bad
