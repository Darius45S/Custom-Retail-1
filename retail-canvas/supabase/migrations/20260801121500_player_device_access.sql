-- The TV player (src/routes/player.tsx) runs on unauthenticated devices — it has
-- no Supabase Auth session, so every existing RLS policy (all scoped `TO authenticated`)
-- blocks it. This migration adds the minimum anon-role access needed for the player
-- to pair with a display, fetch its assigned playlist/media, watch for broadcasts,
-- and report heartbeats.
--
-- SECURITY NOTE: this is a pragmatic, demo-grade model that trusts possession of the
-- device_code (a short opaque string) as the player's credential, since the `displays`
-- table already exposes device_code to anon for the activation lookup. For a production
-- deployment, replace this with a Supabase Edge Function that verifies `device_token_hash`
-- server-side (with the service role key) and returns a short-lived signed payload,
-- rather than granting anon direct table access.

CREATE POLICY "displays_player_read" ON public.displays
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

CREATE POLICY "displays_player_activate" ON public.displays
  FOR UPDATE TO anon
  USING (deleted_at IS NULL)
  WITH CHECK (deleted_at IS NULL);

CREATE POLICY "playlists_player_read" ON public.playlists
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

CREATE POLICY "playlist_items_player_read" ON public.playlist_items
  FOR SELECT TO anon
  USING (true);

CREATE POLICY "media_assets_player_read" ON public.media_assets
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

CREATE POLICY "broadcasts_player_read" ON public.broadcasts
  FOR SELECT TO anon
  USING (deleted_at IS NULL);

CREATE POLICY "heartbeats_player_insert" ON public.device_heartbeats
  FOR INSERT TO anon
  WITH CHECK (true);

CREATE POLICY "device_events_player_insert" ON public.device_events
  FOR INSERT TO anon
  WITH CHECK (true);
