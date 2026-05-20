# NovaChat

A full-stack MERN-style real-time chat web app with Admin Dashboard. Built as a capstone project by Prince Verma (25/SWE/24), DTU Delhi.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at /api)
- `pnpm --filter @workspace/novachat run dev` — run the frontend (Vite)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite, Tailwind CSS, Framer Motion, Wouter, TanStack Query
- API: Express 5 + Socket.io
- DB: MongoDB + Mongoose (MONGO_URI secret)
- Auth: JWT (JWT_SECRET secret) + bcryptjs
- Charts: Recharts (admin dashboard)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/novachat/` — React+Vite frontend
  - `src/pages/auth/` — login, register
  - `src/pages/chat/` — main chat interface
  - `src/pages/admin/` — admin dashboard with Recharts KPIs
  - `src/pages/info/` — about, architecture diagram, settings, profile
  - `src/contexts/` — auth-context, theme-context
- `artifacts/api-server/` — Express REST API
  - `src/routes/` — auth, users, friend-requests, chats (+ messages), admin
  - `src/models/` — User, Message, Chat, FriendRequest (Mongoose)
  - `src/middlewares/auth.ts` — JWT middleware
  - `src/db/mongoose.ts` — MongoDB connection
- `lib/api-spec/` — OpenAPI 3.0 spec (source of truth for API)
- `lib/api-client-react/` — Generated hooks (TanStack Query) and Zod schemas

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed React Query hooks
- MongoDB chosen over PostgreSQL for flexible chat/message schema and rapid prototyping
- Wouter used instead of React Router for smaller bundle size
- All pages show "Prince Verma (25/SWE/24) | DTU Delhi, SWE | Capstone Project 2026" in footer
- JWT stored in localStorage; token getter injected into custom fetch via setAuthTokenGetter

## Product

- JWT auth with User/Admin roles — register, login, logout
- Real-time one-on-one and group chat (REST now, Socket.io ready to wire)
- Friend requests — send, accept, reject
- Emoji reactions on messages
- Admin dashboard: KPI cards (total users, online now, messages today), user growth chart, messages/day bar chart, top active users, user management table with ban/unban/delete, group management table
- Architecture diagram page with animated SVG data flow
- About page with developer profile, tech stack chips, roadmap
- Settings page with profile edit and theme toggle
- Profile pages with message/friend-request actions

## User preferences

- Developer branding: Prince Verma (25/SWE/24) · DTU Delhi · SWE Branch · Capstone Project 2026
- Futuristic dark glassmorphism UI: bg #0a0a0f, electric blue (#3b82f6) / cyan (#06b6d4) accents
- Every page footer must show developer credit

## Gotchas

- Secrets required: JWT_SECRET, MONGO_URI
- Do NOT run `pnpm dev` at workspace root — use workflow restart
- API routes are all under `/api/` prefix (proxied by shared reverse proxy)
- After changing OpenAPI spec, run codegen before using new hooks

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Generated hooks are in `lib/api-client-react/src/generated/api.ts`
- Query key helpers follow pattern: `getGet<Resource>QueryKey()` or `getGetMessagesQueryKey(chatId)`
