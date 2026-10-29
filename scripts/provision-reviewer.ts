import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { Pool } from "pg";

export type ProvisionRequest = {
  userId: string;
  role: "reporter" | "reviewer";
  operator: string;
  reason: string;
  apply: boolean;
};
export function parseProvisionArgs(args: string[]): ProvisionRequest | null {
  const { values } = parseArgs({
    args,
    strict: true,
    allowPositionals: false,
    options: {
      "user-id": { type: "string" },
      role: { type: "string" },
      operator: { type: "string" },
      reason: { type: "string" },
      apply: { type: "boolean", default: false },
      help: { type: "boolean" },
    },
  });
  if (values.help) return null;
  const bounded = (s: string | undefined, max: number) => {
    const result = s?.trim();
    if (!result || [...result].length > max)
      throw new Error("Required bounded argument missing or invalid.");
    return result;
  };
  if (values.role !== "reporter" && values.role !== "reviewer")
    throw new Error("Only --role reviewer|reporter is supported.");
  return {
    userId: bounded(values["user-id"], 200),
    role: values.role,
    operator: bounded(values.operator, 200),
    reason: bounded(values.reason, 2000),
    apply: values.apply === true,
  };
}
export async function provisionReviewer(pool: Pool, request: ProvisionRequest) {
  const db = await pool.connect();
  try {
    await db.query(request.apply ? "BEGIN" : "BEGIN READ ONLY");
    const rows = await db.query(
      `SELECT role,"emailVerified" FROM "user" WHERE id=$1${request.apply ? " FOR UPDATE" : ""}`,
      [request.userId],
    );
    const user = rows.rows[0];
    if (
      !user ||
      !user.emailVerified ||
      !["reporter", "reviewer"].includes(user.role)
    )
      throw new Error(
        "Target must be an existing verified reporter or reviewer.",
      );
    const changed = user.role !== request.role;
    if (changed && request.apply) {
      await db.query('UPDATE "user" SET role=$1,"updatedAt"=$2 WHERE id=$3', [
        request.role,
        new Date(),
        request.userId,
      ]);
      await db.query(
        'INSERT INTO reviewer_provision_audit (id,"targetUserId",operator,reason,"previousRole","newRole","recordedAt","schemaVersion") VALUES ($1,$2,$3,$4,$5,$6,$7,1)',
        [
          randomUUID(),
          request.userId,
          request.operator,
          request.reason,
          user.role,
          request.role,
          new Date(),
        ],
      );
    }
    await db.query("COMMIT");
    return {
      mode: request.apply ? "apply" : "dry-run",
      action: changed
        ? request.role === "reviewer"
          ? "grant"
          : "revoke"
        : "no-op",
      previousRole: user.role as string,
      newRole: request.role,
    };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}
async function main() {
  const request = parseProvisionArgs(process.argv.slice(2));
  if (!request) {
    console.log(
      "Usage: provision-reviewer --user-id <opaque-id> --role reviewer|reporter --operator <id> --reason <text> [--apply]\nDefault dry-run reads only. Grant ONLY a dedicated verified staff account. Reviewer REPLACES reporter privileges. Revoke restores reporter role. Host DB credentials and OS access are administrative authority; operator is a supplied audit assertion. No user creation, verification, email, or public endpoint.",
    );
    return;
  }
  if (!process.env.DATABASE_URL)
    throw new Error(
      "DATABASE_URL is required from the trusted host environment.",
    );
  const { Pool } = await import("pg");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 5000,
  });
  try {
    console.log(JSON.stringify(await provisionReviewer(pool, request)));
  } finally {
    await pool.end();
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(() => {
    console.error(
      "Reviewer provisioning failed; no grant/revoke was confirmed. Check trusted operator diagnostics without exposing account data.",
    );
    process.exitCode = 1;
  });
