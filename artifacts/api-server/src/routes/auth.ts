import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, otpTokensTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { sendOtpEmail } from "../lib/mailer";
import { requireAuth } from "../lib/auth";

const router = Router();

// Login
router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  req.session.user = { id: user.id, email: user.email, name: user.name, role: user.role as "admin" | "client" };
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    bio: user.bio,
    profilePictureUrl: user.profilePictureUrl,
    isVerified: user.isVerified,
  });
});

// Logout
router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// Get current user
router.get("/auth/me", requireAuth, async (req, res) => {
  const user = req.session.user!;
  const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.id));
  if (!dbUser) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role: dbUser.role,
    bio: dbUser.bio,
    profilePictureUrl: dbUser.profilePictureUrl,
    isVerified: dbUser.isVerified,
    stripeCustomerId: dbUser.stripeCustomerId,
    createdAt: dbUser.createdAt.toISOString(),
  });
});

// Forgot password — send OTP
router.post("/auth/forgot-password", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: "Email required" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  // Always return success to prevent enumeration
  if (user) {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min
    await db.insert(otpTokensTable).values({ userId: user.id, token: otp, expiresAt });
    await sendOtpEmail(user.email, user.name, otp).catch(() => {});
  }
  res.json({ ok: true, message: "If that email exists, a reset code has been sent" });
});

// Reset password with OTP
router.post("/auth/reset-password", async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    res.status(400).json({ error: "email, otp, and newPassword required" });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (!user) {
    res.status(400).json({ error: "Invalid code" });
    return;
  }
  const now = new Date();
  const [token] = await db
    .select()
    .from(otpTokensTable)
    .where(
      and(
        eq(otpTokensTable.userId, user.id),
        eq(otpTokensTable.token, otp),
        eq(otpTokensTable.used, false),
        gt(otpTokensTable.expiresAt, now)
      )
    );
  if (!token) {
    res.status(400).json({ error: "Invalid or expired code" });
    return;
  }
  const hash = await bcrypt.hash(newPassword, 12);
  await db.update(usersTable).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(usersTable.id, user.id));
  await db.update(otpTokensTable).set({ used: true }).where(eq(otpTokensTable.id, token.id));
  res.json({ ok: true });
});

// Update profile
router.patch("/auth/profile", requireAuth, async (req, res) => {
  const { name, bio, profilePictureUrl, currentPassword, newPassword } = req.body;
  const userId = req.session.user!.id;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (name !== undefined) updates.name = name;
  if (bio !== undefined) {
    if (bio && bio.length > 100) {
      res.status(400).json({ error: "Bio must be 100 characters or less" });
      return;
    }
    updates.bio = bio;
    // Mark verified if they have a bio
    if (bio && bio.length > 0) updates.isVerified = true;
  }
  if (profilePictureUrl !== undefined) updates.profilePictureUrl = profilePictureUrl;

  if (currentPassword && newPassword) {
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(400).json({ error: "Current password is incorrect" });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: "New password must be at least 8 characters" });
      return;
    }
    updates.passwordHash = await bcrypt.hash(newPassword, 12);
  }

  const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, userId)).returning();
  req.session.user = { id: updated.id, email: updated.email, name: updated.name, role: updated.role as "admin" | "client" };
  res.json({
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    bio: updated.bio,
    profilePictureUrl: updated.profilePictureUrl,
    isVerified: updated.isVerified,
  });
});

export default router;
