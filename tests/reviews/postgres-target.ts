// No dotenv and no fallback to application/production connection variables.
export function disposableReviewTarget(
  env: Record<string, string | undefined>,
): string {
  const connectionString = env.REVIEW_TEST_DATABASE_URL;
  if (!connectionString)
    throw new Error(
      "REVIEW_TEST_DATABASE_URL is required; application DATABASE_URL is never used.",
    );
  const target = new URL(connectionString);
  const database = decodeURIComponent(target.pathname.slice(1));
  if (
    !["postgres:", "postgresql:"].includes(target.protocol) ||
    !/^mvuvi_review_disposable_[a-z0-9_]+$/.test(database) ||
    target.searchParams.has("options")
  ) {
    throw new Error(
      "Review integration requires a dedicated mvuvi_review_disposable_* database without connection options.",
    );
  }
  if (env.REVIEW_TEST_DISPOSABLE_ACK !== `authorized-disposable:${database}`) {
    throw new Error(
      "Explicit disposable database authorization acknowledgement is required.",
    );
  }
  return connectionString;
}
