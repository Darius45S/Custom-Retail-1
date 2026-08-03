
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin','manager','viewer');
CREATE TYPE public.display_status AS ENUM ('online','offline','idle','playing','downloading','error','updating','needs_attention');
CREATE TYPE public.media_type AS ENUM ('image','video','animation');
CREATE TYPE public.broadcast_type AS ENUM ('information','emergency','warning','success','promotion');
CREATE TYPE public.broadcast_mode AS ENUM ('fullscreen','ticker','centered');
CREATE TYPE public.publication_target AS ENUM ('organization','shop','group','display');
CREATE TYPE public.transition_type AS ENUM ('none','fade','slide','zoom','crossfade');
CREATE TYPE public.shop_status AS ENUM ('active','inactive','maintenance');

-- ============ HELPERS ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ ORG / USERS ============
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_url text,
  timezone text NOT NULL DEFAULT 'UTC',
  heartbeat_interval_seconds integer NOT NULL DEFAULT 60,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  email text,
  full_name text,
  avatar_url text,
  phone text,
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX idx_profiles_org ON public.profiles(organization_id);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.current_org_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT organization_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.can_write()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'manager');
$$;

-- new user bootstrap
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_org uuid; v_count integer;
BEGIN
  SELECT id INTO v_org FROM public.organizations WHERE deleted_at IS NULL ORDER BY created_at LIMIT 1;
  INSERT INTO public.profiles (id, organization_id, email, full_name)
  VALUES (NEW.id, v_org, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)));
  SELECT count(*) INTO v_count FROM public.user_roles;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN v_count = 0 THEN 'admin'::public.app_role ELSE 'viewer'::public.app_role END);
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ ESTATE ============
CREATE TABLE public.shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  address text,
  city text,
  region text,
  contact_name text,
  contact_phone text,
  contact_email text,
  manager_name text,
  timezone text NOT NULL DEFAULT 'UTC',
  status public.shop_status NOT NULL DEFAULT 'active',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  UNIQUE (organization_id, code)
);
CREATE INDEX idx_shops_org_status ON public.shops(organization_id, status) WHERE deleted_at IS NULL;

CREATE TABLE public.device_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE public.playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  loop_enabled boolean NOT NULL DEFAULT true,
  shuffle boolean NOT NULL DEFAULT false,
  priority integer NOT NULL DEFAULT 0,
  default_duration_seconds integer NOT NULL DEFAULT 10,
  default_transition public.transition_type NOT NULL DEFAULT 'fade',
  version integer NOT NULL DEFAULT 1,
  is_archived boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX idx_playlists_org ON public.playlists(organization_id) WHERE deleted_at IS NULL;

CREATE TABLE public.displays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  shop_id uuid REFERENCES public.shops(id) ON DELETE SET NULL,
  device_code text NOT NULL UNIQUE,
  activation_code text UNIQUE,
  activated_at timestamptz,
  device_token_hash text,
  name text NOT NULL,
  location_note text,
  current_playlist_id uuid REFERENCES public.playlists(id) ON DELETE SET NULL,
  current_media_title text,
  software_version text,
  screen_resolution text,
  orientation text NOT NULL DEFAULT 'landscape',
  ip_address text,
  mac_address text,
  network_type text,
  status public.display_status NOT NULL DEFAULT 'offline',
  health_score integer NOT NULL DEFAULT 100,
  temperature_c numeric,
  storage_total_mb bigint,
  storage_used_mb bigint,
  uptime_seconds bigint,
  last_heartbeat_at timestamptz,
  last_online_at timestamptz,
  last_restart_at timestamptz,
  last_error text,
  registered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX idx_displays_org_status ON public.displays(organization_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_displays_shop ON public.displays(shop_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_displays_heartbeat ON public.displays(last_heartbeat_at DESC);

CREATE TABLE public.device_group_members (
  group_id uuid NOT NULL REFERENCES public.device_groups(id) ON DELETE CASCADE,
  display_id uuid NOT NULL REFERENCES public.displays(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, display_id)
);

-- ============ MEDIA ============
CREATE TABLE public.media_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.media_folders(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES public.media_folders(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  category text,
  tags text[] NOT NULL DEFAULT '{}',
  media_type public.media_type NOT NULL,
  storage_path text NOT NULL,
  thumbnail_path text,
  mime_type text,
  file_size_bytes bigint NOT NULL DEFAULT 0,
  checksum text,
  width integer,
  height integer,
  duration_seconds numeric,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX idx_media_org_type ON public.media_assets(organization_id, media_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_media_tags ON public.media_assets USING gin(tags);

CREATE TABLE public.playlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.media_assets(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  duration_seconds integer,
  transition public.transition_type,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_playlist_items_playlist ON public.playlist_items(playlist_id, position);

CREATE TABLE public.playlist_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  version integer NOT NULL,
  snapshot jsonb NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (playlist_id, version)
);

-- ============ DELIVERY ============
CREATE TABLE public.publications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  playlist_id uuid NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  playlist_version integer NOT NULL DEFAULT 1,
  target_type public.publication_target NOT NULL,
  target_ids uuid[] NOT NULL DEFAULT '{}',
  device_count integer NOT NULL DEFAULT 0,
  published_by uuid,
  published_at timestamptz NOT NULL DEFAULT now(),
  notes text
);
CREATE INDEX idx_publications_org ON public.publications(organization_id, published_at DESC);

CREATE TABLE public.schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  playlist_id uuid NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  name text NOT NULL,
  target_type public.publication_target NOT NULL DEFAULT 'organization',
  target_ids uuid[] NOT NULL DEFAULT '{}',
  start_date date NOT NULL,
  end_date date,
  start_time time NOT NULL DEFAULT '00:00',
  end_time time NOT NULL DEFAULT '23:59',
  weekdays smallint[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  holiday_mode boolean NOT NULL DEFAULT false,
  priority integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX idx_schedules_active ON public.schedules(organization_id, is_active, start_date);

CREATE TABLE public.broadcasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  broadcast_type public.broadcast_type NOT NULL DEFAULT 'information',
  mode public.broadcast_mode NOT NULL DEFAULT 'fullscreen',
  background_color text NOT NULL DEFAULT '#0B1220',
  text_color text NOT NULL DEFAULT '#FFFFFF',
  font_size integer NOT NULL DEFAULT 64,
  logo_url text,
  scrolling boolean NOT NULL DEFAULT false,
  target_type public.publication_target NOT NULL DEFAULT 'organization',
  target_ids uuid[] NOT NULL DEFAULT '{}',
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX idx_broadcasts_active ON public.broadcasts(organization_id, is_active, starts_at DESC);

-- ============ TELEMETRY / AUDIT ============
CREATE TABLE public.device_heartbeats (
  id bigserial PRIMARY KEY,
  display_id uuid NOT NULL REFERENCES public.displays(id) ON DELETE CASCADE,
  status public.display_status NOT NULL,
  playlist_id uuid,
  current_media_title text,
  storage_used_mb bigint,
  storage_total_mb bigint,
  software_version text,
  uptime_seconds bigint,
  network_type text,
  temperature_c numeric,
  error_message text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_heartbeats_display_time ON public.device_heartbeats(display_id, created_at DESC);

CREATE TABLE public.device_events (
  id bigserial PRIMARY KEY,
  display_id uuid REFERENCES public.displays(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'info',
  message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_device_events_time ON public.device_events(created_at DESC);

CREATE TABLE public.activity_logs (
  id bigserial PRIMARY KEY,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_id uuid,
  actor_label text,
  action text NOT NULL,
  entity_type text,
  entity_id text,
  summary text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_activity_org_time ON public.activity_logs(organization_id, created_at DESC);

-- ============ UPDATED_AT TRIGGERS ============
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['organizations','profiles','shops','device_groups','displays','media_folders','media_assets','playlists','schedules','broadcasts']
  LOOP
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated BEFORE UPDATE ON public.%1$s FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()', t);
  END LOOP;
END $$;

-- ============ GRANTS + RLS ============
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['organizations','profiles','user_roles','shops','device_groups','device_group_members','displays','media_folders','media_assets','playlists','playlist_items','playlist_versions','publications','schedules','broadcasts','device_heartbeats','device_events','activity_logs']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
GRANT USAGE, SELECT ON SEQUENCE public.device_heartbeats_id_seq TO authenticated, service_role;
GRANT USAGE, SELECT ON SEQUENCE public.device_events_id_seq TO authenticated, service_role;
GRANT USAGE, SELECT ON SEQUENCE public.activity_logs_id_seq TO authenticated, service_role;

-- read for any signed-in member, write for admin/manager
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['shops','device_groups','displays','media_folders','media_assets','playlists','publications','schedules','broadcasts']
  LOOP
    EXECUTE format('CREATE POLICY "%1$s_read" ON public.%1$s FOR SELECT TO authenticated USING (organization_id = public.current_org_id())', t);
    EXECUTE format('CREATE POLICY "%1$s_write" ON public.%1$s FOR ALL TO authenticated USING (organization_id = public.current_org_id() AND public.can_write()) WITH CHECK (organization_id = public.current_org_id() AND public.can_write())', t);
  END LOOP;
END $$;

CREATE POLICY "org_read" ON public.organizations FOR SELECT TO authenticated USING (id = public.current_org_id());
CREATE POLICY "org_write" ON public.organizations FOR UPDATE TO authenticated USING (id = public.current_org_id() AND public.has_role(auth.uid(),'admin'));

CREATE POLICY "profiles_read" ON public.profiles FOR SELECT TO authenticated USING (organization_id = public.current_org_id() OR id = auth.uid());
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_admin" ON public.profiles FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "roles_read" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "roles_admin" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "group_members_read" ON public.device_group_members FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.device_groups g WHERE g.id = group_id AND g.organization_id = public.current_org_id()));
CREATE POLICY "group_members_write" ON public.device_group_members FOR ALL TO authenticated USING (public.can_write() AND EXISTS (SELECT 1 FROM public.device_groups g WHERE g.id = group_id AND g.organization_id = public.current_org_id())) WITH CHECK (public.can_write() AND EXISTS (SELECT 1 FROM public.device_groups g WHERE g.id = group_id AND g.organization_id = public.current_org_id()));

CREATE POLICY "pl_items_read" ON public.playlist_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.organization_id = public.current_org_id()));
CREATE POLICY "pl_items_write" ON public.playlist_items FOR ALL TO authenticated USING (public.can_write() AND EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.organization_id = public.current_org_id())) WITH CHECK (public.can_write() AND EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.organization_id = public.current_org_id()));

CREATE POLICY "pl_versions_read" ON public.playlist_versions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.organization_id = public.current_org_id()));
CREATE POLICY "pl_versions_write" ON public.playlist_versions FOR ALL TO authenticated USING (public.can_write()) WITH CHECK (public.can_write());

CREATE POLICY "heartbeats_read" ON public.device_heartbeats FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.displays d WHERE d.id = display_id AND d.organization_id = public.current_org_id()));
CREATE POLICY "device_events_read" ON public.device_events FOR SELECT TO authenticated USING (display_id IS NULL OR EXISTS (SELECT 1 FROM public.displays d WHERE d.id = display_id AND d.organization_id = public.current_org_id()));
CREATE POLICY "activity_read" ON public.activity_logs FOR SELECT TO authenticated USING (organization_id = public.current_org_id());
CREATE POLICY "activity_insert" ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (organization_id = public.current_org_id());

-- ============ REALTIME ============
ALTER PUBLICATION supabase_realtime ADD TABLE public.displays;
ALTER PUBLICATION supabase_realtime ADD TABLE public.broadcasts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.publications;

-- ============ SEED DEMO ESTATE ============
INSERT INTO public.organizations (id, name, slug, timezone)
VALUES ('11111111-1111-1111-1111-111111111111','FreshMart Retail Group','freshmart','Europe/Berlin');

INSERT INTO public.shops (id, organization_id, code, name, address, city, region, contact_name, contact_phone, manager_name, timezone, status) VALUES
('22222222-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','FM-001','FreshMart Central','12 Market Street','Berlin','North','Anna Weber','+49 30 111 222','Anna Weber','Europe/Berlin','active'),
('22222222-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','FM-002','FreshMart Riverside','88 Harbour Road','Hamburg','North','Jonas Klein','+49 40 333 444','Jonas Klein','Europe/Berlin','active'),
('22222222-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','FM-003','FreshMart Southgate','5 Ring Avenue','Munich','South','Lena Fischer','+49 89 555 666','Lena Fischer','Europe/Berlin','active'),
('22222222-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111','FM-004','FreshMart Westfield','221 Elm Boulevard','Cologne','West','Mark Schulz','+49 221 777 888','Mark Schulz','Europe/Berlin','maintenance');

INSERT INTO public.playlists (id, organization_id, name, description, priority, default_duration_seconds) VALUES
('33333333-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Weekly Fresh Deals','Rotating produce and bakery offers',10,12),
('33333333-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Summer Festival','Seasonal festival banners',5,8),
('33333333-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','New Product Launch','Highlighting new arrivals',3,10);

INSERT INTO public.displays (organization_id, shop_id, device_code, name, status, software_version, screen_resolution, ip_address, mac_address, network_type, storage_total_mb, storage_used_mb, current_playlist_id, current_media_title, last_heartbeat_at, last_online_at, registered_at, activated_at, temperature_c, uptime_seconds) VALUES
('11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000001','FM001-TV-01','Entrance Wall','playing','2.4.1','3840x2160','10.10.1.21','A4:5E:60:11:22:01','ethernet',32000,14200,'33333333-0000-0000-0000-000000000001','Bakery Offer 3+1',now()-interval '20 seconds',now(),now()-interval '210 days',now()-interval '210 days',41.2,864000),
('11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000001','FM001-TV-02','Checkout Lane 4','playing','2.4.1','1920x1080','10.10.1.22','A4:5E:60:11:22:02','wifi',16000,9100,'33333333-0000-0000-0000-000000000001','Fresh Fruit Week',now()-interval '35 seconds',now(),now()-interval '198 days',now()-interval '198 days',43.7,432000),
('11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000002','FM002-TV-01','Produce Aisle','downloading','2.4.0','1920x1080','10.10.2.11','A4:5E:60:22:33:01','wifi',16000,15100,'33333333-0000-0000-0000-000000000002','Summer Festival Loop',now()-interval '45 seconds',now(),now()-interval '150 days',now()-interval '150 days',46.1,120000),
('11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000002','FM002-TV-02','Deli Counter','offline','2.3.9','1920x1080','10.10.2.12','A4:5E:60:22:33:02','ethernet',16000,7400,'33333333-0000-0000-0000-000000000001','Cheese Promotion',now()-interval '3 hours',now()-interval '3 hours',now()-interval '140 days',now()-interval '140 days',null,0),
('11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000003','FM003-TV-01','Main Entrance','playing','2.4.1','3840x2160','10.10.3.10','A4:5E:60:33:44:01','ethernet',32000,11800,'33333333-0000-0000-0000-000000000003','New Arrivals Reel',now()-interval '12 seconds',now(),now()-interval '95 days',now()-interval '95 days',39.8,259200),
('11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000003','FM003-TV-02','Beverage Corner','error','2.4.1','1920x1080','10.10.3.11','A4:5E:60:33:44:02','wifi',16000,15800,null,null,now()-interval '2 minutes',now()-interval '2 minutes',now()-interval '95 days',now()-interval '95 days',52.4,3600),
('11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000004','FM004-TV-01','Front Window','idle','2.4.1','1920x1080','10.10.4.10','A4:5E:60:44:55:01','wifi',16000,6200,'33333333-0000-0000-0000-000000000002','Standby',now()-interval '50 seconds',now(),now()-interval '60 days',now()-interval '60 days',37.5,86400),
('11111111-1111-1111-1111-111111111111',null,'FM-UNASSIGNED-01','Unassigned Spare','offline',null,null,null,null,null,null,null,null,null,null,null,null,null,null,null);

INSERT INTO public.activity_logs (organization_id, actor_label, action, entity_type, summary) VALUES
('11111111-1111-1111-1111-111111111111','system','device.registered','display','FM003-TV-02 registered at FreshMart Southgate'),
('11111111-1111-1111-1111-111111111111','system','playlist.published','playlist','Weekly Fresh Deals published to 4 shops'),
('11111111-1111-1111-1111-111111111111','system','device.offline','display','FM002-TV-02 went offline');
