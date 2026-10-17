# 01: Reporter accounts

**What to build:** A community reporter can create and recover an account, sign in, and securely access the reporter experience. Public registration grants reporter permissions only.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] A reporter can register with email and password and complete email verification.
- [ ] A reporter can sign in, sign out, and reset a forgotten password.
- [ ] Development email delivery can be exercised with a local email-testing service.
- [ ] Public registration cannot create reviewer or administrator privileges.
- [ ] Authenticated requests identify the reporter consistently for later ownership checks.
- [ ] The approved Next.js/TypeScript/Tailwind application scaffold is reproducible from its package manifest.
- [ ] All seven required harness validation commands are configured and executable; the manifest becomes active only after the configured commands and context requirements are verified.
- [ ] Automated checks cover successful flows, invalid credentials, verification/reset flow, and role escalation attempts.
