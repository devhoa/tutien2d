-- Shop Tiên Ngọc thêm pháp bảo phẩm Thượng Cổ ngẫu nhiên.
-- Ghi lại đầy đủ bảng giá hiện tại để kiểm tra data/topup.json và máy chủ cùng một nguồn giá.
insert into public.p2d_tn_gia (ma, tn) values
  ('thu-lenh', 9), ('dao-van-thach', 50), ('ruong-dia', 180), ('da-tay', 60), ('ngoc-3', 90),
  ('ao-tien-nhan', 300), ('ao-hoang-kim', 600), ('ao-tu-liem', 10), ('ao-huyet-nguyet', 60),
  ('ao-tp-18', 10), ('ao-tp-19', 10),
  ('tay-tuy-dan', 80), ('ngoc-cap-4', 70), ('ruong-thuong-co', 1200), ('phap-bao-thuong-co', 1800), ('yeu-vuong-dan', 50),
  ('_qua_ra_mat', 100), ('_the_ngay', 100), ('_the_ngay_lt', 300),
  ('_doi_ten_tong', 80), ('_bo_do_3', 60), ('_bo_do_4', 120)
on conflict (ma) do update set tn = excluded.tn;
