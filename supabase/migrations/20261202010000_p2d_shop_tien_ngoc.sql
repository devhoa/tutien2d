-- Thêm hàng cao cấp cho Shop Tiên Ngọc (data/topup.json).
-- Bảng giá được dùng bởi p2d_doi_tn / p2d_doi_tn2; giữ đồng bộ toàn bộ mã hàng và giá hiện tại.
insert into public.p2d_tn_gia (ma, tn) values
  ('thu-lenh', 9), ('dao-van-thach', 50), ('ruong-dia', 180), ('da-tay', 60), ('ngoc-3', 90),
  ('ao-tien-nhan', 300), ('ao-hoang-kim', 600), ('ao-tu-liem', 10), ('ao-huyet-nguyet', 60),
  ('ao-tp-18', 10), ('ao-tp-19', 10),
  ('tay-tuy-dan', 80), ('ngoc-cap-4', 70), ('ruong-thuong-co', 1200), ('yeu-vuong-dan', 50),
  ('_qua_ra_mat', 100), ('_the_ngay', 100), ('_the_ngay_lt', 300),
  ('_doi_ten_tong', 80), ('_bo_do_3', 60), ('_bo_do_4', 120)
on conflict (ma) do update set tn = excluded.tn;
