#!/bin/sh
set -e
cd /app
npx --no-install tsc --module commonjs --target es2022 --moduleResolution node --esModuleInterop --strict --skipLibCheck --rootDir . --outDir /tmp/tier-plan-build src/lib/polar/tier-plan.ts tests/tier-plan.test.ts
node --test /tmp/tier-plan-build/tests/
