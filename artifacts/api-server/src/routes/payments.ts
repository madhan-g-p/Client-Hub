import { Router } from "express";
import { db, projectPaymentsTable, projectsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { createPaymentLink, deactivatePaymentLink, isStripeEnabled } from "../lib/stripe";

const router = Router();

// List payments for a project
router.get("/projects/:id/payments", requireAuth, async (req, res) => {
  const projectId = Number(req.params.id);
  const user = req.session.user!;

  // Clients can only see their own project payments
  if (user.role === "client") {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
    if (!project || project.clientId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }

  const payments = await db
    .select()
    .from(projectPaymentsTable)
    .where(eq(projectPaymentsTable.projectId, projectId))
    .orderBy(desc(projectPaymentsTable.createdAt));

  res.json(payments.map(fmt));
});

// Create a payment link for a project (admin only)
router.post("/projects/:id/payments", requireAdmin, async (req, res) => {
  const projectId = Number(req.params.id);
  const { amount, description, projectStage } = req.body;

  if (!amount || !description) {
    res.status(400).json({ error: "amount and description required" });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  let stripePaymentLinkId: string | null = null;
  let stripePaymentLinkUrl: string | null = null;

  if (isStripeEnabled()) {
    const link = await createPaymentLink(Number(amount), description, projectId);
    if (link) {
      stripePaymentLinkId = link.id;
      stripePaymentLinkUrl = link.url;
    }
  }

  const [payment] = await db
    .insert(projectPaymentsTable)
    .values({
      projectId,
      amount: String(amount),
      description,
      projectStage: projectStage ?? null,
      stripePaymentLinkId,
      stripePaymentLinkUrl,
      status: "pending",
    })
    .returning();

  res.status(201).json(fmt(payment));
});

// Update payment status (admin only, or via webhook)
router.patch("/projects/:id/payments/:paymentId", requireAdmin, async (req, res) => {
  const paymentId = Number(req.params.paymentId);
  const { status } = req.body;

  if (!["pending", "paid", "cancelled"].includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const updates: Record<string, unknown> = { status, updatedAt: new Date() };
  if (status === "paid") updates.paidAt = new Date();

  const [updated] = await db
    .update(projectPaymentsTable)
    .set(updates)
    .where(eq(projectPaymentsTable.id, paymentId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.json(fmt(updated));
});

// Delete a payment (admin only)
router.delete("/projects/:id/payments/:paymentId", requireAdmin, async (req, res) => {
  const paymentId = Number(req.params.paymentId);

  const [payment] = await db.select().from(projectPaymentsTable).where(eq(projectPaymentsTable.id, paymentId));
  if (payment?.stripePaymentLinkId) {
    await deactivatePaymentLink(payment.stripePaymentLinkId).catch(() => {});
  }

  await db.delete(projectPaymentsTable).where(eq(projectPaymentsTable.id, paymentId));
  res.status(204).send();
});

// Stripe webhook for payment completion
router.post("/stripe/webhook", async (req, res) => {
  // req.body is already parsed as Buffer before express.json() via express.raw()
  const sig = req.headers["stripe-signature"] as string;

  try {
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: import("stripe").Stripe.Event;
    if (webhookSecret) {
      event = stripe.webhooks.constructEvent(req.body as Buffer, sig, webhookSecret);
    } else {
      // No webhook secret — parse payload directly (dev/dummy mode)
      event = JSON.parse((req.body as Buffer).toString());
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as import("stripe").Stripe.Checkout.Session;
      const projectId = session.metadata?.projectId ? Number(session.metadata.projectId) : null;

      if (projectId && session.id) {
        // Find payment by session or payment link
        const payments = await db.select().from(projectPaymentsTable).where(eq(projectPaymentsTable.projectId, projectId));
        const pending = payments.find(p => p.status === "pending");
        if (pending) {
          await db
            .update(projectPaymentsTable)
            .set({ status: "paid", paidAt: new Date(), stripeSessionId: session.id, updatedAt: new Date() })
            .where(eq(projectPaymentsTable.id, pending.id));
        }
      }
    }

    res.json({ received: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Webhook error";
    res.status(400).json({ error: msg });
  }
});

function fmt(p: typeof projectPaymentsTable.$inferSelect) {
  return {
    id: p.id,
    projectId: p.projectId,
    stripePaymentLinkId: p.stripePaymentLinkId,
    stripePaymentLinkUrl: p.stripePaymentLinkUrl,
    stripeSessionId: p.stripeSessionId,
    amount: Number(p.amount),
    description: p.description,
    projectStage: p.projectStage,
    status: p.status,
    paidAt: p.paidAt?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export default router;
