# [FEAT-2026-173] Tag nhận diện linh kiện Mazda

| Trường | Giá trị |
|---|---|
| Trạng thái | VERIFYING |
| Phiên bản hợp đồng | 1.3 |
| Owner | Codex |
| Người chấp thuận | Người dùng yêu cầu nhấn linh kiện có tag, tên và bộ phận, giao diện đẹp |
| Ngày tạo / Frozen at | 2026-12-06 |
| Revision bắt đầu | e08a9dba (HEAD trước triển khai) |
| Revision cuối | b4c065d37846b43f3680d94e88beb7bea5fc2c14 (CR-003) |

## 1. Bối cảnh
Viewer đã raycast chọn linh kiện nhưng chỉ có hộp vàng và tên node thô trong panel phía dưới; chưa có tag trên xe hoặc thông tin phân cấp dễ hiểu.
## 2. Mục tiêu
Nhấn một linh kiện thấy tên tiếng Việt, cụm chức năng và điểm neo bám đúng linh kiện khi xoay, tháo hoặc mở cửa/cốp.
## 3. Phạm vi
- Tag nổi trên viewport, điểm neo/đường dẫn, nhấn mạnh chi tiết đang chọn; bảng thông tin tên/cụm/mô tả ngắn và mã nguồn để tra cứu.
- Danh sách tìm/chọn linh kiện bằng bàn phím; nút đưa camera tới linh kiện; bỏ chọn bằng nút, Escape hoặc nhấn nền.
- Tên tiếng Việt từ mapping/rule có kiểm chứng với node hiện có. Donor chỉ có mã số dùng tên cụm + số chi tiết; không tự đặt tên piston/trục nếu nguồn không xác nhận.
- Không sửa GLB/hình học/cửa/cốp/bánh, backend, dependency, route hoặc dữ liệu khác.
## 4. Dependency và bảo vệ
React/Three/Lucide hiện có; giữ pipeline/model mặc định, chuyển động và tính năng tháo/ráp. Không network/DB/service mới.
## 5. Thiết kế
Giữ nền tối và nhấn đỏ Mazda. Tag gọn, viền sáng và đường neo theo điểm chọn; tự giới hạn trong viewport. Projection cập nhật trực tiếp DOM trong animation loop, không setState mỗi frame. Khôi phục vật liệu khi bỏ/chuyển chọn; chỉ clone material của phần đang chọn. Trên mobile tag gọn, nút tiếp cận bàn phím, reduced-motion.
## 6. Components
Mazda3TeardownPage.tsx, mazda3-teardown.css, module catalog tiếng Việt và kiểm thử tập trung; contract này.
## 7. Acceptance
- [ ] AC-01: Nhấn phần nhìn thấy hiện tên/cụm tiếng Việt và highlight; tag theo phần khi orbit/tháo/mở cửa/cốp/thu nhỏ; không bắt nhầm thao tác kéo.
- [ ] AC-02: Chuyển chọn/bỏ chọn/Escape/ẩn cụm cập nhật đúng, không giữ highlight cũ; tag ẩn khi điểm neo ngoài màn hình hoặc sau camera.
- [ ] AC-03: Có mô tả đúng mức thông tin nguồn, mã nguồn, tìm/chọn bằng bàn phím và focus camera; không đoán tên cơ khí riêng chưa biết.
- [ ] AC-04: Không thay GLB hoặc phá chức năng xe; build và checks tập trung đạt; UI responsive và reduced-motion.
## 8. Verification
Kiểm catalog trên toàn bộ node GLB, cases donor/side/fallback; kiểm projection/clamp; build UI, token gates, diff check, UI click/orbit/clear/hidden và góc nhỏ nếu công cụ khả dụng. Ghi rõ nếu native UI bị chặn bởi thao tác người dùng.
## 9. Rủi ro và rollback
Tên nguồn mơ hồ: fallback trung thực. Nhãn che xe: chiều rộng giới hạn, một tag, đóng được. Render cost: dùng refs và scratch vectors. Rollback riêng commit feature; giữ FEAT-170/171/172.
## 10. Frozen
Scope/non-goals/components/AC/risks/rollback/verification đủ trước implementation. FROZEN theo yêu cầu trực tiếp ngày 2026-12-06.
## 11. Change Log
Chưa có.
## 12. Implementation log
Chưa có.
## 13. Verification evidence
Chưa có.
## 14. Kết quả
Chưa đóng.

### CR-001 — Tag xuất hiện từ linh kiện
- Lý do/chấp thuận: người dùng yêu cầu thêm animation slide ra từ phụ kiện khi đang triển khai.
- Scope bổ sung: khi chọn, tag bắt đầu tại điểm neo linh kiện, đường nối vươn ra, bảng tên trượt/scale nhẹ và hiện dần tới vị trí cuối. Khi đổi linh kiện, chạy lại từ neo mới; vẫn bám chuyển động trong lúc mở. Tôn trọng prefers-reduced-motion bằng xuất hiện ngay.
- AC-05: Hiệu ứng khoảng 420 ms, mượt theo thời gian thực, không tạo React render mỗi frame, không giữ điểm neo cũ; reduced-motion không trượt/phóng.
- Ảnh hưởng: controller selection, style nếu cần, kiểm thử vòng đời animation. Version 1.1 FROZEN trước triển khai CR-001, 2026-12-06. Không đổi các AC cũ.

### Implementation / verification 2026-12-06
- Owner remains atelier viewer. Extracted `mazda-part-catalog.ts` (Vietnamese catalogue/search/tag placement) and `mazda-part-selection.ts` (temporary material ownership, moving local anchor, screen projection and reveal). No GLB/backend/dependency edits.
- Raycast click selects the visible part; drag movement threshold persists even when the pointer returns to its starting point. Tag and sidebar show name, assembly and location; source identifier is disclosure-only. Search normalizes once per loaded item; derived lists memoized; frame updates go to refs/DOM only.
- Selection clones only current part materials and restores/disposes them on switch, clear and unmount. Escape, background click and clear buttons dismiss. Hiding selected category clears it. Projection hides outside viewport / behind camera / invisible ancestor.
- CR-001: 420 ms cubic ease from local hit point, connector lead-in and opacity fade; new selection resets start time; reduced-motion displays final placement immediately.
- PASS `pnpm --filter @paperclipai/ui exec vitest run src/features/atelier/mazda-part-tags.test.ts`: 7 tests. Includes all 538 shipped parts identified, accent-insensitive search, honest donor labels, desktop/mobile clamp, parent translation/rotation/scale, shared-material restore/dispose, hidden/offscreen/behind-camera states, reveal timing/restart and reduced-motion.
- PASS targeted TypeScript: `pnpm --filter @paperclipai/ui exec tsc --ignoreConfig --noEmit --skipLibCheck --jsx react-jsx --module ESNext --moduleResolution Bundler --target ES2022 --types 'vite/client,node' src/features/atelier/Mazda3TeardownPage.tsx src/features/atelier/mazda-part-tags.test.ts`. Earlier invocations failed due TS7 requiring --ignoreConfig, then missing node types, then PowerShell unquoted comma argument; final corrected invocation passes, no source type errors.
- PASS production UI build 15.17 s, `%TEMP%/mazda3-skp-import/build173-animation.log`; large chunk warning only. `git diff --check` PASS.
- Token gate FAIL remains pre-existing: 93 color +47 bracket +11 font-size violations, none in atelier files. `%TEMP%/mazda3-skp-import/tokens173.log`. No unrelated UI cleanup included.
- Native Chrome: clicked hood, saw `Nắp ca-pô` / `Thân vỏ`, anchored connector and subtle material emphasis. Subsequent observed exploded view showed `Cánh cửa trước` / `Cửa trước phải` attached to selected door. Camera focus action interrupted by native user-input protection. The final animation is verified by timed controller tests, not a captured live animation; no claim of full manual mobile/keyboard/focus acceptance.
- Implementation delivered; remain VERIFYING for complete manual interaction acceptance. No outstanding known implementation failure in focused checks. Existing FEAT-170/171/172 visual acceptance remains separate.

- Exact implementation revision tested above: `7ab039b2643c33dd5290422faca308a0905fc270`. Following commit only records this evidence; no behavior changes.

### CR-002 — Trượt ngang rõ ràng, bắt đầu sau khi tag đã mount
- Phản hồi người dùng: chưa thấy animation, tag vẫn xuất hiện trực diện; yêu cầu trượt ra hiện đại hơn. Bản 420 ms scale/fade trước chưa đạt kỳ vọng, giữ bằng chứng này.
- Chấp thuận: yêu cầu trực tiếp ngày 2026-12-06. Version 1.2 FROZEN trước chỉnh.
- Thay AC-05 về hình thức: bỏ zoom; đường nối vươn ra trước, bảng tên mở ngang bằng clip/translate trong khoảng 760 ms. Chỉ bắt đầu tính thời gian khi DOM tag của đúng linh kiện đã sẵn sàng và điểm neo trong viewport. Tự chạy lại khi đổi/chọn lại linh kiện; reduced-motion hiện ngay.
- Lý do kỹ thuật: mốc thời gian cũ bắt đầu trước React commit và material work, có thể mất phần lớn hiệu ứng khi frame chậm; khoảng cách trượt 28 px quá ngắn. Tăng khoảng cách mục tiêu và kiểm thử delayed mount, thay nội dung, hai hướng trái/phải.
- Scope chỉ controller/catalog/tag attribute và test, không sửa phần xe vừa căn.

### CR-002 implementation / verification
- Bỏ scale, tăng khoảng cách neo mục tiêu từ 28 lên 72 px. Đường nối vươn trong 260 ms; bảng đợi 140 ms rồi trượt và mở clip ngang trong 620 ms, hai hướng theo vị trí trong viewport. Panel chỉ nhận pointer sau khi hiệu ứng xong.
- Mốc bắt đầu chuyển sang frame đầu có DOM `data-part` khớp linh kiện và điểm neo trong viewport. Không tiêu hao animation budget trong lúc React chưa mount hoặc vẫn có nội dung linh kiện trước.
- PASS 9 Vitest tests trên model 538 parts, bổ sung delayed mount/old-card guard, chọn lại, connector lead-in, 50%/100% clip, vị trí trượt chính xác và reduced-motion. Targeted TypeScript PASS.
- PASS UI build 13.73 s (`%TEMP%/mazda3-skp-import/build173-slide.log`), diff check PASS. Token gates vẫn 151 lỗi trước đó ngoài atelier (93/47/11); không phát sinh lỗi trong các file sửa.
- Bằng chứng timed controller, chưa có quay/chụp live animation đủ các frame. Giữ VERIFYING cho nghiệm thu hình thức; không xóa phản hồi CR-002 về bản trước.

- Exact CR-002 implementation revision: `89aeec7b15faf8c6c0e8dce14f98634d84cd24a2`. Following documentation-only commit records this hash.

### CR-003 • Cho phép xem hiệu ứng trên máy đang giảm chuyển động

- Người dùng thử CR-002 và vẫn thấy tag bật ngay. Phiên bản này được chấp thuận bằng yêu cầu trực tiếp ngày 2026-12-06 và FROZEN trước chỉnh.
- AC-05 mới: trang Mazda chạy hiệu ứng tag khi chọn linh kiện theo yêu cầu, kể cả khi Windows giảm chuyển động. Nút «Hiệu ứng tag» trong viewer cho phép tắt riêng hiệu ứng này. Khi tắt, lần chọn hiện tại hoàn tất ngay và những lần chọn tiếp theo xuất hiện ngay. Các thiết lập hệ điều hành giữ nguyên.
- Giữ điểm neo bám 3D. Đường nối dẫn trước, thẻ mở ngang và trượt đến vị trí đích trong khoảng 1 giây khi đủ tốc độ. Giới hạn bước thời gian để khung hình chậm không nuốt hết phần trượt. Chọn lại hoặc chọn linh kiện mới chạy lại từ đầu.
- Phạm vi gồm viewer, controller, CSS của nút nếu cần và kiểm thử tập trung. Xác minh tùy chọn trên chính trang preview và ghi bằng chứng cho các trạng thái trung gian. Rollback riêng CR-003 về `49a9d5b2`.

### CR-003 implementation và kiểm tra

- Revision `b4c065d37846b43f3680d94e88beb7bea5fc2c14`. Viewer bật hiệu ứng tag mặc định theo yêu cầu. Ô «Hiệu ứng trượt của tag» điều khiển độc lập. Tổng thời lượng chuẩn 1000 ms. Giới hạn bước 85 ms để khung hình chậm vẫn có trạng thái trung gian.
- PASS 10 Vitest tests gồm đường nối mở trước, panel trượt trái/phải, mount trễ, chọn lại, gián đoạn render 3,76 s và bật/tắt. TypeScript tập trung, build UI 12,30 s và diff check đều PASS. Token gates báo 151 lỗi có sẵn ngoài atelier.
- Quan sát được trang local trước sửa. Lượt xác nhận hình ảnh hậu sửa bị dừng bằng Escape khi Chrome đang ở tab khác. Giữ VERIFYING và không xác nhận đã thấy hiệu ứng trực tiếp sau sửa.
