import { Router } from "express";
import { db, projectsTable, projectFilesTable, projectMessagesTable, activityEventsTable, usersTable } from "@workspace/db";
import { eq, desc, and, ilike } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router = Router();

// List projects — admin sees all, client sees only theirs
router.get("/projects", requireAuth, async (req, res) => {
  const user = req.session.user!;
  const { status, clientName } = req.query as Record<string, string>;

  let query = db.select().from(projectsTable).$dynamic();

  const conditions = [];
  if (user.role === "client") {
    conditions.push(eq(projectsTable.clientId, user.id));
  }
  if (status) conditions.push(eq(projectsTable.status, status));
  if (clientName) conditions.push(ilike(projectsTable.clientName, `%${clientName}%`));

  if (conditions.length > 0) query = query.where(and(...conditions));
  const projects = await query.orderBy(desc(projectsTable.createdAt));

  res.json(projects.map(formatProject));
});

// Create project (admin only — admin creates for clients)
router.post("/projects", requireAdmin, async (req, res) => {
  const { clientId, clientName, clientEmail, title, description, serviceType, priority, budget, deadline, notes } = req.body;

  if (!clientName || !clientEmail || !title || !description || !serviceType || !priority) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  // Resolve clientId from email if not given
  let resolvedClientId = clientId ?? null;
  if (!resolvedClientId && clientEmail) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, clientEmail.toLowerCase()));
    if (user) resolvedClientId = user.id;
  }

  const [project] = await db
    .insert(projectsTable)
    .values({
      clientId: resolvedClientId,
      clientName,
      clientEmail,
      title,
      description,
      serviceType,
      status: "discovery",
      priority,
      budget: budget != null ? String(budget) : null,
      deadline: deadline ?? null,
      notes: notes ?? null,
    })
    .returning();

  await db.insert(activityEventsTable).values({
    type: "project_created",
    projectId: project.id,
    projectTitle: project.title,
    description: `New project created for ${project.clientName}`,
    actorName: req.session.user!.name,
  });

  res.status(201).json(formatProject(project));
});

// Get project by ID
router.get("/projects/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user = req.session.user!;

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  if (user.role === "client" && project.clientId !== user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  res.json(formatProject(project));
});

// Update project — admin can update anything, clients cannot change status
router.patch("/projects/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user = req.session.user!;

  const [existing] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  if (user.role === "client" && existing.clientId !== user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const body = req.body;
  const updates: Record<string, unknown> = { updatedAt: new Date() };

  // Clients cannot change status
  if (user.role === "admin") {
    if (body.status !== undefined) updates.status = body.status;
    if (body.priority !== undefined) updates.priority = body.priority;
    if (body.clientId !== undefined) updates.clientId = body.clientId;
  }
  if (body.title !== undefined) updates.title = body.title;
  if (body.description !== undefined) updates.description = body.description;
  if (body.budget !== undefined) updates.budget = body.budget != null ? String(body.budget) : null;
  if (body.deadline !== undefined) updates.deadline = body.deadline ?? null;
  if (body.notes !== undefined) updates.notes = body.notes ?? null;
  if (body.serviceType !== undefined && user.role === "admin") updates.serviceType = body.serviceType;

  const [updated] = await db.update(projectsTable).set(updates).where(eq(projectsTable.id, id)).returning();

  if (body.status && body.status !== existing.status) {
    await db.insert(activityEventsTable).values({
      type: "status_changed",
      projectId: updated.id,
      projectTitle: updated.title,
      description: `Status changed from "${existing.status}" to "${body.status}"`,
      actorName: user.name,
    });
  }

  res.json(formatProject(updated));
});

// Delete project (admin only)
router.delete("/projects/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(projectsTable).where(eq(projectsTable.id, id));
  res.status(204).send();
});

// List files
router.get("/projects/:id/files", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user = req.session.user!;

  if (user.role === "client") {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
    if (!project || project.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }

  const files = await db
    .select()
    .from(projectFilesTable)
    .where(eq(projectFilesTable.projectId, id))
    .orderBy(desc(projectFilesTable.createdAt));

  res.json(files.map(f => ({
    id: f.id,
    projectId: f.projectId,
    fileName: f.fileName,
    fileSize: f.fileSize,
    fileType: f.fileType,
    url: f.url,
    uploadedBy: f.uploadedBy,
    createdAt: f.createdAt.toISOString(),
  })));
});

// Add file
router.post("/projects/:id/files", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user = req.session.user!;
  const { fileName, fileSize, fileType, url, uploadedBy } = req.body;

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  if (user.role === "client" && project.clientId !== user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [file] = await db
    .insert(projectFilesTable)
    .values({ projectId: id, fileName, fileSize, fileType, url, uploadedBy: uploadedBy || user.role })
    .returning();

  await db.insert(activityEventsTable).values({
    type: "file_uploaded",
    projectId: project.id,
    projectTitle: project.title,
    description: `File "${fileName}" uploaded`,
    actorName: user.name,
  });

  res.status(201).json({
    id: file.id,
    projectId: file.projectId,
    fileName: file.fileName,
    fileSize: file.fileSize,
    fileType: file.fileType,
    url: file.url,
    uploadedBy: file.uploadedBy,
    createdAt: file.createdAt.toISOString(),
  });
});

// Delete file (admin only)
router.delete("/projects/:id/files/:fileId", requireAdmin, async (req, res) => {
  await db
    .delete(projectFilesTable)
    .where(and(eq(projectFilesTable.id, Number(req.params.fileId)), eq(projectFilesTable.projectId, Number(req.params.id))));
  res.status(204).send();
});

// List messages
router.get("/projects/:id/messages", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user = req.session.user!;

  if (user.role === "client") {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
    if (!project || project.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }

  const messages = await db
    .select()
    .from(projectMessagesTable)
    .where(eq(projectMessagesTable.projectId, id))
    .orderBy(projectMessagesTable.createdAt);

  res.json(messages.map(m => ({
    id: m.id,
    projectId: m.projectId,
    userId: m.userId,
    senderName: m.senderName,
    senderRole: m.senderRole,
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  })));
});

// Post message (stored in DB + broadcast via WS done in app.ts)
router.post("/projects/:id/messages", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user = req.session.user!;
  const { content } = req.body;

  if (!content?.trim()) {
    res.status(400).json({ error: "Content required" });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  if (user.role === "client" && project.clientId !== user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [message] = await db
    .insert(projectMessagesTable)
    .values({
      projectId: id,
      userId: user.id,
      senderName: user.name,
      senderRole: user.role,
      content: content.trim(),
    })
    .returning();

  await db.insert(activityEventsTable).values({
    type: "message_sent",
    projectId: project.id,
    projectTitle: project.title,
    description: `${user.name} sent a message`,
    actorName: user.name,
  });

  const formatted = {
    id: message.id,
    projectId: message.projectId,
    userId: message.userId,
    senderName: message.senderName,
    senderRole: message.senderRole,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };

  // Broadcast to WebSocket subscribers for this project
  const wss = (req.app as any).__wss;
  if (wss) {
    for (const client of wss.clients) {
      if (client.readyState === 1 && (client as any).projectId === id) {
        client.send(JSON.stringify({ type: "message", data: formatted }));
      }
    }
  }

  res.status(201).json(formatted);
});

// Dashboard summary (admin only)
router.get("/dashboard/summary", requireAdmin, async (req, res) => {
  const projects = await db.select().from(projectsTable);

  const byStatus: Record<string, number> = {
    discovery: 0, in_progress: 0, review: 0, completed: 0, cancelled: 0,
  };

  let totalRevenue = 0;
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  let newThisWeek = 0;

  for (const p of projects) {
    const s = p.status;
    if (s in byStatus) byStatus[s]++;
    else byStatus[s] = (byStatus[s] || 0) + 1;
    if (p.budget) totalRevenue += Number(p.budget);
    if (new Date(p.createdAt) >= oneWeekAgo) newThisWeek++;
  }

  const recentProjects = await db
    .select()
    .from(projectsTable)
    .orderBy(desc(projectsTable.createdAt))
    .limit(5);

  // Client count
  const clients = await db.select().from(usersTable).where(eq(usersTable.role, "client"));

  res.json({
    totalProjects: projects.length,
    totalClients: clients.length,
    byStatus,
    totalRevenue,
    newThisWeek,
    recentProjects: recentProjects.map(formatProject),
  });
});

// Activity feed (admin only)
router.get("/dashboard/activity", requireAdmin, async (req, res) => {
  const events = await db
    .select()
    .from(activityEventsTable)
    .orderBy(desc(activityEventsTable.createdAt))
    .limit(20);

  res.json(events.map(e => ({
    id: e.id,
    type: e.type,
    projectId: e.projectId,
    projectTitle: e.projectTitle,
    description: e.description,
    actorName: e.actorName,
    createdAt: e.createdAt.toISOString(),
  })));
});

function formatProject(p: typeof projectsTable.$inferSelect) {
  return {
    id: p.id,
    clientId: p.clientId,
    clientName: p.clientName,
    clientEmail: p.clientEmail,
    title: p.title,
    description: p.description,
    serviceType: p.serviceType,
    status: p.status,
    priority: p.priority,
    budget: p.budget != null ? Number(p.budget) : null,
    deadline: p.deadline ?? null,
    notes: p.notes ?? null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export default router;
