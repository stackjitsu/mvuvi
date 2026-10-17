# 0003: Reporter Authentication and Validation Toolchain

**Status:** Accepted for MVUVI-01

## Context

The first application ticket needs a reproducible Next.js App Router scaffold and reporter-only email/password authentication, including durable sessions, email verification, password recovery, and a testable local email path. The API remains backend-owned and the reporter UI consumes it through the application API contract.

## Decision

- Use Next.js 16 App Router, React 19, TypeScript, and Tailwind CSS 4 with npm and Node.js 22 or newer.
- Use Better Auth for email/password credential hashing, verification and password-reset tokens, and database-backed sessions. Better Auth owns credential and session cryptography; Mvuvi owns the reporter-only role policy.
- Use PostgreSQL with Prisma ORM 7 and its PostgreSQL driver adapter for auth persistence. Keep the schema and migration in `prisma/`; the `user.role` column defaults to `reporter`, and the auth API does not accept caller-supplied role values.
- Send verification and password-reset messages through Nodemailer and configurable SMTP. MailDev runs locally on SMTP `127.0.0.1:1025` with its inbox at `http://127.0.0.1:1080`.
- Use Vitest for auth flow/contract tests and fast-check for bounded role-boundary fuzz checks. Use Prettier, ESLint, TypeScript, and Prisma validation for the remaining harness checks.
- Keep `harness.json` active only after schema validation, all seven executable check commands, and context/contract requirements are verified.

## Consequences

- The application requires a PostgreSQL service and `DATABASE_URL` to run persistent auth flows. In-memory Better Auth adapter tests exercise endpoint behavior but do not claim PostgreSQL integration.
- Local development can inspect verification and reset emails without configuring a hosted provider or credentials.
- Authenticated browser requests use HttpOnly cookies; no session token is written to browser local storage. Hosted HTTPS sets Secure cookies.
- Hosted deployment, real email delivery, and browser/device acceptance remain separate validation gates.

## References

- [Better Auth installation and Next.js integration](https://www.better-auth.com/docs/installation)
- [Better Auth Prisma adapter](https://www.better-auth.com/docs/adapters/prisma)
- [Better Auth email/password and email flows](https://www.better-auth.com/docs/authentication/email-password)
- [Prisma ORM PostgreSQL](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql)
