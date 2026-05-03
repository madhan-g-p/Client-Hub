import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, projectsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";
import { sendWelcomeEmail } from "../lib/mailer";

const router = Router();

// List all clients (admin only)
router.get("/clients", requireAdmin, async (req, res) => {
  const clients = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "client"))
    .orderBy(desc(usersTable.createdAt));

  res.json(clients.map(formatUser));
});

// Get client detail with project history (admin only)
router.get("/clients/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const [client] = await db.select().from(usersTable).where(and(eq(usersTable.id, id), eq(usersTable.role, "client")));
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  const projects = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.clientId, id))
    .orderBy(desc(projectsTable.createdAt));

  res.json({ ...formatUser(client), projects: projects.map(formatProject) });
});

// Create a client account (admin only)
router.post("/clients", requireAdmin, async (req, res) => {
  const { name, email, tempPassword } = req.body;
  if (!name || !email || !tempPassword) {
    res.status(400).json({ error: "name, email, and tempPassword required" });
    return;
  }
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (existing) {
    res.status(409).json({ error: "Email already exists" });
    return;
  }
  const passwordHash = await bcrypt.hash(tempPassword, 12);
  const [client] = await db
    .insert(usersTable)
    .values({ name, email: email.toLowerCase(), passwordHash, role: "client" })
    .returning();

  await sendWelcomeEmail(client.email, client.name, tempPassword).catch(() => {});
  res.status(201).json(formatUser(client));
});

// Update client (admin only)
router.patch("/clients/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { name, email } = req.body;

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (name) updates.name = name;
  if (email) updates.email = email.toLowerCase();

  const [updated] = await db.update(usersTable).set(updates).where(and(eq(usersTable.id, id), eq(usersTable.role, "client"))).returning();
  if (!updated) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.json(formatUser(updated));
});

// Delete client (admin only)
router.delete("/clients/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(usersTable).where(and(eq(usersTable.id, id), eq(usersTable.role, "client")));
  res.status(204).send();
});

// Reset client password (admin only)
router.post("/clients/:id/reset-password", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { newPassword } = req.body;
  if (!newPassword) {
    res.status(400).json({ error: "newPassword required" });
    return;
  }
  const hash = await bcrypt.hash(newPassword, 12);
  const [updated] = await db
    .update(usersTable)
    .set({ passwordHash: hash, updatedAt: new Date() })
    .where(and(eq(usersTable.id, id), eq(usersTable.role, "client")))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.json({ ok: true });
});

function formatUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    bio: u.bio,
    profilePictureUrl: u.profilePictureUrl,
    isVerified: u.isVerified,
    stripeCustomerId: u.stripeCustomerId,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  };
}

function formatProject(p: typeof projectsTable.$inferSelect) {
  return {
    id: p.id,
    title: p.title,
    serviceType: p.serviceType,
    status: p.status,
    priority: p.priority,
    budget: p.budget != null ? Number(p.budget) : null,
    deadline: p.deadline ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

export default router;
