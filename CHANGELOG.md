<!-- markdownlint-disable MD024 -->

# Changelog

All notable changes to Food Diary are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.11.1] - Dependency security & frontend verification

### Changed

- Frontend linting now enforces layer and slice import boundaries and prevents production code from importing test helpers
- Local development and CI now share verification commands for dependency installs, linting, builds, type checks and frontend tests
- Updated Terser and other frontend build dependencies

### Security

- Updated Vite, cross-spawn, tar and lint dependencies to address dependency security alerts

## [0.11.0] - Multi-item food logging

### Added

- Log several foods to a meal at once: search, pick, create or recognize products into a tray, then log them together. Opt-in per device via the "Log several foods at once" switch on the new Settings page
- Previous and next day arrows on the day switcher jump to the adjacent date without opening the calendar

### Changed

- The day switcher calendar opens below the app bar as a six-week grid, spanning the full width with larger day cells on a phone
- Calendar weeks start on Monday across the app
- The app reuses a recent auth status instead of checking it on every navigation, and a failed status request keeps the last known status
- When a session ends, the app redirects to the sign-in screen and returns to the current screen after signing in again
- TanStack Router Devtools render in development only when `VITE_APP_ROUTER_DEVTOOLS_ENABLED` is `true`

### Fixed

- Full-screen dialogs no longer scroll to a blank screen on iOS 27 Safari when a field is focused on open

## [0.10.0] - MCP client ID metadata documents

### Added

- MCP clients that identify themselves with a Client ID Metadata Document can connect with no configuration. On every sign-in, a consent page shows which client is asking for access and lets you approve or deny it; see [the docs](docs/guide/mcp-server.md)

### Changed

- **Existing MCP connections must sign in once after upgrading.** Refresh tokens issued by 0.9.2 or earlier are no longer accepted
- Every refresh now issues a new refresh token valid for another `Mcp__RefreshTokenLifetime`, so an MCP client that keeps using the server stays connected. Reusing a refresh token ends that connection
- The `Mcp__Clients__*` settings are now optional and needed only for MCP clients that connect with a client ID and secret
- CI now fails on stale or non-deduplicated Yarn lockfiles, and installs use `--immutable`

### Security

- Every response sends `Content-Security-Policy: frame-ancestors 'none'`, so no other site can show Food Diary inside a frame

## [0.9.2] - Router & Zod upgrades, AI suggestion fixes

### Changed

- Default photo recognition model is now `gpt-6-luna`, and recognition logs now include the model used
- Migrated frontend routing to TanStack Router
- Upgraded frontend form validation to Zod v4

### Fixed

- AI nutrition suggestions now fill nutrition fields that were cleared on the product form, instead of treating them as already filled
- The nutrition summary bar no longer covers the update app banner
- Disabled Npgsql GSS encryption in the compose connection strings, which removes a harmless `libgssapi_krb5` error logged at container startup

## [0.9.1] - Security fixes & CI hardening

### Security

- Restricted the build workflow's `GITHUB_TOKEN` permissions to `contents: read`
- Stopped logging user email addresses during auth status checks
- Resolved frontend Dependabot alerts by refreshing stale dependencies and bumping vulnerable transitive packages

### Fixed

- CI and docs now read the .NET SDK version from `global.json` instead of a separately pinned value, so it no longer drifts on SDK bumps

## [0.9.0] - MCP server & self-hosting setup

### Added

- Read-only MCP server at `/mcp` that lets Claude or any other MCP client read your food logs and products, with a built-in OAuth layer. It is off by default and enabled through the `Mcp__*` settings; see `docs/guide/mcp-server.md`
- `deploy/compose.yml`, a ready-made self-hosting setup that runs the released image with PostgreSQL and a Caddy reverse proxy that gets HTTPS certificates automatically

### Changed

- Hosting moved from Amvera Cloud to a self-hosted VPS running Dokploy
- The Docker image now applies database migrations on start, before the API. A container whose `ConnectionStrings__Default` is unset or unreachable now exits non-zero instead of starting and serving
- Reorganized the documentation: the README now focuses on what the app is and how to get started, with deployment, configuration, MCP, development and release guides moved to `docs/` and `CONTRIBUTING.md`
- Backend component tests now use Testcontainers v4

### Removed

- The root `docker-compose.yml`, which built the image from source for `localhost` only. Self-host with `deploy/compose.yml` instead

## [0.8.0] - React 19, MUI v9 & AI photo zoom

### Added

- Pan and zoom the suggested photo when adding a note via AI-based product recognition

### Changed

- Upgraded MUI from v6 to v9
- Selecting a day in the date switcher now requires confirming with OK, due to the MUI v9 upgrade
- Upgraded frontend to React 19
- Migrated frontend lint tooling to ESLint 10's flat config format

## [0.7.0] - Deployment configuration changes

### Changed

- `Dockerfile` now uses `CMD` instead of `ENTRYPOINT` for launching the application

### Removed

- `App__ForwardHttpsSchemeManuallyForAllRequests` configuration option — the HTTPS
  scheme behind a reverse proxy is now handled by ASP.NET Core's
  `ASPNETCORE_FORWARDEDHEADERS_ENABLED`
- `App__Logging__UseYandexCloudLogsFormat` configuration option and its log formatter

## [0.6.1] - Backend dependency cleanup & .NET 10 migration

### Changed

- Backend runtime requirement bumped from .NET 8 to .NET 10
- Backend dependencies centralized via NuGet central package management; compiler warnings are now treated as errors
- Removed MediatR, AutoMapper, and FluentAssertions in favor of plain C# equivalents

## [0.6.0] - Product AI nutrition suggestions

### Added

- AI-powered nutrition suggestions on the product form: suggest calories, protein, fat, and carb values from a product name

### Changed

- Nutrition input measurement units moved from input adornments to field labels, freeing up input space

## [0.5.0] - Node.js 24 & minor packages bump

### Added

- Supply chain attacks protection via `npmMinimalAgeGate`

### Changed

- Updated yarn to 4.16.0
- Switched back from pnp to node_modules for compatibility with latest Node.js
- Updated Node.js runtime requirement to 24+

### Fixed

- Existing dependencies are bumped to the latest minor / patch versions
- Existing GHA workflows no longer show Node.js 20 deprecation warnings

## [0.4.0] - AI recognition improvements and release automation

### Added

- Release automation via GitHub Actions: automated tagging, Docker Hub publishing, and GitHub release creation
- Configurable OpenAI model via `Integrations:OpenAI:Model` setting (defaults to `gpt-5.4-mini`)

### Changed

- Calories now use `decimal` precision to preserve product-label accuracy
- Image content-type validation is now case-insensitive per RFC 2045 (accepts `image/JPEG`, `IMAGE/PNG`, etc.)
- Improved food recognition prompts with explicit per-rule guidelines for handling labels, product photos, and multiple images

### Fixed

- Note recognition no longer crashes when OpenAI returns fractional calorie values
- Note recognition no longer crashes when OpenAI returns string values in numeric fields
- Images with no recognizable food product now return HTTP 400 (user error) instead of HTTP 500 (server error), with a clear validation message
- AI recognition is now ~4x faster
