# 0001 – Self-hosted stack: Rust, PostgreSQL, Keycloak, MinIO, Expo PWA

**Status:** accepted
**Date:** 2026-12-17

## Context

A first proposal used Next.js, Supabase and Vercel. Their monthly fees grow with use and were judged too expensive for a pilot in Cameroon.

## Decision

- API: Rust (Axum, SQLx) on PostgreSQL 17.
- Sign-in: Keycloak 26 with our own phone + one-time code extension (`backend/keycloak/phone-otp/`), because the community plugin only supports Keycloak 21.
- Files: MinIO (S3 API).
- App: React Native + Expo, exported to the web as an installable PWA. Play Store maybe later from the same code.
- Hosting: all containers on one small VPS with Docker Compose, Caddy in front. Images are built in GitHub Actions, never on the server.

## Why

Fixed monthly cost (a few euros for the server), no per-user fees, and every part can move to another host.

## Consequences

We run the server ourselves: updates, backups, monitoring. The 4 GB server is a tight fit, so every container has a memory limit.
