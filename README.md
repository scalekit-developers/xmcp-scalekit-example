# xmcp + Scalekit per-user MCP Auth

A working MCP server built with [xmcp](https://xmcp.dev) and secured with [Scalekit](https://scalekit.com) OAuth 2.1. Teammates share one server URL; each person signs in individually and sees only their own data. Scalekit handles OAuth for the MCP host, so the code never stores a token.

**Apps:** MCP host (Inspector, Cursor, Claude) · **Scalekit:** MCP server registration, DCR, JWT/JWKS token verification, optional RBAC permissions

## Run it with your agent

Paste this into your coding agent (Claude Code, Codex, Cursor…). It clones the repo if you haven't:

```text
Run the Scalekit example at https://github.com/scalekit-developers/xmcp-scalekit-example.
If the current folder isn't this example in a clone of that repo, run
`git clone https://github.com/scalekit-developers/xmcp-scalekit-example.git` and `cd xmcp-scalekit-example`.
Then install Scalekit's setup skill there with
`npx skills add scalekit-inc/authstack --skill add-mcp-oauth`,
and follow "How to run this example" in that folder's AGENTS.md.
```

Your agent asks you to paste your Scalekit API credentials into `.env` yourself, so they never pass through the chat.

**Expected result:** the server listens on port 3001 at `/mcp`. An unauthenticated call returns **401** with `resource_metadata`. After you connect an MCP host and sign in with any `@example.com` address in a development environment, `whoami` shows your user id; `save_note` / `list_my_notes` keep notes per user.

Your agent reads [`AGENTS.md`](AGENTS.md) for the connections, env vars, expected output, safe-first-run rules and gotchas.

## Prerequisites
- Node.js 22 or newer
- A [Scalekit](https://app.scalekit.com) account ([sign up](https://scalekit.com) if you do not have one)
- At least one [auth method](https://docs.scalekit.com/mcp/auth-methods/social/) enabled (Google, GitHub, passwordless, enterprise SSO, or [custom auth](https://docs.scalekit.com/mcp/auth-methods/custom-auth/))

## Run it yourself
Clone the repo:

```bash
git clone https://github.com/scalekit-developers/xmcp-scalekit-example.git
cd xmcp-scalekit-example
```

1. In the Scalekit dashboard, open **MCP servers → Add MCP server**. Give it a name, turn **dynamic client registration** and **Client ID Metadata Document (CIMD)** on, and set **Server URL** to `http://localhost:3001` (the **base** URL — not `/mcp`). Save and copy the **Resource ID** (`res_…`).
2. `cp .env.example .env`, then paste Environment URL, Client ID, Client Secret (Developers → Settings → API Credentials) and the Resource ID. Keep `BASE_URL=http://localhost:3001` and `PORT=3001`.
3. Install, build, and start:

   ```bash
   npm ci
   npm run build
   npm start
   ```

   For local iteration, `npm run dev` watches and reloads; AGENTS.md uses the production pair for a stable background process.
4. Connect an MCP host to `http://localhost:3001/mcp` (Inspector: `npx @modelcontextprotocol/inspector`, transport Streamable HTTP). Sign in with any `@example.com` email in a development environment, then call **`whoami`**, **`save_note`**, and **`list_my_notes`**.

## What this demo does

- Serves an MCP server over Streamable HTTP at `/mcp`
- Validates Bearer tokens issued by Scalekit using JWKS
- Exposes OAuth discovery endpoints for MCP clients (Cursor, Claude Code, MCP Inspector)
- Provides per-user notes tools (`save_note`, `list_my_notes`) scoped by JWT `sub`
- Enforces RBAC permissions (`notes:read`, `notes:write`) when they appear in the access token
- Includes `whoami` to inspect the authenticated session, roles, and permissions

## Project structure

| File | Purpose |
|------|---------|
| `src/lib/notes-store.ts` | Per-user notes persistence keyed by JWT `sub` |
| `src/lib/permissions.ts` | `hasPermission()` helper for RBAC checks in tools |
| `src/middleware.ts` | Wires the official Scalekit plugin |
| `src/tools/whoami.ts` | Returns the authenticated user session (`userId` = JWT `sub`) |
| `src/tools/save-note.ts` | Saves a note for the current user |
| `src/tools/list-my-notes.ts` | Lists notes for the current user only |
| `xmcp.config.ts` | Enables Streamable HTTP transport |
| `AGENTS.md` | Steps and rules for a coding agent |

## How per-user identity works

After a teammate authenticates, Scalekit issues an MCP access token. The middleware validates it and exposes the session to tools via `getSession()`; `session.userId` is the JWT `sub`. Notes live in `.data/notes.json`, keyed by `userId`.

## RBAC permissions (optional)

| Permission | Tool | Effect |
| --- | --- | --- |
| `notes:read` | `list_my_notes` | List the caller's notes |
| `notes:write` | `save_note` | Save a note for the caller |

Create those permissions and roles in the Scalekit dashboard ([create roles and permissions](https://docs.scalekit.com/authenticate/authz/create-roles-permissions/)), assign them to members, and reconnect hosts so new tokens carry `permissions`. If the token has **no** `permissions` claim, tools allow any authenticated user (per-user isolation still applies).

## Two-user verification

1. **Alice** connects to `http://localhost:3001/mcp`, signs in, calls `save_note` with `"Alice was here"`, then `list_my_notes`.
2. **Bob** connects the same URL with a different Scalekit account; `list_my_notes` is empty until Bob saves his own note.

## How the auth works

```ts
import { scalekitProvider } from "@xmcp-dev/scalekit";

export default scalekitProvider({ ... });
```

The `@xmcp-dev/scalekit` plugin serves protected-resource and authorization-server metadata, validates Bearer tokens with Scalekit JWKS, and exposes `getSession()` / `getClient()` inside tools. Per-user scoping and RBAC live in `src/lib/`.

## Related

- [xmcp documentation](https://xmcp.dev/docs)
- [Scalekit MCP Auth quickstart](https://docs.scalekit.com/authenticate/mcp/quickstart)
- [Scalekit xmcp quickstart](https://docs.scalekit.com/authenticate/mcp/xmcp-quickstart)
- [MCP Authorization spec](https://modelcontextprotocol.io/specification/2025-03-26/basic/authorization)
