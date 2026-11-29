-- Noel server economy. Bell balance and purchases live only on the server.
-- Daily system task claims award 2 bells each, capped at 50 per Vietnam day.

create table if not exists public.p2d_event_player (
  user_id uuid not null,
  event_id text not null references public.p2d_event(event_id) on delete cascade,
  bells integer not null default 0 check (bells >= 0),
  earned_day date,
  earned_today integer not null default 0 check (earned_today between 0 and 50),
  updated_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
alter table public.p2d_event_player enable row level security;
revoke all on public.p2d_event_player from public, anon, authenticated;
grant all on public.p2d_event_player to service_role;

create table if not exists public.p2d_event_purchase (
  user_id uuid not null,
  event_id text not null,
  request_key text not null,
  sku text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id, request_key)
);
alter table public.p2d_event_purchase enable row level security;
revoke all on public.p2d_event_purchase from public, anon, authenticated;
grant all on public.p2d_event_purchase to service_role;

create or replace function public.p2d_noel_ghi_chuong(p_user uuid, p_amount integer default 2)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_day date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; v_row public.p2d_event_player%rowtype; v_add integer;
begin
  if p_user is null or p_amount < 1 then return 0; end if;
  if not exists (select 1 from public.p2d_event e where e.event_id = 'noel' and e.enabled
      and (e.starts_at is null or e.starts_at <= now()) and (e.ends_at is null or e.ends_at > now())) then return 0; end if;
  insert into public.p2d_event_player(user_id,event_id) values (p_user,'noel') on conflict do nothing;
  select * into v_row from public.p2d_event_player where user_id=p_user and event_id='noel' for update;
  if v_row.earned_day is distinct from v_day then v_row.earned_today := 0; end if;
  v_add := least(p_amount, 50 - v_row.earned_today);
  if v_add <= 0 then
    update public.p2d_event_player set earned_day=v_day, earned_today=0, updated_at=now()
      where user_id=p_user and event_id='noel' and v_row.earned_day is distinct from v_day;
    return 0;
  end if;
  update public.p2d_event_player set bells=bells+v_add, earned_day=v_day, earned_today=v_row.earned_today+v_add, updated_at=now()
    where user_id=p_user and event_id='noel';
  return v_add;
end; $$;
revoke all on function public.p2d_noel_ghi_chuong(uuid,integer) from public, anon, authenticated;

-- Existing daily claims already verify the task id and required saved progress, then atomically mark the task complete.
do $patch$
declare d text := pg_get_functiondef('public.p2d_ht_ngay(text)'::regprocedure);
  old text := '  update public.p2d_ht_diem set diem = diem + v_pt, ngay = v_today, ngay_xong = array_append(v_row.ngay_xong, p_task), thu_lenh = thu_lenh + v_them, luc = now()' || chr(10)
    || '   where user_id = v_uid returning * into v_row;' || chr(10);
begin
  if position('p2d_noel_ghi_chuong(v_uid' in d) > 0 then return; end if;
  if (length(d)-length(replace(d,old,'')))/length(old) <> 1 then
    raise exception 'p2d_ht_ngay: cannot find unique success point; no changes applied';
  end if;
  execute replace(d,old,old || '  perform public.p2d_noel_ghi_chuong(v_uid, 2);' || chr(10));
end;
$patch$;

create or replace function public.p2d_noel_trang_thai()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := public.p2d_uid(); v_day date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; v_row public.p2d_event_player%rowtype; v_event public.p2d_event%rowtype;
begin
  if v_uid is null then raise exception 'chua_dang_nhap' using errcode='42501'; end if;
  select * into v_event from public.p2d_event where event_id='noel';
  select * into v_row from public.p2d_event_player where user_id=v_uid and event_id='noel';
  return jsonb_build_object('bells',coalesce(v_row.bells,0),'earned_today',case when v_row.earned_day=v_day then coalesce(v_row.earned_today,0) else 0 end,
    'daily_cap',50,'task_reward',2,'enabled',coalesce(v_event.enabled,false),
    'active',coalesce(v_event.enabled,false) and (v_event.starts_at is null or v_event.starts_at<=now()) and (v_event.ends_at is null or v_event.ends_at>now()),
    'shop',coalesce(v_event.config->'shop','[]'::jsonb));
end; $$;
revoke all on function public.p2d_noel_trang_thai() from public, anon;
grant execute on function public.p2d_noel_trang_thai() to authenticated;

create or replace function public.p2d_noel_doi(p_sku text, p_request_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.p2d_uid(); v_nv public.p2d_nhan_vat%rowtype; v_row public.p2d_event_player%rowtype;
  v_event public.p2d_event%rowtype; v_prev jsonb; v_cost integer; v_nd jsonb; v_item jsonb; v_cfg jsonb;
  v_level integer; v_tier integer; v_gem text; v_new_bells integer;
begin
  if v_uid is null then raise exception 'chua_dang_nhap' using errcode='42501'; end if;
  if coalesce(p_request_key,'') !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'khoa_sai' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtext('noel:'||v_uid::text));
  select result into v_prev from public.p2d_event_purchase where user_id=v_uid and event_id='noel' and request_key=p_request_key;
  if found then return v_prev || jsonb_build_object('lap',true); end if;
  select * into v_event from public.p2d_event where event_id='noel' for share;
  if not found or not v_event.enabled or (v_event.starts_at is not null and v_event.starts_at>now()) or (v_event.ends_at is not null and v_event.ends_at<=now()) then
    raise exception 'su_kien_da_tat' using errcode='22023';
  end if;
  select * into v_nv from public.p2d_nhan_vat where user_id=v_uid for update;
  if not found then raise exception 'chua_luu' using errcode='22023'; end if;
  insert into public.p2d_event_player(user_id,event_id) values(v_uid,'noel') on conflict do nothing;
  select * into v_row from public.p2d_event_player where user_id=v_uid and event_id='noel' for update;

  case p_sku
    when 'tu-van-sam' then v_cost:=14; v_nd:=jsonb_build_object('mat',jsonb_build_object('id','tu-van-sam','n',10),'tieu_de','Lễ Hội Noel: Tử Vân Sâm ×10');
    when 'tay-tuy-dan' then v_cost:=10; v_nd:=jsonb_build_object('pill',jsonb_build_object('id','tay-tuy-dan','n',1),'tieu_de','Lễ Hội Noel: Tẩy Tủy Đan ×1');
    when 'tinh-thiet' then v_cost:=3; v_nd:=jsonb_build_object('mat',jsonb_build_object('id','tinh-thiet','n',10),'tieu_de','Lễ Hội Noel: Tinh Thiết ×10');
    when 'ngoc-cap-5' then
      v_cost:=15;
      select x into v_gem from jsonb_array_elements_text((select v->'ngoc'->'types' from public.p2d_ky_cfg where k='cfg')) x order by random() limit 1;
      v_nd:=jsonb_build_object('gem',jsonb_build_object('key',v_gem||':5','n',1),'tieu_de','Lễ Hội Noel: Ngọc cấp 5');
    when 'ruong-tien' then
      v_cost:=150; v_cfg:=(select v from public.p2d_ht_cfg where k='cfg');
      select ordinality-1 into v_tier from jsonb_array_elements_text(v_cfg->'tier_rar') with ordinality x(r,ordinality) where r='tien' limit 1;
      if v_tier is null then raise exception 'chua_cau_hinh_pham_tien' using errcode='22023'; end if;
      v_level:=least(500,greatest(1,coalesce((v_nv.data->>'realm')::integer,0)*9+coalesce((v_nv.data->>'layer')::integer,1)-1));
      v_item:=public.p2d_ky_dong(public.p2d_ht_do(v_tier,v_level));
      v_nd:=jsonb_build_object('item',v_item,'tieu_de','Lễ Hội Noel: Trang bị phẩm Tiên');
    else raise exception 'qua_khong_co' using errcode='22023';
  end case;
  if v_row.bells < v_cost then raise exception 'thieu_chuong' using errcode='22023'; end if;
  insert into public.p2d_hom_thu(user_id,noi_dung,ly_do) values(v_uid,v_nd,'noel_doi');
  update public.p2d_event_player set bells=bells-v_cost, updated_at=now() where user_id=v_uid and event_id='noel' returning bells into v_new_bells;
  v_prev:=jsonb_build_object('ok',true,'sku',p_sku,'spent',v_cost,'bells',v_new_bells);
  insert into public.p2d_event_purchase(user_id,event_id,request_key,sku,result) values(v_uid,'noel',p_request_key,p_sku,v_prev);
  return v_prev;
end; $$;
revoke all on function public.p2d_noel_doi(text,text) from public, anon;
grant execute on function public.p2d_noel_doi(text,text) to authenticated;

update public.p2d_event set config = config || jsonb_build_object('shop', jsonb_build_array(
  jsonb_build_object('id','tu-van-sam','name','Tử Vân Sâm ×10','desc','Nguyên liệu luyện Tử Vân Đan.','cost',14,'reward','mat:tu-van-sam:10'),
  jsonb_build_object('id','tay-tuy-dan','name','Tẩy Tủy Đan ×1','desc','Đan dược quý để nâng phẩm linh căn.','cost',10,'reward','pill:tay-tuy-dan:1'),
  jsonb_build_object('id','tinh-thiet','name','Tinh Thiết ×10','desc','Nguyên liệu tinh luyện trang bị.','cost',3,'reward','mat:tinh-thiet:10'),
  jsonb_build_object('id','ngoc-cap-5','name','Ngọc cấp 5 ×1','desc','Ngẫu nhiên một loại ngọc cấp 5.','cost',15,'reward','gem:5'),
  jsonb_build_object('id','ruong-tien','name','Rương trang bị phẩm Tiên','desc','Một trang bị phẩm Tiên ngẫu nhiên, gửi vào Thư.','cost',150,'reward','gear:tien')
)) where event_id='noel';
