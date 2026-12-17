#!/bin/sh
# Creates the AgriDirect buckets (safe to run again).
# listing-photos and seller-media are public-read; uploads only through
# presigned URLs that the API gives to the owner.
set -eu

until mc alias set local http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null 2>&1; do
  echo "waiting for MinIO..."; sleep 2
done

for bucket in listing-photos seller-media; do
  mc mb --ignore-existing "local/$bucket"
  mc anonymous set download "local/$bucket"
done
mc mb --ignore-existing local/private
echo "buckets ready"
