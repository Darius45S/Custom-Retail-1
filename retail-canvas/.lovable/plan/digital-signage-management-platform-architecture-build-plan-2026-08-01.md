# Digital Signage Management Platform — Architecture & Build Plan

A centralized cloud platform for controlling supermarket Smart TVs: shops, displays, media, playlists, scheduling, instant publish, emergency broadcast, monitoring, and audit logs.

## 1. System shape

```text
   Admin Dashboard (this app)         TV Player (Android)
   TanStack Start + React             Kiosk WebView / APK
            |                                  |
            |  server functions (RPC)          |  REST /api/public/device/*
            v                                  v
        Lovable Cloud backend  (Postgres + Auth + Storage + Realtime)
            |                                  ^
            +---- realtime publish event ------+  (instant, no polling)
```

- **Dashboard** — authenticated web app, role-gated, all admin surfaces.
- **Backend** — Lovable Cloud: Postgres with row-level security, file storage
  for media (signed, expiring URLs), realtime channels for instant publish,
  server functions for business rules and audit logging.
- **TV Player** — registers with a 6-char activation code, pulls a signed
  manifest, caches every file locally, plays from cache, subscribes to a
  realtime device channel so publishes and broadcasts arrive in under a second.
  Falls back to periodic sync after reconnect. Delivered as a full-screen
  kiosk web player URL plus an Android wrapper spec.

## 2. Data model (normalized, soft-delete, audited)

| Domain | Tables |
| --- | --- |
| Org | `organizations`, `profiles`, `user_roles` (separate table, enum admin/manager/viewer) |
| Estate | `shops`, `displays`, `device_groups`, `device_group_members` |
| Content | `media_folders`, `media_assets`, `media_tags`, `playlists`, `playlist_items`, `playlist_versions` |
| Delivery | `publications` (target = org/shop/display/group), `schedules`, `broadcasts` |
| Telemetry | `heartbeats` (latest snapshot on `displays` + rolling history), `device_events` |
| Audit | `activity_logs` (actor, action, entity, before/after, ip) |

Every table carries `created_at`, `updated_at`, `deleted_at`, org scoping,
and indexes on the filter columns the UI actually uses (status, shop, version,
last_seen). Playlists are versioned — publishing pins a version, so history and
rollback are real.

## 3. Content delivery contract

- Publish writes a `publications` row and a per-device **manifest** (ordered
  items, durations, transitions, file hashes, signed URLs).
- Device compares hashes to its cache and downloads **only the diff**, with
  resumable retry and backoff.
- Broadcast is a separate high-priority channel: overrides playback instantly,
  auto-expires, playlist resumes with no further action.
- Schedules resolve server-side by priority + time window + weekday/holiday.

## 4. Build order (one module fully finished before the next)

1. **Foundation** — design system (enterprise dark/light, dense data UI), app
   shell, sidebar nav, auth + roles, protected routes.
2. **Database** — full schema migration, RLS policies, grants, seed demo estate.
3. **Shops & Displays** — CRUD, activation-code registration, device detail
   page, health/status, filters, bulk actions.
4. **Media Library** — upload (background, multi-file), folders, tags, preview,
   search/sort/filter, bulk ops.
5. **Playlists** — drag-and-drop builder, durations, transitions, preview,
   duplicate/archive, version history.
6. **Publishing & Scheduler** — targeting, instant realtime dispatch, schedule
   rules, activation/expiry.
7. **Broadcast** — composer with type/colors/ticker/full-screen, live override,
   auto-resume.
8. **Monitoring, Logs, Users, Settings, global search.**
9. **TV Player** — kiosk route `/player`, activation screen, cache-first
   playback engine, transitions, offline loop, heartbeat, realtime sync.
10. **Hardening & deployment** — health endpoint, error/retry policy, tests,
    Android wrapper + Docker/reverse-proxy notes in `docs/`.

## 5. Technical notes

- Stack is fixed: TanStack Start (React 19, SSR) + Tailwind v4 + Lovable Cloud.
  Backend logic runs as typed server functions; device traffic uses versioned
  public REST routes under `/api/public/v1/device/*` with per-device token auth.
- Security: RLS on every table, roles in `user_roles` checked via a
  security-definer `has_role()`, signed short-lived media URLs, MIME/size
  validation on upload, device tokens hashed at rest, one-time activation codes
  to block unauthorized or duplicate registration.
- Extensibility: org-scoped from day one (multi-company ready), widget/plugin
  slot in the player for weather, RSS, QR, POS feeds later.
- Quality: repository-style data access modules per domain, shared UI
  primitives, zod validation at every boundary, vitest unit + integration tests.

## 6. What I need from you

I will enable Lovable Cloud (database, auth, storage, realtime) as part of
step 1 — it is required for anything here to be real rather than a mock.

Approve this and I'll start with Foundation + Database, then report back
before moving to Shops & Displays.
