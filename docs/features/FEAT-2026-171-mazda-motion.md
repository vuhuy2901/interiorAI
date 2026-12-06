# [FEAT-2026-171] Mở cửa và chuyển động bánh Mazda

| Trường | Giá trị |
|---|---|
| Trạng thái | FROZEN |
| Phiên bản hợp đồng | 1.2 |
| Owner | Codex |
| Người chấp thuận | Người dùng yêu cầu thêm nội thất, mở cửa và bánh chuyển động |
| Ngày tạo / Frozen at | 2026-12-06 |
| Revision bắt đầu | 3dcd446b46d3b0fbe05a07f637f09c5c5555b0e5 |
| Revision cuối | 1584cb450607916537712e6d021cdbf6989b4e9d (implementation checkpoint; còn nghiệm thu ảnh) |

## 1. Bối cảnh
Viewer mới có tháo rời toàn bộ; người dùng yêu cầu thêm mở cửa và chuyển động bánh. Kính/gương nguồn đang gộp nhiều bên nên cần tách để đi theo cửa.

## 2. Mục tiêu
Mở/đóng riêng bốn cửa cùng kính, gương và nội thất cửa; quay bánh và đánh lái bánh trước trong viewer. Giữ chế độ tháo/ráp và bản GLB có part metadata.

## 3. Phạm vi
- In scope: Tách kính cửa/viền dưới/gương theo bên, khai báo bản lề cho vỏ và ốp cửa, thêm metadata trục quay bánh; điều khiển mở/đóng bốn cửa, quay/dừng bánh, góc đánh lái. Bổ sung phần mép/ốp cửa cần thiết khi mở. Bảo vệ việc chọn chi tiết khi kéo xoay camera.
- Out of scope: Không mô phỏng xe chạy trên đường/vật lý/va chạm, không giả chuyển động động cơ; không làm lại kiểu thân xe hoặc thay cabin đã chốt; không backend/deploy. GLB chuyển động qua metadata viewer, không hứa animation clip tương thích mọi app.

## 4. Dependency và bảo vệ
Three hiện có, converter nguồn và file người dùng được giữ. Không thêm dependency chung; không ảnh hưởng dịch vụ khác.

## 5. Thiết kế/kế hoạch
Tách primitives cửa phụ theo vị trí mà không mất UV/normal. Đặt hinge theo mép trước mỗi cửa, wheel pivot theo tâm bánh nguồn. Viewer áp dụng phép quay quanh pivot rồi offset tháo rời; mỗi frame xuất phát từ transform gốc để không bị trôi. Tháo toàn bộ/ráp lại reset cửa/bánh về trạng thái kiểm soát rõ ràng. Controls dùng phong cách hiện có.

## 6. Component
- ui/scripts/convert-mazda-sketchup.py, generate-mazda-cabin.mjs và helper Mazda nếu cần: metadata, tách nhóm cửa/chi tiết mép.
- ui/src/features/atelier/Mazda3TeardownPage.tsx và mazda3-teardown.css: thao tác/animation.
- ui/public/models/mazda3-sketchup.glb: tái tạo; docs/features/FEAT-2026-171-*: contract/evidence.

## 7. Acceptance
- [ ] AC-01: Bốn cửa mở ra ngoài quanh mép trước và đóng đúng vị trí; kính/gương/ốp đúng cửa đi theo, không kéo kính chắn gió/cửa khác.
- [ ] AC-02: Bốn bánh quay đúng tâm, hai bánh trước đánh lái, thân xe đứng yên; tắt chuyển động được.
- [ ] AC-03: Tháo/ráp, ẩn nhóm/chọn chi tiết/tải GLB vẫn hoạt động, kéo camera không chọn nhầm linh kiện.
- [ ] AC-04: Giữ bệ giữa gọn, các màn hình/ghế, gầm mới và sửa khe/xả của FEAT-170.

## 8. Verification
Kiểm tra số tam giác được giữ khi chia kính; bounds/pivot hữu hạn; kiểm UI bốn cửa, bánh, đánh lái và đổi qua lại tháo/ráp; build UI, kiểm token gates ghi rõ lỗi ngoài phạm vi; diff check.

## 9. Rủi ro/rollback
Nguồn không phải CAD bản lề: pivot được căn theo hình học và kiểm hình ảnh. Các texture/group chia sai: kiểm đối chiếu phần nguồn và quay từng cửa. Rollback các file tính năng về revision bắt đầu, giữ bản sửa FEAT-170 mới nhất khi cần.

## 10. FROZEN
Scope/non-goals/AC/dependency/rollback/verification đã rõ, chốt bởi Codex theo yêu cầu chat ngày 2026-12-06 trước implementation.

## 11. Change Log
Chưa có.
## 12. Implementation log
Chưa có.
## 13. Verification evidence
Chưa có.
## 14. Kết quả
Chưa đóng.

### CR-001 — Ốp kín mặt trong bốn cửa
- Người dùng gửi ảnh cửa mở: ốp hình chữ nhật nhỏ để lộ mặt trắng gốc; yêu cầu ốp nhựa phủ full cánh.
- Thay đổi/chấp thuận: Dựng lớp ốp theo chính hình học mặt trong của từng cửa, giữ biên dạng toàn cánh, thêm độ lõm mềm; bỏ tấm chữ nhật nhỏ, căn tay vịn/loa/nút kính vào lớp ốp mới và đổi vật liệu mặt trong trắng còn lại. Phê duyệt bằng yêu cầu trực tiếp của người dùng.
- AC-05: Mở từng cửa không còn mảng trắng mặt trong; lớp ốp kín tới mép dưới/trước/sau, phụ kiện đi theo và áp vào ốp; sơn đỏ mặt ngoài không đổi.
- Phạm vi thêm helper xử lý hình học ốp và metadata converter; version 1.1 FROZEN trước triển khai.

### CR-002 — Sàn cabin kín và che cụm truyền động
- Người dùng gửi ảnh cửa mở, nhìn thấy hộp số và khung gầm dưới ghế; yêu cầu không lộ gầm trong cabin.
- Chấp thuận: yêu cầu trực tiếp. Thay sàn nhỏ bằng sàn kín tới bậc cửa, ụ giữa che truyền động, lớp che chân ghế sau/vách sau và hốc bánh cần thiết. Vẫn giữ cơ khí đầy đủ trong chế độ gầm/tháo rời.
- AC-06: Khi ráp và mở cửa, không nhìn xuyên sàn xuống hộp số/gầm; sàn nối bậc cửa và vách máy, phía sau có lớp che dưới ghế; không bịt mất hộc cốc hoặc phần ghế/cần số.
- Ảnh hưởng: generator cabin, GLB và kiểm ảnh mở cửa; version 1.2 FROZEN trước sửa.

### Kiểm tra CR-002 lần đầu chưa đạt
Ảnh phản hồi tiếp theo cho thấy mặt sàn đã kín từ trên nhưng còn khe đứng giữa mép sàn và bậc cửa. Bổ sung thành bên kín dọc hai bên và đoạn nối phía trước/sau trong AC-06 đã chốt; không đổi scope/version.

### Checkpoint tích hợp ngày 2026-12-06
- Bản tích hợp với FEAT-172: 538 chi tiết; động cơ 31 phần, bốn nhóm cửa và 8 node lăn bánh giữ nguyên. Build UI PASS 13.46 s, GLB finite/index validation PASS, diff check PASS.
- FEAT-170 CR-002: sleeve chrome dài .03 m, mép ngoài Z=2.1335; chưa nghiệm thu ảnh cận cuối riêng.
- FEAT-171 CR-002: bổ sung thành đứng xuống Y=.205 dọc hai bậc và bốn endcap. Bản build trước cốp PASS 12.54 s. Lượt chụp ảnh cuối bị người dùng Escape, không coi ảnh khe sàn đã đạt. Lượt hiện tại native Chrome bị thao tác người dùng xen vào; chưa hoàn tất kiểm ảnh sau cùng.
- Giữ trạng thái chưa đóng, bảo lưu các phản hồi thất bại và yêu cầu nghiệm thu còn lại.

- Revision implementation kiểm tra và bàn giao: `1584cb450607916537712e6d021cdbf6989b4e9d`. Commit kế tiếp chỉ ghi bằng chứng này; chưa CLOSED.
