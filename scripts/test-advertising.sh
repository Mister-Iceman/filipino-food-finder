#!/usr/bin/env bash
# Advertising configuration tests: prices, founding math, sales gate, recommender, FAQ.
# Needs only Node 22+ and this repo's TypeScript. Run: bash scripts/test-advertising.sh
set -euo pipefail
mkdir -p "$PWD/node_modules/.cache"
OUT=$(mktemp -d -p "$PWD/node_modules/.cache")  # inside the repo so imports resolve from node_modules
npx tsc --outDir "$OUT" --module es2022 --target es2022 --moduleResolution bundler --skipLibCheck --strict \
  lib/advertising/packages.ts lib/advertising/availability.ts lib/advertising/recommend.ts lib/advertising/faq.ts lib/advertising/interest.ts
node -e 'const fs=require("fs"),p=process.argv[1];for(const f of fs.readdirSync(p))if(f.endsWith(".js")){const x=p+"/"+f;fs.writeFileSync(x,fs.readFileSync(x,"utf8").replace(/from \x27\.\/([a-z]+)\x27/g,"from \x27./$1.js\x27"))}' "$OUT"
echo '{"type":"module"}' > "$OUT/package.json"
AD_JS_DIR="$OUT" node --test tests/advertising.test.mjs tests/advertising-interest.test.mjs
