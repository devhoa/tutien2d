-- Mở phẩm Tiên và Thượng Cổ cho hệ Pháp Bảo Luyện Chế.
-- Client vẫn chịu giới hạn 4 ô khảm và trần cấp theo cảnh giới như các phẩm cũ.
do $migration$
declare
  d text := pg_get_functiondef('public.p2d_kiem_phap_bao()'::regprocedure);
  cu text := 'v_grades text[] := ''{pham,linh,huyen,dia,thien}''';
  moi text := 'v_grades text[] := ''{pham,linh,huyen,dia,thien,tien,thuong-co}''';
  n integer;
begin
  if position('thuong-co' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, cu, ''))) / length(cu);
  if n <> 1 then raise exception 'p2d_kiem_phap_bao: không tìm thấy đúng một danh sách phẩm cũ (tìm thấy %), chưa sửa', n; end if;
  execute replace(d, cu, moi);
end
$migration$;

create or replace function public.p2d_pb_gia(p_lv integer, p_grade text)
returns bigint language sql immutable set search_path = '' as $$
  select round(300 * power(1.2::numeric, p_lv) * (1 + 0.5 * greatest(0, coalesce(array_position(array['pham', 'linh', 'huyen', 'dia', 'thien', 'tien', 'thuong-co'], p_grade), 1) - 1)))::bigint
$$;
