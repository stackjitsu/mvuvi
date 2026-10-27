function argValue(name: string): string | null {
  const index = process.argv.indexOf(`--${name}`);
  if (index < 0) return null;
  return process.argv[index + 1] ?? null;
}

const email = argValue("email")?.trim().toLowerCase();
if (!email) {
  console.error(
    "reviewer.provision.missing_email\nUsage: npm run reviewer:provision -- --email reviewer@example.org",
  );
  process.exit(1);
}

const { prisma } = await import("@/db/client");
const existing = await prisma.user.findUnique({ where: { email } });

if (!existing) {
  console.error(
    `reviewer.provision.user_not_found\nNo account exists for ${email}. Register the reviewer account first, verify it, then run this command again.`,
  );
  process.exit(1);
}

if (!existing.emailVerified) {
  console.error(
    `reviewer.provision.email_unverified\nVerify ${email} before granting reviewer access.`,
  );
  process.exit(1);
}

const updated = await prisma.user.update({
  where: { email },
  data: { role: "reviewer" },
});

console.log(
  `reviewer.provision.ok\n${updated.email} is now a reviewer (user ${updated.id}).`,
);

export {};
