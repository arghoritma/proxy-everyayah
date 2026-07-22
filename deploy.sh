#!/usr/bin/env bash
set -euo pipefail

echo "Building..."
npm run build

echo "Restarting PM2..."
pm2 startOrRestart ecosystem.config.cjs

echo "Done."
