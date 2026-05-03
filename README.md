# Client Hub

Client Hub is a full-stack freelance design studio client portal. It helps a freelancer or studio manage clients, projects, project communication, and payments from one workspace, while giving each client a private portal for only their own projects, messages, and invoices.

## Goal

The goal of this project is to provide a secure, role-based portal for two user types:

- **Admin**: the freelancer or studio owner who can manage all clients, projects, payments, and project communication.
- **Client**: a customer who can log in, view only their own projects, chat inside project threads, manage their profile, and pay pending invoices.

The project is organized as a pnpm monorepo with a React frontend, Express API server, shared database schema, OpenAPI spec, and generated API clients.

## Features

- Email/password authentication with session-based login.
- Admin and client role separation.
- Forgot password and reset password flow using OTP email delivery.
- Admin dashboard with project, client, revenue, and status summaries.
- Client dashboard with client-specific project and payment summaries.
- Project management with status, priority, budget, deadline, notes, files, messages, and payments.
- Admin project Kanban board for status tracking.
- Client management CRUD for creating and managing client accounts.
- Project-specific real-time chat using WebSockets.
- Stripe payment link support for project payments.
- Profile management with name, bio, profile picture URL, password change, and verification status.
- Shared OpenAPI contract with generated React Query hooks and Zod schemas.

## Tech Stack

- **Workspace**: pnpm workspaces
- **Runtime**: Node.js 24
- **Language**: TypeScript
- **Frontend**: React 19, Vite, Wouter, TanStack Query
- **UI**: Tailwind CSS v4, shadcn/ui-style components, Radix UI, Lucide icons
- **Backend**: Express 5
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM and drizzle-zod
- **Auth/session**: express-session, connect-pg-simple, bcryptjs
- **Realtime**: ws WebSocket server
- **Payments**: Stripe
- **Email**: Nodemailer with Gmail SMTP
- **API generation**: OpenAPI + Orval
- **Build tooling**: esbuild, TypeScript, Prettier

## Project Structure

```text
Client-Hub/
  artifacts/
    api-server/        Express API and WebSocket server
    client-portal/     React + Vite admin/client portal
  lib/
    api-spec/          OpenAPI specification and Orval config
    api-zod/           Generated Zod API schemas
    api-client-react/  Generated React Query API client
    db/                Drizzle database schema and DB utilities
  scripts/             Workspace scripts and small utilities
```

## Setup and Installation

### Prerequisites

- Node.js 24
- pnpm
- PostgreSQL database

### Install dependencies

```bash
pnpm install
```

This workspace intentionally enforces pnpm and removes lockfiles from other package managers.

### Environment variables

Create the required environment variables for the API server:

```bash
DATABASE_URL=postgresql://...
SESSION_SECRET=your-session-secret
STRIPE_SECRET_KEY=sk_...
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-gmail-app-password
PORT=8080
```

`DATABASE_URL` is required for PostgreSQL, sessions, auth, projects, clients, payments, and OTP storage.

### Prepare the database

Push the Drizzle schema in development:

```bash
pnpm --filter @workspace/db run push
```

The session store uses a `user_sessions` table through `connect-pg-simple`.

### Generate API clients

When the OpenAPI spec changes, regenerate the client hooks and Zod schemas:

```bash
pnpm --filter @workspace/api-spec run codegen
```

### Run the API server

```bash
pnpm --filter @workspace/api-server run dev
```

### Run the frontend

```bash
pnpm --filter @workspace/client-portal run dev
```

### Typecheck and build

```bash
pnpm run typecheck
pnpm run build
```

## Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@studio.com | admin123! |
| Client | sophie@marchand.co | client123! |
| Client | james@okafor.io | client123! |
| Client | priya@nairfoods.com | client123! |

## Future Enhancements

  - [ ] Add richer task management inside each project, including task-level Kanban workflows.
  - [ ] Add stronger admin filters for project priority, delivery date, service type, and payment state.
  - [ ] Add file upload storage instead of URL-only file references.
  - [ ] Add Stripe webhook hardening and richer invoice/payment lifecycle tracking.
  - [ ] Add notifications for new messages, payment updates, and project status changes.
  - [ ] Add audit logs for admin actions and client account changes.
  - [ ] Add more complete KYC/profile verification flows.
  - [ ] Add automated tests for auth, role-based access, project visibility, and payment flows.
  - [ ] Improve deployment documentation for production environments.

## Notes

The current implementation is focused on a practical client portal for a freelance design studio. Admin users can see and manage global data, while client users should only access their own projects, messages, files, and payments.
