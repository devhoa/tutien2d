-- Rương Tiên / Thượng Cổ: máy chủ tự tạo, ký và ghi trang bị cùng lúc trừ Tiên Ngọc.
-- Như vậy món mua đã nằm trong bản lưu máy chủ, không bị tính vào hạn mức món mới ở lần lưu sau.
insert into public.p2d_ky_cfg (k, v) values
('tn_item', '{"layers":9,"realms":9,"main_per_lvl":0.12,"line_pham_k":0.015,"rarities":["pham","linh","huyen","dia","thien","tien","thuong-co"],"bases":[{"id":"thiet-kiem","main":{"atk":4},"weight":0.3333333333333333},{"id":"thanh-van-kiem","main":{"atk":5},"weight":0.3333333333333333},{"id":"bo-y","main":{"hp":20},"weight":1},{"id":"huyen-giap","main":{"def":2},"weight":1},{"id":"pt-thuong-lang","main":{"crit":2},"weight":1},{"id":"pt-tu-nguyet","main":{"cdr":3},"weight":1},{"id":"pt-phan-lien","main":{"hp_pct":4},"weight":1},{"id":"pt-tu-tinh","main":{"crit_dmg":6},"weight":1},{"id":"pt-bang-lien","main":{"qi_gain":5},"weight":1},{"id":"pt-thuy-long","main":{"hp_pct":4},"weight":1},{"id":"pt-phuong-hoang","main":{"atk_pct":4},"weight":1},{"id":"pt-tinh-lien","main":{"qi_gain":5},"weight":1},{"id":"thiet-thuong","main":{"atk":5},"weight":0.3333333333333333},{"id":"ba-tieu-phien","main":{"atk":3},"weight":0.3333333333333333},{"id":"moc-cam","main":{"atk":3},"weight":0.3333333333333333},{"id":"tu-nguyet-liem","main":{"atk":5},"weight":0.3333333333333333},{"id":"truc-cung","main":{"atk":4},"weight":0.3333333333333333},{"id":"thien-mach-kiem","main":{"atk":7},"weight":0.3333333333333333},{"id":"lang-nha-kiem","main":{"atk":5},"weight":0.3333333333333333},{"id":"khieu-nguyet-dao","main":{"atk":5},"weight":0.3333333333333333},{"id":"lang-hon-kich","main":{"atk":5},"weight":0.3333333333333333},{"id":"tuyet-lang-phien","main":{"atk":3},"weight":0.3333333333333333},{"id":"huyen-nguyet-liem","main":{"atk":5},"weight":0.3333333333333333},{"id":"u-nguyet-luan","main":{"atk":5},"weight":0.3333333333333333},{"id":"phe-lang-phu","main":{"atk":5},"weight":0.3333333333333333},{"id":"lang-ngam-cam","main":{"atk":3},"weight":0.3333333333333333},{"id":"truy-nguyet-cung","main":{"atk":4},"weight":0.3333333333333333},{"id":"song-lang-chuy","main":{"atk":5},"weight":0.3333333333333333},{"id":"tinh-nguyet-truong","main":{"atk":5},"weight":0.3333333333333333},{"id":"phe-hon-ho-lo","main":{"atk":3},"weight":0.3333333333333333},{"id":"lang-vuong-chuy","main":{"atk":5},"weight":0.3333333333333333},{"id":"am-nguyet-tan","main":{"atk":3},"weight":0.3333333333333333},{"id":"song-phong-nhan","main":{"atk":5},"weight":0.3333333333333333},{"id":"lang-than-thu","main":{"atk":3},"weight":0.3333333333333333},{"id":"bo-hai","main":{"speed":3},"weight":1},{"id":"van-van-ngoa","main":{"speed":4},"weight":1},{"id":"bo-can","main":{"hp":15},"weight":1},{"id":"thiet-khoi","main":{"def":2},"weight":1},{"id":"thiet-gioi","main":{"crit":2},"weight":1},{"id":"linh-ngoc-gioi","main":{"crit_dmg":10},"weight":1},{"id":"pt-ngan-duc","main":{"hp_pct":4},"weight":1},{"id":"pt-u-hoa-toa","main":{"crit_dmg":6},"weight":1},{"id":"pt-huyet-diem","main":{"atk_pct":4},"weight":1}]}'::jsonb)
on conflict (k) do update set v = excluded.v;

-- Các máy khách cũ không được mua rương qua RPC thường rồi tự thêm món ở phía máy khách.
do $migration$
declare
  d text := pg_get_functiondef('public.p2d_doi_tn(text)'::regprocedure);
  neo text := '  select tn into v_gia from public.p2d_tn_gia where ma = p_ma and left(ma, 1) <> ''_'';';
  moi text := '  if p_ma in (''ruong-dia'', ''ruong-thuong-co'') then raise exception ''dung_ham_rieng'' using errcode = ''22023''; end if;' || chr(10) || neo;
begin
  if position('dung_ham_rieng' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, neo, ''))) / length(neo) <> 1 then
    raise exception 'p2d_doi_tn: không thấy đúng một vị trí chặn mua rương cũ';
  end if;
  execute replace(d, neo, moi);
end
$migration$;

create or replace function public.p2d_doi_ruong_tn(p_ma text, p_khoa text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := public.p2d_uid();
  v_key text := left(coalesce(p_khoa, ''), 64);
  v_result jsonb;
  v_nv public.p2d_nhan_vat%rowtype;
  v_price integer;
  v_rarity text;
  v_r public.p2d_pham%rowtype;
  v_item_cfg jsonb := (select v from public.p2d_ky_cfg where k = 'tn_item');
  v_cfg jsonb := (select v from public.p2d_ky_cfg where k = 'cfg');
  v_bag jsonb;
  v_next numeric;
  v_level integer;
  v_base jsonb;
  v_pool jsonb;
  v_stats jsonb;
  v_main jsonb := '{}'::jsonb;
  v_lines jsonb;
  v_sockets jsonb;
  v_line jsonb;
  v_stat text;
  v_val jsonb;
  v_tier integer;
  v_rarity_idx integer;
  v_slot integer;
  v_elem integer;
  v_uid_item bigint;
  v_tn integer;
begin
  if v_uid is null then raise exception 'chua_dang_nhap' using errcode = '42501'; end if;
  if v_key !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'khoa_sai' using errcode = '22023'; end if;
  if p_ma = 'ruong-dia' then
    v_rarity := 'tien';
  elsif p_ma = 'ruong-thuong-co' then
    v_rarity := 'thuong-co';
  else
    raise exception 'ma_sai' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('lenh:' || v_uid::text));
  select kq into v_result from public.p2d_lenh where user_id = v_uid and khoa = 'doi_ruong_tn:' || v_key;
  if found then return v_result || jsonb_build_object('lap', true); end if;

  select tn into v_price from public.p2d_tn_gia where ma = p_ma;
  if not found then raise exception 'ma_sai' using errcode = '22023'; end if;
  select * into v_nv from public.p2d_nhan_vat where user_id = v_uid for update;
  if not found then raise exception 'chua_luu' using errcode = '22023'; end if;
  if v_nv.tien_ngoc < v_price then raise exception 'thieu_tn' using errcode = '22023'; end if;

  v_bag := case when jsonb_typeof(v_nv.data -> 'bag') = 'array' then v_nv.data -> 'bag' else '[]'::jsonb end;
  if jsonb_array_length(v_bag) >= 40 + coalesce(v_nv.tui_mo, 0) then
    raise exception 'tui_qua_day' using errcode = '22023';
  end if;
  if jsonb_typeof(v_item_cfg) is distinct from 'object' or jsonb_typeof(v_cfg) is distinct from 'object' then
    raise exception 'thieu_cau_hinh_ruong' using errcode = '55000';
  end if;
  select * into v_r from public.p2d_pham where id = v_rarity;
  if not found then raise exception 'thieu_pham_ruong' using errcode = '55000'; end if;
  select (n - 1)::integer into v_rarity_idx
    from jsonb_array_elements_text(v_item_cfg -> 'rarities') with ordinality r(id, n)
   where id = v_rarity;
  if v_rarity_idx is null then raise exception 'thieu_bac_pham_ruong' using errcode = '55000'; end if;

  if v_nv.canh_gioi is null or v_nv.tang is null
     or v_nv.canh_gioi < 0 or v_nv.canh_gioi >= (v_item_cfg ->> 'realms')::integer
     or v_nv.tang < 1 or v_nv.tang > (v_item_cfg ->> 'layers')::integer then
    raise exception 'canh_gioi_sai' using errcode = '22023';
  end if;
  v_level := v_nv.canh_gioi * (v_item_cfg ->> 'layers')::integer + v_nv.tang - 1;
  if v_level < 0 or v_level > ((v_item_cfg ->> 'realms')::integer * (v_item_cfg ->> 'layers')::integer) - 1 then
    raise exception 'canh_gioi_sai' using errcode = '22023';
  end if;

  v_slot := public.p2d_ky_boc(array(
    select (b ->> 'weight')::numeric
      from jsonb_array_elements(v_item_cfg -> 'bases') with ordinality x(b, n)
     order by n
  ));
  v_base := v_item_cfg -> 'bases' -> v_slot;
  if v_base is null or jsonb_typeof(v_base -> 'main') is distinct from 'object' then
    raise exception 'khong_co_trang_bi' using errcode = '55000';
  end if;

  for v_stat, v_val in select key, value from jsonb_each(v_base -> 'main') loop
    v_stats := v_cfg -> 'cs' -> v_stat;
    if jsonb_typeof(v_stats) is distinct from 'array' then raise exception 'thieu_chi_so_ruong' using errcode = '55000'; end if;
    v_main := v_main || jsonb_build_object(v_stat, greatest(1, round(
      (v_val #>> '{}')::numeric
      * case when (v_stats ->> 2)::boolean then 1 else 1 + v_level * (v_item_cfg ->> 'main_per_lvl')::numeric end
      * v_r.mult
    )));
  end loop;

  v_pool := v_cfg -> 'pool' -> (v_base ->> 'id');
  if jsonb_typeof(v_pool) is distinct from 'array' or jsonb_array_length(v_pool) = 0 then
    raise exception 'thieu_dong_ruong' using errcode = '55000';
  end if;
  v_tier := public.p2d_ky_boc(array(
    select (x ->> 1)::numeric * (1 + coalesce((v_cfg -> 'tay' ->> 'pham_k')::numeric, (v_item_cfg ->> 'line_pham_k')::numeric, 0) * v_rarity_idx * (n - 1))
      from jsonb_array_elements(v_cfg -> 'mau') with ordinality a(x, n)
     order by n
  ));
  v_stat := v_pool ->> floor(random() * jsonb_array_length(v_pool))::integer;
  v_stats := v_cfg -> 'cs' -> v_stat;
  if jsonb_typeof(v_stats) is distinct from 'array' then raise exception 'thieu_chi_so_dong_ruong' using errcode = '55000'; end if;
  v_line := jsonb_build_object(
    's', v_stat,
    't', v_tier,
    'v', greatest(1, round(
      ((v_stats ->> 0)::numeric + random()::numeric * ((v_stats ->> 1)::numeric - (v_stats ->> 0)::numeric))
      * case when (v_stats ->> 2)::boolean then 1 else 1 + v_level * (v_cfg ->> 'lpl')::numeric end
      * (v_cfg -> 'mau' -> v_tier ->> 0)::numeric
    ))
  );
  v_lines := jsonb_build_array(v_line);
  v_slot := public.p2d_ky_boc(array(select x::numeric from jsonb_array_elements_text(v_cfg -> 'cap_w') with ordinality a(x, n) order by n)) + 1;
  select coalesce(jsonb_agg('null'::jsonb), '[]'::jsonb) into v_sockets from generate_series(1, v_r.lo);

  select coalesce(max(public.p2d_ky_so(it -> 'uid')), 0) + 1 into v_next
    from jsonb_array_elements(v_bag) it
   where jsonb_typeof(it) = 'object';
  if jsonb_typeof(v_nv.data -> 'nextUid') = 'number' then
    v_next := greatest(v_next, public.p2d_ky_so(v_nv.data -> 'nextUid'));
  end if;
  if v_next is null or v_next < 1 or v_next <> floor(v_next) or v_next > 9007199254740991 then
    raise exception 'uid_sai' using errcode = '22023';
  end if;
  v_uid_item := v_next::bigint;
  v_elem := floor(random() * jsonb_array_length(v_cfg -> 'he'))::integer;
  if v_elem < 0 or v_elem >= jsonb_array_length(v_cfg -> 'he') then raise exception 'thieu_he_ruong' using errcode = '55000'; end if;

  v_result := public.p2d_ky_dong(jsonb_build_object(
    'uid', v_uid_item,
    'base', v_base ->> 'id',
    'rarity', v_rarity,
    'lvl', v_level,
    'main', v_main,
    'lines', v_lines,
    'cap', v_slot,
    'sockets', v_sockets,
    'el', v_cfg -> 'he' ->> v_elem
  ));
  if not public.p2d_mon_hop_le(v_result - 'sig') or not public.p2d_lo_hop_le(v_result - 'sig') then
    raise exception 'trang_bi_ruong_sai' using errcode = '55000';
  end if;

  perform set_config('p2d.ly_do', 'doi_tn:' || p_ma, true);
  v_tn := v_nv.tien_ngoc - v_price;
  v_nv.data := v_nv.data || jsonb_build_object('tn', v_tn, 'nextUid', v_uid_item + 1);
  v_nv.data := jsonb_set(v_nv.data, '{bag}', v_bag || jsonb_build_array(v_result));
  update public.p2d_nhan_vat
     set data = v_nv.data, tien_ngoc = v_tn, phien_ban = phien_ban + 1, updated_at = now()
   where user_id = v_uid
   returning phien_ban into v_nv.phien_ban;
  v_result := jsonb_build_object('tn', v_tn, 'item', v_result, 'phien_ban', v_nv.phien_ban);
  insert into public.p2d_lenh (user_id, khoa, kq) values (v_uid, 'doi_ruong_tn:' || v_key, v_result);
  return v_result;
end;
$function$;
revoke all on function public.p2d_doi_ruong_tn(text, text) from public, anon;
grant execute on function public.p2d_doi_ruong_tn(text, text) to authenticated;
