create table if not exists public.setka_polar_captures_v1 (
 id uuid primary key, tester_id text not null references public.prototype_v40_tester_accounts(tester_id), consent_version text not null check(consent_version='polar-research-v1'), consent_at timestamptz not null default now(), created_at timestamptz not null default now(), revoked_at timestamptz
);
create table if not exists public.setka_polar_frames_v1 (
 id uuid primary key, capture_id uuid not null references public.setka_polar_captures_v1(id) on delete cascade, received_at timestamptz not null, sensor_time_ns text, metric text not null check(metric in ('ecg','accelerometer','unsupported_frame')), raw_b64 text not null check(length(raw_b64) between 4 and 4096), context jsonb not null default '{}'::jsonb, inserted_at timestamptz not null default now()
);
create index if not exists setka_polar_capture_owner_v1 on public.setka_polar_captures_v1(tester_id,created_at desc);
create index if not exists setka_polar_frame_time_v1 on public.setka_polar_frames_v1(capture_id,received_at,id);
alter table public.setka_polar_captures_v1 enable row level security;
alter table public.setka_polar_frames_v1 enable row level security;
revoke all on public.setka_polar_captures_v1, public.setka_polar_frames_v1 from public, anon, authenticated;
grant select, insert, update, delete on public.setka_polar_captures_v1, public.setka_polar_frames_v1 to service_role;
