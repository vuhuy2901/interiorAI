# [FEAT-2026-175] Bàn giao dự án Mazda có thể dựng lại từ Git

| Trường | Giá trị |
|---|---|
| Trạng thái | FROZEN |
| Phiên bản hợp đồng | 1.0 |
| Owner | Codex |
| Chấp thuận | Người dùng yêu cầu đủ GLB và dữ liệu để người khác pull về dựng lại toàn bộ |
| Ngày tạo / Frozen at | 2026-12-06 |
| Revision bắt đầu | b26b336f |
| Revision cuối | Chưa có |

## 1. Bối cảnh và mục tiêu
GLB hoàn chỉnh đã được commit trên nhánh Mazda. Quy trình xuất lại dùng SKP trong Downloads và ảnh màn hình trong thư mục tạm máy tác giả. Người nhận cần chạy viewer với GLB kèm sẵn và có thể xuất lại GLB từ nguồn lưu trong Git.

## 2. Phạm vi
- Lưu SKP người dùng cấp và ảnh màn hình đã dựng. Dùng lại GLB tham chiếu, pipeline và workspace lock có sẵn. Khóa phiên bản dependency Python và cung cấp một lệnh xuất lại từ checkout.
- Tài liệu hướng dẫn clone, chạy preview và dựng lại. Kiểm chứng trên checkout sạch không phụ thuộc Downloads hay asset tạm có sẵn. Đẩy lên nhánh riêng `codex/mazda3-detailed-model`.
- Không thay hình học, viewer, dịch vụ backend, nhánh chính hay quyền truy cập repository.

## 3. Dependency và components
Node, pnpm lock, Python và npm/Python registry cho dependency build. File Mazda SKP, ảnh PNG do dự án tạo, `generate-mazda-cabin.mjs`, script rebuild, requirements Python, hướng dẫn Markdown. GLB hợp nhất và donor hiện tại làm mốc kiểm tra.

## 4. Acceptance và verification
- [ ] Git clone có GLB 538 chi tiết gồm toàn bộ cabin, máy, gầm, cửa và cốp, có ảnh nhúng và metadata. Không cần download mẫu ngoài để mở viewer.
- [ ] Lệnh rebuild đọc toàn bộ nguồn từ checkout, cài dependency theo phiên bản ghi lại, sinh GLB có cùng nội dung với bản phát hành. Báo rõ nếu khác byte giữa môi trường.
- [ ] Thử dựng từ checkout sạch, xác minh phục vụ preview và hash tài sản; diff check, GitHub branch có cùng SHA với local.

## 5. Rủi ro và rollback
Các bản phần mềm và font có thể khác trên máy người nhận. Dùng PNG đã nhúng trong bản giao và pin dependency. Giữ GLB chuẩn trong Git để người dùng chạy trực tiếp. Rollback bằng revert commit chỉ thuộc FEAT-175 trên nhánh Mazda.

## 6. Frozen và nhật ký
Phạm vi, non-goals, thành phần, acceptance, rủi ro, rollback và verification đã được chốt trước sửa. Chưa có CR hoặc bằng chứng.
