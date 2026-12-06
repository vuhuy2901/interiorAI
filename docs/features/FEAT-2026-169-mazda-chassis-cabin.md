# [FEAT-2026-169] Gầm tham chiếu mới và nội thất Mazda chi tiết

| Trường | Giá trị |
|---|---|
| Trạng thái | CLOSED |
| Phiên bản hợp đồng | 1.2 |
| Owner | Codex |
| Người chấp thuận | Người dùng yêu cầu ghép traditional_car_chassis.glb và bổ sung nội thất |
| Ngày tạo | 2026-12-06 |
| Frozen at | 2026-12-06 |
| Revision bắt đầu | 02be6dfa2a1a98ac5a36b72aea4f602e84f48849 |
| Revision cuối | efa5f1156e82bf4fe1b2bb8ff20182b9fc761d70 |

## 1. Bối cảnh
Người dùng cung cấp traditional_car_chassis.glb, yêu cầu thay bộ gầm cũ, tách nhỏ động cơ và cải thiện nội thất đang thiếu vô lăng/màn hình/điều hòa.

## 2. Mục tiêu
Giữ hình dáng Mazda+3.skp, ghép bộ cơ khí mới và nội thất có chi tiết nhìn rõ trong chế độ khoang lái; mọi cụm bổ sung có thể bung và ráp lại.

## 3. Phạm vi
### In scope
- Import bộ gầm do người dùng cung cấp, bảo toàn vật liệu và hình học; căn chỉnh vào vỏ Mazda.
- Tách các thành phần hình học rời của động cơ, truyền động, hệ treo, phanh; bỏ bánh donor trùng bánh Mazda.
- Thay nội thất đơn giản bằng ghế tham chiếu CC0, vô lăng, táp lô bo cong, bảng đồng hồ, màn hình trung tâm, cửa gió, điều hòa, cần số và bệ giữa; chi tiết có tên và vector bung riêng.
- Cập nhật converter/generator, GLB mặc định, góc nhìn khoang lái và ghi nguồn.
### Out of scope
- Không cam kết CAD OEM Mazda 2020 hoặc tạo các bộ phận bên trong không tồn tại trong donor.
- Không thay backend, database, các trang khác; không triển khai công khai.

## 4. Dependency và tài nguyên cần bảo vệ
Dùng openskp/numpy/trimesh ở môi trường tạm và Three đã có; không sửa dependency chung. Giữ file nguồn người dùng, dữ liệu và dịch vụ khác.

## 5. Thiết kế và kế hoạch triển khai
1. Bake transform donor, căn trục và kích thước theo bánh Mazda.
2. Tách connected components với vật liệu/UV giữ nguyên; đặt tên và hướng bung riêng.
3. Dựng nội thất bo cong và nhập ghế/vô lăng đã có; ghép vào GLB nguồn.
4. Kiểm tra hình ảnh ráp/bung, gầm, động cơ và cabin; build UI.

## 6. File/component dự kiến thay đổi
| File hoặc component | Loại thay đổi | Lý do |
|---|---|---|
| paperclip/ui/scripts/*mazda* | Sửa/thêm converter và generator | Import/split cơ khí và nội thất |
| paperclip/ui/assets/source/traditional_car_chassis.glb | Thêm | Nguồn tái tạo |
| paperclip/ui/public/models/mazda3-sketchup.glb | Tái tạo | File tích hợp |
| paperclip/ui/src/features/atelier/Mazda3TeardownPage.tsx | Sửa | Góc nhìn và mô tả |
| docs/features/FEAT-2026-169-* | Tài liệu | Hợp đồng và bằng chứng |

## 7. Acceptance criteria
- [x] AC-01: Vỏ Mazda nguồn được giữ; không còn donor pickup trong GLB mặc định.
- [x] AC-02: Bộ gầm mới có máy, hộp số, két nước, truyền động, hệ treo/phanh và khung; máy có hơn 9 phần tháo rời và hướng bung khác nhau.
- [x] AC-03: Cabin có ghế cong, vô lăng, đồng hồ, màn hình, cửa gió, điều hòa và bệ điều khiển; nhìn thấy rõ bằng nút khoang lái.
- [x] AC-04: Ráp/bung/ẩn nhóm/chọn chi tiết và tải GLB hoạt động; không mất vật liệu donor.

## 8. Verification plan
| Kiểm tra | Lệnh/cách chạy | Kết quả mong đợi |
|---|---|---|
| GLB | Kiểm đếm node, nguồn, accessor hữu hạn, bounds và ảnh nhúng | Không mất nhóm; có chi tiết mới |
| Hình ảnh | Preview trực tiếp ráp/bung/động cơ/gầm/cabin | Các cụm rõ, không xuyên vỏ đáng kể |
| UI | pnpm --filter @paperclipai/ui build và token gates | Thành công hoặc ghi rõ giới hạn môi trường |

## 9. Rủi ro và rollback
Donor là gầm minh họa không phải CAD Mazda: ghi rõ nguồn. Phân tách quá nhỏ gây nặng: gom mảnh rất nhỏ, chỉ tách phần có nghĩa hình học. Lệch kích thước: kiểm ảnh thực tế.
Rollback: khôi phục các file của tính năng về 02be6dfa2a1a98ac5a36b72aea4f602e84f48849.

## 10. Xác nhận đóng băng
- [x] Phạm vi và non-goals đã rõ.
- [x] Acceptance criteria kiểm tra được.
- [x] Dependency dùng chung đã được bảo vệ.
- [x] Kế hoạch rollback và verification đã đủ.
- Trạng thái chuyển sang FROZEN bởi Codex theo yêu cầu người dùng ngày 2026-12-06.

## 11. Change Log
Chưa có.

## 12. Implementation log
Chưa có.

## 13. Verification evidence
Chưa có.

## 14. Kết quả và đóng chức năng
Chưa đóng.

### CR-001 — Hoàn thiện cần số và chất lượng nội thất
- Thời điểm: 2026-12-06.
- Yêu cầu: Người dùng gửi ảnh khoang lái và yêu cầu "cải thiện hộp số lên đi cải thiện mọi thứ lên đi".
- Diễn giải theo ảnh: Cụm cần số/bệ giữa cần hình học, ký hiệu và vật liệu chi tiết hơn; tiếp tục chỉnh nội thất trong phạm vi tích hợp Mazda.
- Thay đổi: Thêm bọc da/chân cần số, viền, chỉ báo P–R–N–D, nút điều khiển có biểu tượng; hộc cốc có lòng rỗng; đồng bộ vật liệu ghế/táp lô/cửa, tinh chỉnh cửa gió và bảng điều hòa.
- Acceptance bổ sung AC-05: Ảnh cận cảnh thấy rõ cấu tạo cần số, chữ số, cụm commander, lòng hộc cốc; các chi tiết vẫn tách/ráp và giữ ghế, màn hình, gầm mới.
- Ảnh hưởng: generator cabin/artwork, GLB và kiểm tra hình ảnh cận cảnh. Không đổi backend.
- Chấp thuận: Yêu cầu trực tiếp của người dùng trong chat; Codex triển khai.
- Phiên bản mới: 1.1, FROZEN trước khi triển khai CR.

### Bằng chứng vòng đầu trước CR-001
- Preview 347 chi tiết; động cơ 31 phần với 31 hướng bung, 18.974 tam giác động cơ được giữ nguyên.
- Cabin 105 phần; ảnh xem trực tiếp có ghế, vô lăng, 3 màn hình, điều hòa, cửa gió. Người dùng yêu cầu cải thiện thêm chất lượng cần số theo ảnh.
- UI build thành công. Token gates toàn repo báo 151 vi phạm có sẵn ngoài các file Mazda.
- Đã kiểm tra ráp/bung, chọn Engine 025, khoang máy, khung gầm và không có lỗi console.

### CR-002 — Rút gọn bệ giữa theo ảnh phản hồi
- Thời điểm: 2026-12-06.
- Yêu cầu/chấp thuận: Người dùng chỉ ra bệ giữa dài tới hàng ghế sau; yêu cầu rút ngắn, đưa lên phía trước, phù hợp Mazda 3 phổ thông.
- Thay đổi: Rút ngắn thân/viền bệ, thu tay vịn và đẩy lên giữa ghế trước; bố trí lại hộc cốc/cụm nút để không chồng nhau và chừa chỗ hàng ghế sau. Không thêm tiện nghi xa xỉ.
- AC-06: Bệ/tay vịn kết thúc gần lưng ghế trước, tách khỏi đệm ghế sau; các cụm cần số, hộc cốc, núm điều khiển vẫn nằm đúng trên bệ, không lơ lửng hoặc chồng hình.
- Ảnh hưởng: Generator cabin, vị trí chi tiết và GLB, kiểm tra ảnh từ trên/cạnh. Giữ nguyên máy/gầm.
- Version mới: 1.2, FROZEN trước sửa.

### Triển khai và kiểm tra cuối — 2026-12-06
- Kết quả tích hợp: 474 chi tiết: 27 thân vỏ, 23 kính/đèn, 86 bánh/phanh, 57 gầm, 49 truyền động (31 chi tiết động cơ), 232 nội thất.
- Giữ nguyên 18.974 tam giác động cơ donor; 31 vector bung khác nhau. Bỏ bánh donor trùng và thay toàn bộ phần cơ khí pickup cũ.
- Hình học/UV/vật liệu donor được bake và giữ; nội thất dùng ghế/vô lăng Mint CC0 đã có trong repo cùng các chi tiết tự dựng.
- Cần số có chân da, đường chỉ, stem, tay nắm, nút nhả, chỉ báo P/R/N/D/M; bệ có commander, volume, phanh tay, nút chức năng và hộc cốc có lòng thật.
- CR-002: Console kết thúc tại Z=0.200 m; tay vịn kết thúc Z=0.195 m; đệm ghế sau bắt đầu Z=0.537 m. Khoảng hở 0.337 m. Tay vịn cũ kết thúc Z=0.615 m, rút về trước 0.420 m. Hai hộc cốc chuyển lên Z=-0.610 m, phía trước cần số.
- Tham khảo bố trí hộc cốc phía trước: https://www.mazdausa.com/static/manuals/2020/mazda3_v2/contents/06040501.html và mục Interior Features trong manual Mazda3 2020. Đây vẫn là mô hình ghép minh họa trên thân SKP 2014 người dùng chọn, không phải CAD Mazda 2020.
- Kiểm tra GLB cuối PASS: 474 part nodes, chỉ số đỉnh hợp lệ, tọa độ hữu hạn, texture/image index hợp lệ, mọi ảnh nhúng; đầy đủ các chi tiết cần số/cabin và 31 phần máy. SHA256: 59d21283ef11d63831dde01ab778989b4dd51ec0b2db1406cfcc8a1c297f75f2; 38.393.200 bytes.
- Browser preview: kiểm tra trực tiếp gầm/máy/cabin, bung/ráp, chọn Engine 025; kiểm tra ảnh cabin cận từ trên sau CR-002 thấy khoảng chân sau trống và bệ ngắn. Console log không có error ở lượt kiểm tra.
- Sàn trưng bày hạ theo mức bung để không che chi tiết gầm. Nút tháo toàn bộ trả góc camera rộng. Tài nguyên texture được giải phóng khi rời trang.
- Build UI: pnpm --filter @paperclipai/ui build; log tại %TEMP%/mazda3-skp-import/build169-final.log. Vòng trước thành công; vòng cuối đang xác nhận.
- Token gates: 151 vi phạm có sẵn ở components/pages khác; không có Mazda trong danh sách. Không sửa ngoài phạm vi.
- git diff --check: PASS.

### Tái tạo
Môi trường Python: openskp==1.8.0, numpy, trimesh, pillow (các dependency đã cài riêng trong %TEMP%/mazda3-skp-import/pkg). Node dùng Three có sẵn trong UI.

```powershell
$env:PYTHONPATH = "$env:TEMP/mazda3-skp-import/pkg"
python paperclip/ui/scripts/generate-mazda-screen-art.py
node paperclip/ui/scripts/generate-mazda-cabin.mjs
python paperclip/ui/scripts/convert-mazda-sketchup.py "C:/Users/TUAN/Downloads/Mazda+3.skp" "paperclip/ui/public/models/mazda3-sketchup.glb" --mechanics "paperclip/ui/assets/source/traditional_car_chassis.glb" --cabin "$env:TEMP/mazda3-skp-import/cabin.glb"
```

### Hạn chế và bàn giao
- Cơ khí dùng bộ donor người dùng cung cấp, không khẳng định đúng hệ truyền động OEM Mazda; chỉ tách hình học thực có, không tự thêm piston/bánh răng nội bộ không có trong file nguồn.
- GLB có mesh riêng và metadata bung; thao tác bung/ráp được thực hiện bởi viewer Atelier, không phải animation clip dựng sẵn cho mọi ứng dụng GLB.
- Tệp bàn giao: C:/Users/TUAN/Downloads/mazda3_gam_moi_noi_that_chi_tiet.glb; cũng có nút Tải GLB trên preview.
- Không chạy lại toàn bộ bộ test repo/backend; phạm vi là mô hình tĩnh, converter và viewer. Không có deploy/PR/CI trong nhiệm vụ này.


### Đóng chức năng — 2026-12-06
- Revision triển khai cuối: efa5f1156e82bf4fe1b2bb8ff20182b9fc761d70. Các kiểm tra ở trên chạy trên đúng nội dung triển khai đã commit; không có thay đổi code sau kiểm tra.
- Build UI cuối PASS trong 15.48s, kèm cảnh báo chunk/dynamic import có sẵn. AC-01 đến AC-06 đạt trong phạm vi mô hình minh họa đã nêu.
- Trạng thái CLOSED bởi Codex; không còn việc triển khai trong phạm vi. Rollback về 02be6dfa2a1a98ac5a36b72aea4f602e84f48849 đối với các file của tính năng.
