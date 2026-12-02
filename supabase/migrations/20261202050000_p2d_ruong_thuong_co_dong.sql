-- Dòng đầu của trang bị từ rương Thượng Cổ luôn có màu Thượng Cổ.
-- Chỉ đổi cách chọn màu; số dòng ban đầu vẫn là một và các dòng thêm vẫn cần Tẩy Luyện.
do $migration$
declare
  d text := pg_get_functiondef('public.p2d_doi_ruong_tn(text, text)'::regprocedure);
  anchor text := $anchor$  v_tier := public.p2d_ky_boc(array(
    select (x ->> 1)::numeric * (1 + coalesce((v_cfg -> 'tay' ->> 'pham_k')::numeric, (v_item_cfg ->> 'line_pham_k')::numeric, 0) * v_rarity_idx * (n - 1))
      from jsonb_array_elements(v_cfg -> 'mau') with ordinality a(x, n)
     order by n
  ));$anchor$;
  replacement text := $replacement$  if v_rarity = 'thuong-co' then
    if jsonb_typeof(v_cfg -> 'mau') is distinct from 'array' then
      raise exception 'thieu_mau_dong_ruong' using errcode = '55000';
    end if;
    if jsonb_array_length(v_cfg -> 'mau') = 0 then
      raise exception 'thieu_mau_dong_ruong' using errcode = '55000';
    end if;
    v_tier := jsonb_array_length(v_cfg -> 'mau') - 1;
  else
    v_tier := public.p2d_ky_boc(array(
      select (x ->> 1)::numeric * (1 + coalesce((v_cfg -> 'tay' ->> 'pham_k')::numeric, (v_item_cfg ->> 'line_pham_k')::numeric, 0) * v_rarity_idx * (n - 1))
        from jsonb_array_elements(v_cfg -> 'mau') with ordinality a(x, n)
       order by n
    ));
  end if;$replacement$;
  n integer;
begin
  if position('v_tier := jsonb_array_length(v_cfg -> ''mau'') - 1' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, anchor, ''))) / length(anchor);
  if n <> 1 then
    raise exception 'p2d_doi_ruong_tn: không thấy đúng một vị trí chọn màu dòng, tìm thấy %', n;
  end if;
  execute replace(d, anchor, replacement);
end
$migration$;
