#!/bin/sh
set -eu

cd "$(dirname "$0")"
if [ -e ../platform/.env ] || [ -e ../web/.env ]; then
    echo 'Ya existe un archivo .env; no se sobrescribió.' >&2
    exit 1
fi

umask 077
jwt_secret=$(openssl rand -hex 32)
api_key=$(openssl rand -base64 32)
web_key=$(openssl rand -base64 32)
admin_password=$(openssl rand -hex 20)

cat > ../platform/.env <<EOF
APP_NAME="SYSCON Commerce Test"
APP_ENV=local
APP_KEY=base64:${api_key}
APP_DEBUG=false
APP_URL=http://api:8000
WEB_URL=http://localhost:8081
DB_CONNECTION=sqlite
DB_DATABASE=/data/syscon.sqlite
SESSION_DRIVER=file
CACHE_STORE=file
QUEUE_CONNECTION=sync
JWT_SECRET=${jwt_secret}
SERVICE_TOKEN=$(openssl rand -hex 32)
ADMIN_EMAIL=admin@localhost
ADMIN_PASSWORD=${admin_password}
MAIL_MAILER=log
PAYMENT_SANDBOX=false
RUC_LOOKUP_DRIVER=none
SUNAT_AUTO_ISSUE=false
EOF

cat > ../web/.env <<EOF
APP_NAME=SYSCON
APP_ENV=local
APP_KEY=base64:${web_key}
APP_DEBUG=false
APP_URL=http://localhost:8081
APP_LOCALE=es
APP_FALLBACK_LOCALE=es
SESSION_DRIVER=file
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=false
CACHE_STORE=file
QUEUE_CONNECTION=sync
MAIL_MAILER=log
PLATFORM_API_URL=http://api:8000
JWT_SECRET=${jwt_secret}
EOF

echo 'Archivos de prueba creados en web/.env y platform/.env.'
echo 'La contraseña de admin quedó guardada solo en platform/.env.'
