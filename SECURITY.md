# Security policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Use GitHub's
[private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
("Security" tab → "Report a vulnerability") for this repository.

Include steps to reproduce, the affected version/commit and the impact. You should receive a
response within 7 days.

## Supported versions

Only the latest commit on `main` receives fixes. Projects created from this template own their
own security maintenance: keep dependencies updated (Dependabot is pre-configured).

## Security features in this template

See [docs/authentication.md](docs/authentication.md) for details.

- Passwords hashed with bcrypt; never logged or returned.
- Short-lived access tokens kept in memory; refresh tokens in `HttpOnly`, `SameSite` cookies
  (`Secure` in production), scoped to `/api/v1/auth`.
- Refresh-token rotation with reuse detection; tokens are stored only as SHA-256 hashes.
- CSRF protection for cookie-authenticated endpoints (custom header + Origin check + SameSite).
- Role-based access control enforced on the server (REST and Socket.IO).
- Helmet security headers, strict CORS allow-list, request body size limit.
- Rate limiting on login/registration (per IP and per IP + email).
- Validation of every request and of all environment variables at startup.
- Structured logs with redaction of credentials, cookies and authorization headers.
- Integration tests refuse to run against any database whose name does not end in `_test`.
