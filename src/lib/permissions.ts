import type { Session } from "@xmcp-dev/scalekit";

function claimStrings(session: Session, name: string): readonly string[] {
  const value = (session.claims as unknown as Record<string, unknown>)[name];
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

/** Permissions from the access token's `permissions` claim. */
export function getPermissions(session: Session): readonly string[] {
  return claimStrings(session, "permissions");
}

/** Roles from the access token's `roles` claim. */
export function getRoles(session: Session): readonly string[] {
  return claimStrings(session, "roles");
}

/**
 * Returns true when the session includes the permission.
 * If the token has no permissions claim (RBAC not configured), authenticated
 * users are allowed so per-user isolation demos still work out of the box.
 */
export function hasPermission(session: Session, permission: string): boolean {
  const permissions = getPermissions(session);
  if (!permissions || permissions.length === 0) {
    return true;
  }
  return permissions.includes(permission);
}

export function missingPermissionMessage(permission: string): string {
  return `Missing ${permission} permission. Assign a role that includes this permission in Scalekit, then reconnect your MCP client.`;
}