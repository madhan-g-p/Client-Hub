# Workspace

## Overview

Full-stack freelance design studio client portal. pnpm monorepo with a React+Vite frontend, Express 5 API, PostgreSQL database, and Orval-generated API client.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec in `lib/api-spec/`)
- **Build**: esbuild (server bundles to `dist/index.mjs`)
- **Frontend**: React + Vite + Wouter routing + TanStack Query + shadcn/ui + Tailwind v4

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Artifacts

| Artifact | Path | Description |
|---|---|---|
| `api-server` | `/api` | Express 5 REST + WebSocket server |
| `client-portal` | `/` | React+Vite SPA (admin + client portal) |

## Features Implemented

### Auth
- Email/password login with bcryptjs
- Session persistence via express-session + connect-pg-simple (`user_sessions` table in PG — must exist before server starts, `createTableIfMissing` fails with esbuild)
- Role-based access: `admin` / `client`
- Forgot password via Gmail SMTP OTP (6-digit code, 10-min TTL stored in `password_reset_otps`)
- Reset password with OTP verification

### Admin
- Dashboard with project stats, revenue, status breakdown
- Kanban board with drag-and-drop status update
- Projects CRUD (list, create, detail, delete)
- Project tabs: Overview (edit), Chat, Files, Payments
- Client management CRUD (list, create, detail, delete, reset password)
- Settings page (profile: name/bio/avatar URL; change password)

### Client
- Dashboard (project count, payment summary, recent projects)
- Projects list (client-filtered — only own projects)
- Project detail tabs: Overview, Chat, Files, Payments (with Stripe Pay Now links)
- Payments overview page (all projects)
- Profile page (name/bio/avatar URL; change password; KYC: bio → isVerified)

### Real-time Chat
- WebSocket server attached to Express HTTP server at `wss://{host}/ws?projectId={id}`
- Auth check via cookie session on WS upgrade
- `useChatMessages` hook merges REST initial messages with live WS events

### Payments
- Stripe payment links created per payment record via `stripe.paymentLinks.create()`
- Payment records: amount, description, projectStage, status (pending/paid), stripePaymentLinkUrl

## Database Tables

- `users` — id, email, name, role, passwordHash, bio, profilePictureUrl, isVerified, stripeCustomerId
- `projects` — id, clientId, clientName, clientEmail, title, description, serviceType, status, priority, budget, deadline, notes
- `project_files` — id, projectId, fileName, fileSize, fileType, url, uploadedBy
- `project_messages` — id, projectId, userId, senderName, senderRole, content
- `project_payments` — id, projectId, amount, description, projectStage, status, stripePaymentLinkId, stripePaymentLinkUrl
- `password_reset_otps` — id, userId, code, expiresAt, used
- `user_sessions` — connect-pg-simple session store (created manually; createTableIfMissing fails with esbuild)

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@studio.com | admin123! |
| Client | sophie@marchand.co | client123! |
| Client | james@okafor.io | client123! |
| Client | priya@nairfoods.com | client123! |

## API Mutation Call Patterns (IMPORTANT)

Orval generates mutations that take **flat objects**, NOT `{ pathParams }`:

```ts
// CORRECT
useUpdateProject().mutate({ id, data: { status } })
useDeleteProject().mutate({ id })
useDeleteClient().mutate({ id })
useResetClientPassword().mutate({ id, data: { newPassword } })
useDeleteProjectFile().mutate({ id, fileId })
useUpdateProjectPayment().mutate({ id, paymentId, data: { status } })

// WRONG (do not use pathParams)
useUpdateProject().mutate({ pathParams: { id }, data: { status } })
```

Query hooks take a plain `id` number as first arg:
```ts
useGetProject(id)
useListProjectFiles(id)
useListProjectMessages(id)
useListProjectPayments(id)
getGetProjectQueryKey(id) // number, not object
```

`UpdateProfileBody` has: `name?, bio?, profilePictureUrl?, currentPassword?, newPassword?` — no `email`.
`AddProjectFileBody` requires `uploadedBy` field.
`CreateProjectMessageBody` has only `content` — no `senderName`.

## Environment Secrets

- `SESSION_SECRET` — express-session secret
- `STRIPE_SECRET_KEY` — Stripe API key for payment links
- `GMAIL_USER` — Gmail address for OTP emails
- `GMAIL_APP_PASSWORD` — Gmail app password for nodemailer
- `DATABASE_URL` — PostgreSQL connection string (auto-provided)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
