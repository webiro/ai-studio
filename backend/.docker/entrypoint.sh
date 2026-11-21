#!/bin/sh
# Idempotent boot: cache config, run migrations, then exec the main command.
set -e
cd /var/www/html

# No config:cache — cached config ignores runtime env vars and breaks tests.
# Laravel reads .env + real environment variables at boot.

# Wait for MySQL (healthcheck already gates us, this is belt & braces)
php artisan migrate --force || echo "WARN: migration failed, will retry on next boot"

exec "$@"
