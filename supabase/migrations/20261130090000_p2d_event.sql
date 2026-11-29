-- Danh mục sự kiện dùng chung: public.p2d_event.
-- Chủ dự án bật/tắt và chỉnh cấu hình trong Supabase Table Editor; người chơi chỉ được đọc.
create table if not exists public.p2d_event (
  event_id text primary key check (event_id ~ '^[a-z][a-z0-9_-]{0,39}$'),
  name text not null check (length(name) between 1 and 100),
  enabled boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  updated_at timestamptz not null default now(),
  constraint p2d_event_time_order check (starts_at is null or ends_at is null or starts_at < ends_at)
);

comment on table public.p2d_event is 'Trạng thái và cấu hình các sự kiện trong game. Chỉ chủ dự án sửa; mọi người chơi đọc được.';
comment on column public.p2d_event.event_id is 'Mã ổn định dùng trong code: noel, tet, trung-thu...';
comment on column public.p2d_event.enabled is 'Công tắc tổng; false sẽ tắt sự kiện.';
comment on column public.p2d_event.starts_at is 'Thời điểm mở tùy chọn; để trống nếu chỉ dùng công tắc enabled.';
comment on column public.p2d_event.ends_at is 'Thời điểm đóng tùy chọn (không bao gồm mốc này).';
comment on column public.p2d_event.config is 'Cấu hình riêng dạng JSON; cấu trúc do từng sự kiện quy định.';

create index if not exists p2d_event_enabled_idx on public.p2d_event (event_id) where enabled;
alter table public.p2d_event enable row level security;
revoke all on public.p2d_event from anon, authenticated;
grant select on public.p2d_event to anon, authenticated;
grant all on public.p2d_event to service_role;
drop policy if exists p2d_event_read on public.p2d_event;
create policy p2d_event_read on public.p2d_event for select to anon, authenticated using (true);

insert into public.p2d_event (event_id, name, enabled, config)
values ('noel', 'Lễ Hội Tuyết · Cứu Lễ Hội Noel', false, '{"source":"data/events.json"}'::jsonb)
on conflict (event_id) do nothing;
