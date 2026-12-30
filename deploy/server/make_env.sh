#!/bin/sh
# Writes .env with fresh secrets. Never prints them. Refuses to overwrite.
set -eu
[ -e .env ] && { echo ".env exists; not overwriting"; exit 1; }
HOST="${1:?usage: make_env.sh <hostname>}"
PW=$(openssl rand -hex 24)
umask 077
cat > .env <<ENV
MONGO_PASSWORD=$PW
APP_ENV=production
APP_NAME=Employee Management System
MONGO_URL=mongodb://emsadmin:$PW@ems-mongo:27017/?authSource=admin
DB_NAME=ems_db
MONGO_TEST_DB_NAME=ems_test_db
JWT_SECRET_KEY=$(openssl rand -base64 48 | tr -d '\n/+=')
BCRYPT_ROUNDS=12
ALLOWED_ORIGINS=https://$HOST
ENV
echo "wrote .env"
