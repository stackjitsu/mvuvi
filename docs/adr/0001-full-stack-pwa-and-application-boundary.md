# 0001: Full-Stack PWA and Application Boundary

**Status:** Accepted

## Context

Mvuvi needs a phone-first reporter experience and desktop-capable reviewer experience, with frontend/backend work coordinated through a shared, spec-driven application. The model service is developed separately.

## Decision

- Build the PWA with Next.js App Router, React, TypeScript, and Tailwind CSS.
- Use Next.js Route Handlers for the application API and keep browser clients behind that API.
- Use PostgreSQL for application records and private S3-compatible object storage for report photos.
- Run classification processing in a durable TypeScript worker separate from the web request process.
- Keep the external ML service behind a versioned backend adapter and contract.

## Consequences

- The app and worker may be separate deployable processes sharing application logic and persistence.
- The worker must recover accepted work across process restarts and avoid duplicate report effects.
- Database, object-storage, email, hosting, package-manager, and test-tool providers remain to be selected before deployment or validation commands are configured.
