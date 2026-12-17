# Feature: Frontend hot reload in Docker

**Status:** done
**Date:** 2026-12-17

## Who needs it and why
Anyone working on the app. The `frontend` container serves the built app, so every change needed a rebuild. Node is not installed on the host, so the dev server runs in Docker too.

## What the user does (step by step)
1. Start the stack (`./scripts/stack.sh up`) if the API is needed.
2. Run `./scripts/stack.sh dev`, or menu option `d`.
3. Open <http://localhost:8081>. Save a file in `frontend/`: the page updates by itself.
4. Use <http://localhost:8080> (`rebuild frontend`) to check the real build.

## What is shown
Nothing new in the app; this is a developer tool.

## What is stored
Nothing. The container works on the `frontend/` folder (mounted), so packages go to `frontend/node_modules` (ignored by git).

## Works offline? How?
Not relevant. The container does not call the network except to install packages on first start.

## Out of scope
Production. Images stay built in GitHub Actions and the service has a Compose profile (`dev`) so `up` never starts it. Phone testing through Expo Go.

## Open questions
None.
