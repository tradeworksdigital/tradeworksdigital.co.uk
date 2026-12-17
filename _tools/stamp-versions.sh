#!/bin/sh
# Sets ?v= on every page to a fingerprint of each shared file, so browsers fetch a file again
# exactly when it changes. Run before committing: _tools/stamp-versions.sh
# (_tools/ starts with "_", so GitHub Pages does not publish it.)
cd "$(dirname "$0")/.." || exit 1
for f in site.css site.js consent.js feedback.js; do
  [ -f "$f" ] || continue
  h=$(shasum "$f" | cut -c1-8)
  perl -pi -e "s/\Q$f\E\?v=[A-Za-z0-9]+/$f?v=$h/g" ./*.html
done
