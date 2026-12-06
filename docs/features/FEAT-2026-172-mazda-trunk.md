# [FEAT-2026-172] Mở cốp và xem khoang hành lý Mazda

| Trường | Giá trị |
|---|---|
| Trạng thái | VERIFYING |
| Phiên bản hợp đồng | 1.0 |
| Owner | Codex |
| Người chấp thuận | Người dùng yêu cầu mở cốp và xem bên trong |
| Ngày tạo / Frozen at | 2026-12-06 |
| Revision bắt đầu | 3dcd446b46d3b0fbe05a07f637f09c5c5555b0e5 + thay đổi FEAT-170/171 đang có |
| Revision cuối | 1584cb450607916537712e6d021cdbf6989b4e9d (implementation checkpoint; còn nghiệm thu ảnh) |

## 1. Bối cảnh
Đã có cửa/bánh chuyển động. Cốp nguồn là node riêng nhưng chưa có bản lề, điều khiển hay khoang hành lý kín.
## 2. Mục tiêu
Mở/đóng cốp sau để nhìn thấy khoang hành lý có lớp lót, sàn và vách, không nhìn xuyên xuống gầm.
## 3. Phạm vi
- In scope: metadata bản lề cốp, nắp/đèn trong/logo/ốp nắp đi cùng; sàn, vách lót, gờ miệng và chi tiết khoang hành lý; nút mở/đóng và góc xem cốp.
- Out of scope: không cốp điện/vật lý/va chạm hoặc CAD OEM; không thay backend/dependency, kiểu thân xe, các phần đã chốt.
## 4. Dependency và bảo vệ
Giữ nguồn SKP/donor và mọi sửa sàn/cửa/bánh đang có. Three và pipeline hiện có. Không tác động dịch vụ/dữ liệu chung.
## 5. Thiết kế/kế hoạch
Bản lề ngang X ở mép trước nắp cốp. Chuyển động từ transform gốc, reset khi tháo/ráp. Dựng khoang lót nằm trong thân sau, miệng hở dưới nắp và kín xuống gầm. Nút xem cốp đưa camera ra phía sau trên cao.
## 6. Component
ui/scripts/mazda_motion.py, generate-mazda-cabin.mjs, convert-mazda-sketchup.py; ui/src/features/atelier/Mazda3TeardownPage.tsx và CSS nếu cần; GLB mặc định và Downloads; feature contract.
## 7. Acceptance
- [ ] AC-01: Nắp cốp mở lên đúng mép trước, logo/đèn gắn trên nắp đi theo; đóng về đúng thân xe.
- [ ] AC-02: Góc xem cốp nhìn vào khoang có sàn/vách lót kín, không thấy gầm; lớp lót nắp không trắng.
- [ ] AC-03: Cửa/bánh/tháo–ráp/ẩn nhóm còn hoạt động; tháo/ráp reset cốp; GLB có node riêng và metadata.
## 8. Verification
Kiểm bounds/pivot/hình học của nắp, khoang; build UI; kiểm ảnh mở/đóng nếu điều khiển UI khả dụng, ghi rõ giới hạn nếu bị dừng; diff check và tính toàn vẹn GLB.
## 9. Rủi ro và rollback
Nguồn có chi tiết nhóm chung: gắn chỉ các phần nằm trên nắp; kiểm mở và giữ kính sau cố định. Tránh liner xuyên thân bằng đo bounds. Rollback riêng phần cốp về bản trước tác vụ, giữ các sửa FEAT-170/171.
## 10. Đóng băng
Phạm vi/non-goals/AC/dependency/verification/rollback đã rõ. FROZEN bởi Codex ngày 2026-12-06 theo yêu cầu người dùng trước implementation.
## 11. Change Log
Chưa có.
## 12. Implementation log
Chưa có.
## 13. Verification evidence
Chưa có.
## 14. Kết quả
Chưa đóng.

### Triển khai và kiểm tra ngày 2026-12-06
- Tám node nắp/logo/đèn/ốp/tay kéo dùng chung pivot `[0, 1.075, 1.80]`, mở -1.65 rad quanh X; kính sau và đèn ngoài cố định. Ốp nắp sao hình học mặt trong nguồn, màu than.
- Khoang hành lý có sàn kín, hai vách hông, vách trước, bậc tải/gioăng, tấm chống xước, móc giữ đồ, đèn và tay kéo. Giữ 31 phần động cơ, 8 node lăn bánh, bốn nhóm cửa và các thành sàn CR-002 của FEAT-171.
- UI có Mở/Đóng cốp sau và Xem khoang cốp; xem cốp đặt camera phía sau, mở cốp và ráp xe; tháo toàn bộ/Lắp lại reset cốp.
- PASS: generate cabin + converter; toàn bộ tọa độ hữu hạn và chỉ số tam giác trong bounds; 538 parts. Tám node cốp chung pivot, kính sau không có motion cốp. Nắp mở có bounds `[-.610,1.066,1.779]..[.616,1.507,2.225]`; quay ngược khớp vị trí gốc trong 1e-6 m.
- PASS: `pnpm --filter @paperclipai/ui build`, 13.46 s, log `%TEMP%/mazda3-skp-import/build172.log`; chỉ cảnh báo chunk lớn. `git diff --check` PASS.
- GLB 42,937,408 bytes, SHA256 `bc99687e65530671faf41cfa0e32bdc45b5b347f40e6bad65b7f1bfe499bcf4c`. Đã cập nhật bản Downloads `mazda3_gam_moi_noi_that_chi_tiet.glb`.
- Native Chrome tải thành công bản 538 chi tiết và hai nút cốp. Đã quan sát xe đóng từ phía sau. Kiểm thử mở/đóng và góc nhìn khoang chưa hoàn tất: công cụ liên tục báo `user input was detected in this window`; dừng can thiệp để người dùng tiếp tục thao tác. Không coi ảnh nội thất cốp/motion đã xác minh.
- Giữ VERIFYING, chưa CLOSED vì còn nghiệm thu hình ảnh AC-01/02/03. Mô hình ghép minh họa, không phải CAD OEM.

- Revision implementation kiểm tra và bàn giao: `1584cb450607916537712e6d021cdbf6989b4e9d`. Commit kế tiếp chỉ ghi bằng chứng này; chưa CLOSED.
