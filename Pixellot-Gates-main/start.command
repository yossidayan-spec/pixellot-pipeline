#!/bin/bash
set -e
cd "$(dirname "$0")"
echo "🔨 Building Pixellot Pipeline..."
/opt/homebrew/bin/node node_modules/.bin/next build && echo "🚀 Starting Pixellot Pipeline..." && /opt/homebrew/bin/node node_modules/.bin/next start
