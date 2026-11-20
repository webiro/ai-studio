# Backend (Laravel) — multi-stage, supports arm64 & amd64.
FROM composer:2 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --prefer-dist --no-interaction

FROM php:8.3-cli-alpine
RUN apk add --no-cache icu-dev libzip-dev zip oniguruma-dev \
    && docker-php-ext-install pdo_mysql bcmath intl zip pcntl opcache
COPY docker/backend/php.ini /usr/local/etc/php/conf.d/app.ini
WORKDIR /var/www/html
COPY --from=vendor /app/vendor ./vendor
COPY backend .
# Entrypoint installs frontend dist into the shared nginx volume at boot
COPY docker/backend/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh && php artisan config:clear || true
EXPOSE 8000
ENTRYPOINT ["/entrypoint.sh"]
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
