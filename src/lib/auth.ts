import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { eq } from "drizzle-orm";

export const clerkEnabled =
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
  Boolean(process.env.CLERK_SECRET_KEY);

export const DEMO_USER_ID = "demo-user";
export const DEMO_USER_EMAIL = "demo@insightai.local";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  imageUrl: string | null;
}

/** Server-side user resolution with a key-free demo fallback. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!clerkEnabled) {
    return {
      id: DEMO_USER_ID,
      email: DEMO_USER_EMAIL,
      name: "Demo Researcher",
      imageUrl: null,
    };
  }

  const { currentUser } = await import("@clerk/nextjs/server");
  const user = await currentUser();
  if (!user) return null;

  const email = user.emailAddresses[0]?.emailAddress;
  if (!email) return null;

  return {
    id: user.id,
    email,
    name:
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.username ||
      null,
    imageUrl: user.imageUrl ?? null,
  };
}

export async function getSessionUserId(): Promise<string | null> {
  const user = await getSessionUser();
  return user?.id ?? null;
}

/** Idempotently ensure the PostgreSQL User row exists before writing files. */
export async function ensureUser(
  userId: string,
  email?: string | null,
): Promise<User> {
  const resolvedEmail =
    email ??
    (userId === DEMO_USER_ID
      ? DEMO_USER_EMAIL
      : `${userId}@users.insightai.local`);

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (existing) {
    if (email && existing.email !== email) {
      const [updated] = await db
        .update(users)
        .set({ email })
        .where(eq(users.id, userId))
        .returning();
      return updated;
    }
    return existing;
  }

  const [created] = await db
    .insert(users)
    .values({
      id: userId,
      email: resolvedEmail,
    })
    .onConflictDoNothing({ target: users.id })
    .returning();

  if (created) return created;

  const [fallback] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return fallback;
}

export async function getUserById(userId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user ?? null;
}