import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { projectsTable } from "./projects";

export const projectPaymentsTable = pgTable("project_payments", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  stripePaymentLinkId: text("stripe_payment_link_id"),
  stripePaymentLinkUrl: text("stripe_payment_link_url"),
  stripeSessionId: text("stripe_session_id"),
  amount: numeric("amount").notNull(), // in USD dollars
  description: text("description").notNull(),
  status: text("status").notNull().default("pending"), // "pending" | "paid" | "cancelled"
  projectStage: text("project_stage"), // e.g. "discovery", "milestone_1", "final"
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type ProjectPayment = typeof projectPaymentsTable.$inferSelect;
export type InsertProjectPayment = typeof projectPaymentsTable.$inferInsert;
