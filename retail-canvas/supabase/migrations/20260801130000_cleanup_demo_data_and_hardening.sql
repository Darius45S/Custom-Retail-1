-- Removes the placeholder "FreshMart" demo fixtures that shipped in the initial
-- schema migration (4 shops, 3 empty playlists with zero items, 8 displays that
-- were pre-marked "activated" with no real activation_code, and 3 fake activity
-- log lines). They made the console look populated but nothing about them was
-- wired to working functionality — the playlists had no media in them and the
-- displays could never be paired from /player. Safe to run multiple times.

DELETE FROM public.displays
WHERE device_code IN (
  'FM001-TV-01','FM001-TV-02','FM002-TV-01','FM002-TV-02',
  'FM003-TV-01','FM003-TV-02','FM004-TV-01','FM-UNASSIGNED-01'
);

DELETE FROM public.playlists
WHERE id IN (
  '33333333-0000-0000-0000-000000000001',
  '33333333-0000-0000-0000-000000000002',
  '33333333-0000-0000-0000-000000000003'
);

DELETE FROM public.shops
WHERE id IN (
  '22222222-0000-0000-0000-000000000001',
  '22222222-0000-0000-0000-000000000002',
  '22222222-0000-0000-0000-000000000003',
  '22222222-0000-0000-0000-000000000004'
);

DELETE FROM public.activity_logs
WHERE organization_id = '11111111-1111-1111-1111-111111111111'
  AND actor_label = 'system'
  AND summary IN (
    'FM003-TV-02 registered at FreshMart Southgate',
    'Weekly Fresh Deals published to 4 shops',
    'FM002-TV-02 went offline'
  );

-- Keep the seeded organization row (the new-user trigger attaches every signup
-- to the first non-deleted organization, so deleting it entirely would break
-- signup) but rename it away from the demo branding to a neutral default.
-- Rename it from the console under Settings any time.
UPDATE public.organizations
SET name = 'My Organization', slug = 'my-organization', timezone = 'UTC'
WHERE id = '11111111-1111-1111-1111-111111111111'
  AND name = 'FreshMart Retail Group';

-- Re-apply (idempotently) the bucket + anon player policies from the previous
-- two migrations, in case those were skipped or run out of order. Safe to
-- run even if they already exist.
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('media', 'media', true, 524288000)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "displays_player_read" ON public.displays;
CREATE POLICY "displays_player_read" ON public.displays
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "displays_player_activate" ON public.displays;
CREATE POLICY "displays_player_activate" ON public.displays
  FOR UPDATE TO anon
  USING (deleted_at IS NULL)
  WITH CHECK (deleted_at IS NULL);

DROP POLICY IF EXISTS "playlists_player_read" ON public.playlists;
CREATE POLICY "playlists_player_read" ON public.playlists
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "playlist_items_player_read" ON public.playlist_items;
CREATE POLICY "playlist_items_player_read" ON public.playlist_items
  FOR SELECT TO anon
  USING (true);

DROP POLICY IF EXISTS "media_assets_player_read" ON public.media_assets;
CREATE POLICY "media_assets_player_read" ON public.media_assets
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "broadcasts_player_read" ON public.broadcasts;
CREATE POLICY "broadcasts_player_read" ON public.broadcasts
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "heartbeats_player_insert" ON public.device_heartbeats;
CREATE POLICY "heartbeats_player_insert" ON public.device_heartbeats
  FOR INSERT TO anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "device_events_player_insert" ON public.device_events;
CREATE POLICY "device_events_player_insert" ON public.device_events
  FOR INSERT TO anon
  WITH CHECK (true);
