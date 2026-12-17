#!/bin/sh
# Runs once, the first time the PostgreSQL volume is created.
# Two databases with their own users: the API can never touch Keycloak's tables.
# Passwords come from .env (letters and digits only, so no quoting problems).
set -eu

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<EOSQL
CREATE ROLE agridirect LOGIN PASSWORD '${AGRIDIRECT_DB_PASSWORD}';
CREATE DATABASE agridirect OWNER agridirect;
CREATE ROLE keycloak LOGIN PASSWORD '${KEYCLOAK_DB_PASSWORD}';
CREATE DATABASE keycloak OWNER keycloak;
EOSQL
