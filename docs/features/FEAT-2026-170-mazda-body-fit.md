# [FEAT-2026-170] Khép khoang máy và căn đuôi gầm Mazda

| Trường | Giá trị |
|---|---|
| Trạng thái | FROZEN |
| Phiên bản hợp đồng | 1.2 |
| Owner | Codex |
| Người chấp thuận | Yêu cầu trực tiếp của người dùng kèm hai ảnh lỗi |
| Ngày tạo / Frozen at | 2026-12-06 |
| Revision bắt đầu | b210dd5f32094468a954b69bf469aee1ee01c0cd |
| Revision cuối | 1584cb450607916537712e6d021cdbf6989b4e9d (implementation checkpoint; còn nghiệm thu ảnh) |

## 1. Bối cảnh
Ảnh người dùng cho thấy khoảng trống giữa táp lô và capo lộ cơ khí bên dưới; hai đầu chi tiết xả nhô sau cản. Đo mô hình: mép capo giữa Z=-1.147, táp lô trước Z=-1.048; xả donor kéo tới Z=2.367 trong khi cản sau tới Z=2.277 và có đường cong phía cạnh.

## 2. Mục tiêu
Khép khe trước cabin bằng tấm cowl/vách ngăn hợp lý và căn phần đuôi cơ khí vừa thân xe, giữ tháo/ráp.

## 3. Phạm vi
- In scope: Thêm tấm chân kính/cowl kín có độ dày, vách ngăn cabin–máy; thu phần đuôi xả và gầm nhô khỏi cản khi cần. Tái tạo GLB và bản bàn giao Downloads.
- Out of scope: Không thay kiểu xe, nội thất/bệ giữa đã chốt, hệ truyền động, backend, dependency chung; không cam kết CAD OEM.

## 4. Dependency và tài nguyên cần bảo vệ
Giữ nguyên file nguồn người dùng. Dùng pipeline Three/openskp/trimesh hiện có. Không tác động dịch vụ/dữ liệu dùng chung.

## 5. Thiết kế và kế hoạch
Đo mép capo, táp lô, cản và donor; thêm mesh kín theo đường cong mép thân; thu đuôi cơ khí theo đoạn sau trục sau để không đổi wheelbase/động cơ; kiểm ảnh trên và sau ở trạng thái ráp, kiểm tháo/ráp.

## 6. Component thay đổi
- paperclip/ui/scripts/generate-mazda-cabin.mjs: tấm cowl/vách ngăn, metadata tháo lắp.
- paperclip/ui/scripts/mazda_chassis.py: căn đoạn đuôi donor, giữ UV/topology.
- paperclip/ui/public/models/mazda3-sketchup.glb: xuất lại.
- Tài liệu feature này và file GLB Downloads: bằng chứng/bàn giao.

## 7. Acceptance criteria
- [ ] AC-01: Không còn nhìn xuyên xuống gầm qua khe trước táp lô khi ráp; cowl/vách không nổi xuyên capo hoặc kính.
- [ ] AC-02: Không còn hai mảng donor nhô quá cản sau; trục bánh và máy giữ vị trí.
- [ ] AC-03: Phần mới có node riêng, bung/ráp được; giữ nội thất 232 chi tiết và 31 phần động cơ.

## 8. Verification plan
Kiểm ảnh cận phía trên trước và phía sau; đo bounds/đỉnh mesh; kiểm chỉ số, tọa độ, tài nguyên GLB; build UI để cập nhật artifact; kiểm diff.

## 9. Rủi ro và rollback
Rủi ro cowl xuyên kính/capo: lấy đường mép nguồn, để dưới mặt vỏ rồi kiểm ảnh. Rủi ro xả bị biến dạng: chỉ căn đoạn đuôi và giữ liên tục. Rollback các file tính năng về b210dd5f32094468a954b69bf469aee1ee01c0cd.

## 10. Đóng băng
Phạm vi, non-goals, AC, tài nguyên, verification và rollback đã rõ. FROZEN bởi Codex theo yêu cầu sửa của người dùng ngày 2026-12-06, trước sửa implementation.

## 11. Change Log
Chưa có.

## 12. Implementation log
Chưa có.

## 13. Verification evidence
Chưa có.

## 14. Kết quả
Chưa đóng.

### CR-001 — Giữ đầu xả nhìn thấy
- Người dùng phản hồi bản thu ngắn làm mất đầu xả; yêu cầu vẫn có ống xả, chỉ không quá dài.
- Thay đổi/chấp thuận: Giữ thân bầu/đường xả donor đã thu, bổ sung hai đoạn nối và đầu xả tròn rỗng, nhô nhẹ dưới cản; không bỏ ống xả. Chấp thuận bằng yêu cầu trực tiếp trong chat.
- AC-02 bổ sung: Cả hai đầu xả phải nhìn thấy ở góc sau thấp khi ráp, miệng có lòng rỗng; không còn hai mảng rộng nhô dài. Đo đầu xả và kiểm ảnh thực tế.
- Bằng chứng vòng đầu: khe cowl kín và hết mảng nhô nhưng đầu xả bị khuất, chưa đạt ý định người dùng; giữ lịch sử thất bại này.
- Ảnh hưởng: generator chi tiết bổ sung và GLB. Version 1.1 FROZEN trước sửa.

## Kiểm tra vòng cuối
- 488 chi tiết; cabin giữ 232, động cơ giữ 31 phần. Bổ sung cowl, firewall, hai góc bịt và hai đầu xả có đoạn nối, thành ngoài/trong, mép cuốn và lòng tối.
- Browser: góc trên trước không còn nhìn xuyên xuống gầm; góc sau thấp thấy rõ cả hai miệng xả ngắn dưới cản, không còn mảng phẳng dài. Tháo/ráp 0–100% hoạt động; không có console error trong lượt kiểm tra.
- Đo: đầu donor cũ Z=2.367 m, thân xả đã thu về khoảng 2.020 m, đầu tròn mới Z=2.205 m; giữ phần donor trước Z=1.5 m và trục bánh.
- git diff --check PASS. Chưa chạy build UI ở lượt riêng này vì người dùng tiếp tục yêu cầu tương tác mở cửa/bánh; build sẽ chạy trên bản tích hợp tiếp theo.
- AC-01/AC-02/AC-03 đạt sau CR-001. Bản đầu xả khuất đã được thay bằng đầu tròn nhìn thấy. Source vẫn là mô hình ghép minh họa.

### CR-002 — Thu đầu xả sát cản theo ảnh cận
- Người dùng nhận xét đầu xả sáng vẫn dài và xấu, cho phép làm lại hoặc bỏ phần này.
- Chấp thuận: yêu cầu trực tiếp trong chat. Giữ đường xả bên trong, làm lại hai miệng nhỏ với chiều dài khoảng 3 cm, đặt cao/sát cản hơn; bỏ thân chrome 12 cm đang lộ. Không thay thân xe.
- AC-02 thay thế phần hình thức: ảnh sau và nghiêng không còn ống chrome dài treo bên ngoài; chỉ còn mép miệng xả nhỏ dưới cản. Giữ bằng chứng bản trước chưa đạt ở ảnh người dùng.
- Version 1.2 FROZEN trước chỉnh.

### Checkpoint tích hợp ngày 2026-12-06
- Bản tích hợp với FEAT-172: 538 chi tiết; động cơ 31 phần, bốn nhóm cửa và 8 node lăn bánh giữ nguyên. Build UI PASS 13.46 s, GLB finite/index validation PASS, diff check PASS.
- FEAT-170 CR-002: sleeve chrome dài .03 m, mép ngoài Z=2.1335; chưa nghiệm thu ảnh cận cuối riêng.
- FEAT-171 CR-002: bổ sung thành đứng xuống Y=.205 dọc hai bậc và bốn endcap. Bản build trước cốp PASS 12.54 s. Lượt chụp ảnh cuối bị người dùng Escape, không coi ảnh khe sàn đã đạt. Lượt hiện tại native Chrome bị thao tác người dùng xen vào; chưa hoàn tất kiểm ảnh sau cùng.
- Giữ trạng thái chưa đóng, bảo lưu các phản hồi thất bại và yêu cầu nghiệm thu còn lại.

- Revision implementation kiểm tra và bàn giao: `1584cb450607916537712e6d021cdbf6989b4e9d`. Commit kế tiếp chỉ ghi bằng chứng này; chưa CLOSED.
