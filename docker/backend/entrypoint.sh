#!/bin/sh
# Idempotent boot: cache config, run migrations, then exec the main command.
set -e
cd /var/www/html

if [ "$APP_ENV" != "local" ]; then
  php artisan config:cache || true
fi

# Wait for MySQL (healthcheck already gates us, this is belt & braces)
php artisan migrate --force || echo "WARN: migration failed, will retry on next boot"

exec "$@"
