# [FEAT-2026-175] Bàn giao dự án Mazda có thể dựng lại từ Git

| Trường | Giá trị |
|---|---|
| Trạng thái | CLOSED |
| Phiên bản hợp đồng | 1.0 |
| Owner | Codex |
| Chấp thuận | Người dùng yêu cầu đủ GLB và dữ liệu để người khác pull về dựng lại toàn bộ |
| Ngày tạo / Frozen at | 2026-12-06 |
| Revision bắt đầu | b26b336f |
| Revision cuối | `aefb690ac4c53d9cde5222f866fa472b155031e4` |

## 1. Bối cảnh và mục tiêu
GLB hoàn chỉnh đã được commit trên nhánh Mazda. Quy trình xuất lại dùng SKP trong Downloads và ảnh màn hình trong thư mục tạm máy tác giả. Người nhận cần chạy viewer với GLB kèm sẵn và có thể xuất lại GLB từ nguồn lưu trong Git.

## 2. Phạm vi
- Lưu SKP người dùng cấp và ảnh màn hình đã dựng. Dùng lại GLB tham chiếu, pipeline và workspace lock có sẵn. Khóa phiên bản dependency Python và cung cấp một lệnh xuất lại từ checkout.
- Tài liệu hướng dẫn clone, chạy preview và dựng lại. Kiểm chứng trên checkout sạch không phụ thuộc Downloads hay asset tạm có sẵn. Đẩy lên nhánh riêng `codex/mazda3-detailed-model`.
- Không thay hình học, viewer, dịch vụ backend, nhánh chính hay quyền truy cập repository.

## 3. Dependency và components
Node, pnpm lock, Python và npm/Python registry cho dependency build. File Mazda SKP, ảnh PNG do dự án tạo, `generate-mazda-cabin.mjs`, script rebuild, requirements Python, hướng dẫn Markdown. GLB hợp nhất và donor hiện tại làm mốc kiểm tra.

## 4. Acceptance và verification
- [x] Git clone có GLB 538 chi tiết gồm toàn bộ cabin, máy, gầm, cửa và cốp, có ảnh nhúng và metadata. Không cần download mẫu ngoài để mở viewer.
- [x] Lệnh rebuild đọc toàn bộ nguồn từ checkout, cài dependency theo phiên bản ghi lại, sinh GLB có cùng nội dung với bản phát hành. Báo rõ nếu khác byte giữa môi trường.
- [x] Thử dựng từ checkout sạch, xác minh phục vụ preview và hash tài sản; diff check, GitHub branch có cùng SHA với local.

## 5. Rủi ro và rollback
Các bản phần mềm và font có thể khác trên máy người nhận. Dùng PNG đã nhúng trong bản giao và pin dependency. Giữ GLB chuẩn trong Git để người dùng chạy trực tiếp. Rollback bằng revert commit chỉ thuộc FEAT-175 trên nhánh Mazda.

## 6. Frozen và nhật ký
Phạm vi, non-goals, thành phần, acceptance, rủi ro, rollback và verification đã được chốt trước sửa. Không có CR.

## 7. Triển khai và bằng chứng

- Revision triển khai `aefb690ac4c53d9cde5222f866fa472b155031e4` thêm SKP người dùng cấp, 12 PNG trích theo đúng byte trong GLB phát hành, lock Python, lệnh rebuild và hướng dẫn `paperclip/ui/MAZDA.md`. `git diff --cached --check` đạt.
- Clone sạch đúng revision này. Node 24.11.0, pnpm 9.15.4 và Python 3.13.7. `pnpm install --frozen-lockfile` thoát 0. Có cảnh báo native addon tùy chọn và liên kết CLI ngoài trình xem. `pip install -r ui/scripts/requirements-mazda.txt` thoát 0 trong môi trường ảo mới.
- Preview Vite chạy tại cổng kiểm thử 5186. HTML, entry, module viewer và GLB đều trả HTTP 200. SHA-256 GLB phục vụ `102d8e6459d6c3e8427149f6c28970934f5258c984812654eff4fbf53d6382d5` khớp Git. Tệp có 538 chi tiết, 89 ảnh nhúng và không có URI texture/buffer ngoài. Kiểm tra này là kiểm tra phục vụ tài sản từ clone, không chạy bộ kiểm thử browser hoặc backend.
- `python ui/scripts/rebuild-mazda.py --output .mazda-rebuilt-check.glb` xuất thành công. Lần so SHA tuyệt đối cho hash `c182ad79d73c328ea108729b5e5c0c92a67ea8ce2e5e2403111ea405cd0ba3ab`. Phân tích cho thấy toàn bộ payload nhị phân trùng byte và JSON chỉ khác 5 số màu ở mức chữ số cuối. Sau quy về float32, toàn bộ JSON khớp, gồm vật liệu, 538 chi tiết, cấu trúc và metadata tương tác.
- Remote `refs/heads/codex/mazda3-detailed-model` đã trả đúng SHA triển khai. Đóng ngày 2026-12-06. Commit ghi bằng chứng không sửa pipeline hay GLB.
