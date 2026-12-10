# AGENTS.md: Scalekit xmcp MCP server (xmcp-scalekit-example)

TypeScript xmcp MCP server that Scalekit protects with OAuth 2.1: tools `whoami`, `save_note`, and `list_my_notes` scope data to the signed-in user's JWT `sub` after an MCP host completes Scalekit login. Entry point: `src/middleware.ts` (tools under `src/tools/`).

## How to run this example
1. Install Scalekit's MCP auth skill: `npx skills add scalekit-inc/authstack --skill add-mcp-oauth`, then read `.agents/skills/add-mcp-oauth/SKILL.md`. This example's code is complete, so only the skill's "Register the MCP server" step applies: it is the dashboard checklist for step 2.
   Done when: `.agents/skills/add-mcp-oauth/SKILL.md` exists.
2. The developer adds the MCP server in the Scalekit dashboard: MCP servers → Add MCP server, a name, dynamic client registration and Client ID Metadata Document (CIMD) on, and Server URL set to the Server URL below. They save it and keep the page open: its Resource ID (`res_…`) goes into `.env` next.
   Done when: they confirm it is saved.
3. Run `cp .env.example .env`. The developer pastes the `SCALEKIT_` values into `.env` themselves: the Resource ID from step 2, and the rest from Developers → Settings → API Credentials. Ask them for the other values in the env table, and write those in.
   Done when: `diff <(grep '^SCALEKIT_' .env.example) <(grep '^SCALEKIT_' .env) | grep -c '^>'` prints the same number as `grep -c '^SCALEKIT_' .env.example` (every one changed from the samples), and every required variable has a value. These commands print counts only; values stay in `.env`.
4. Run the "Setup and run" commands.
   Done when: the output matches "Expected output". Then the developer connects an MCP host to the MCP endpoint below (MCP Inspector: `npx @modelcontextprotocol/inspector`, transport Streamable HTTP) and signs in with the test login below.

When a run fails, give the developer the printed message and its next step. Fixes belong in their dashboard or `.env`; the code stays as cloned.

## Scalekit setup
| Setting | Value |
|---|---|
| Server URL | `http://localhost:3001` |
| MCP endpoint | `http://localhost:3001/mcp` |
| Test login | In a development environment, sign in with any `@example.com` email address. Scalekit's Test Organization sends it to the SSO simulator; fill in the form and submit |

Scopes the middleware requests: `openid profile email`. Tools also check optional RBAC permissions `notes:read` / `notes:write` when the access token carries a `permissions` claim (empty claim → allow any authenticated user). Configure those permissions under Authenticate → roles and permissions if you want to enforce them.

## Env vars (`cp .env.example .env`)
| Name | Where to get it | Required |
|---|---|---|
| `SCALEKIT_ENVIRONMENT_URL`, `SCALEKIT_CLIENT_ID`, `SCALEKIT_CLIENT_SECRET` | app.scalekit.com → Developers → Settings → API Credentials. The developer pastes these | yes |
| `SCALEKIT_RESOURCE_ID` | Dashboard → MCP servers → your server → Resource ID (`res_…`). The developer pastes it | yes |
| `BASE_URL` | Must match the Server URL above (no `/mcp`, no trailing slash). Sample already matches. Metadata `resource` uses this value | yes |
| `PORT` | Listen port. Sample `3001`. The xmcp HTTP runtime reads `process.env.PORT` (default 3001). Keep it aligned with `BASE_URL` | yes |

## Setup and run (from this folder)
```bash
npm ci
npm run build
npm start
```

## Expected output
`MCP Server running on http://localhost:3001/mcp` (or the same shape with your host). A request to the MCP endpoint with no token answers `401` with a `WWW-Authenticate` header naming `resource_metadata`, and that URL answers JSON naming `https://<your-env>/resources/<res_…>` with `resource` equal to the Server URL. After the host's sign-in, `whoami` returns the session (`userId` = JWT `sub`); `save_note` / `list_my_notes` keep notes per user.

## Scalekit calls
`@xmcp-dev/scalekit` `scalekitProvider` in `src/middleware.ts`: validates Bearer tokens with Scalekit JWKS, serves protected-resource metadata at `/.well-known/oauth-protected-resource` with `resource: BASE_URL`, and exposes `getSession()` inside tools. Audience / resource binding uses `SCALEKIT_RESOURCE_ID` and `BASE_URL`.

## How to adapt
- Add a tool: create a file under `src/tools/` following `whoami.ts` / `save-note.ts`, and scope data with `getSession().userId`.
- Require a permission on a tool: call `hasPermission(session, "notes:write")` (see `src/lib/permissions.ts`) and return an error string when missing.
- Deploy behind a public URL: set Server URL in the dashboard and `BASE_URL` in `.env` to the same public origin (no `/mcp`), set `PORT` if needed, rebuild and restart.

## Gotchas
- Audience mismatch: the Server URL in `.env` (`BASE_URL`) must match the dashboard's Server URL exactly. Do **not** put `/mcp` in Server URL — metadata `resource` is the base URL; the host connects to `/mcp`.
- Toggling dynamic client registration or CIMD in the dashboard: restart the server, since some frameworks cache the authorization server's details. Reconnect the MCP host after the toggle.
- `unexpected "iss" claim value`: a workspace created before 2026-10-21 issues tokens with the environment URL as issuer until Resource bound issuer is turned on for the MCP server (docs: Migrate to the new MCP spec).
- `SCALEKIT_RESOURCE_ID` is required so the server can advertise `registration_endpoint` for DCR.
- Default port is 3001 (`PORT` and xmcp runtime default). Keep `BASE_URL` on the same port.
- Stdio transport is not used: hosts must use Streamable HTTP against the MCP endpoint.
