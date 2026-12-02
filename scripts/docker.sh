#!/bin/sh
set -e

if [ ! -f /app/.initialized ]; then
  echo ""
  echo "Warning: If migrating to version v1.3.0 or higher, it is necessary to manually execute the SQL file."
  echo "https://github.com/world56/personal-website/blob/main/scripts/sql/post_type.sql"
  echo ""
  echo "Warning: If migrating to version v2.0.0 or higher, Need to update nginx configuration."
  echo "https://github.com/world56/personal-website/blob/main/scripts/nginx/server_actions.conf"
  echo ""
  touch /app/.initialized
fi

echo "Applying database schema..."
export PRISMA_CLI="/opt/prisma/node_modules/.bin/prisma"
export NODE_PATH="/opt/prisma/node_modules${NODE_PATH:+:$NODE_PATH}"
node ./scripts/prisma.mjs push-only

echo "Starting server..."
"$@" &
server_pid=$!

node ./scripts/refresh.mjs || echo "Page refresh did not finish."

wait "$server_pid"
