# [FEAT-2026-167] Nâng chất lượng mô hình Mazda3 Sedan 2020

| Trường | Giá trị |
|---|---|
| Trạng thái | FROZEN |
| Phiên bản hợp đồng | 1.0 |
| Owner | Codex |
| Người chấp thuận | Người dùng, yêu cầu trực tiếp trong chat |
| Ngày tạo | 2026-12-06 |
| Frozen at | 2026-12-06, UTC+07 |
| Revision bắt đầu | `5c2fb1f263318ec4a7b21dcc0b54c0adfd016b51` |
| Revision cuối | Chờ xác minh |

## 1. Bối cảnh

FEAT-2026-166 có GLB tháo lắp với ghế khối hộp, đường ghép thân bị hở và bánh xe giản lược. Người dùng yêu cầu tìm mẫu 3D đẹp hơn, ghép vào một GLB và giữ Mazda3 Sedan 2020 làm mẫu xe.

## 2. Mục tiêu

Nâng chất lượng hình học nhìn thấy của khoang lái và của xe khi lắp nguyên, giữ thực hành tháo lắp trong Atelier.

## 3. Phạm vi

### In scope

- Tìm nguồn Sketchfab và nguồn tải GLB khác. Nhúng ghế trước, vô lăng và mâm phù hợp từ nguồn cho phép chỉnh sửa và phân phối; ghi nguồn và lưu tệp để tái tạo.
- Ghế sau dạng băng liền, nội thất có bề mặt cong, đường viền khoang kính và thân xe phù hợp với ảnh Mazda3 Sedan 2020. Tách cửa, ca pô, cốp, bánh và các cụm cơ khí.
- Thêm góc quan sát khoang lái khi gỡ mui, kiểm tra trạng thái lắp và tháo trong viewer hiện có.

### Out of scope

- Mua mô hình hoặc thay Mazda bằng một sedan hãng khác. Xác thực tài khoản bên thứ ba. CAD chính hãng và đổi nguồn máy/gầm đã có.

## 4. Dependency và tài nguyên cần bảo vệ

- Three.js, GLTFExporter, GLTFLoader hiện có. Tệp nguồn cơ khí do người dùng cung cấp và ba GLB công khai CC0 từ Mint. Không thêm dependency chạy trong browser.
- Thành phần có thể thay đổi: generator và helper/script trong `paperclip/ui/scripts/`, tệp nguồn `paperclip/ui/assets/source/`, GLB `paperclip/ui/public/models/mazda3-sedan-2020.glb`, viewer Mazda và CSS của nó. Giữ dữ liệu nội thất dự án và dịch vụ Paperclip.

## 5. Thiết kế và kế hoạch triển khai

1. Kiểm tra tải mẫu Mazda đúng đời và giấy phép. Nếu nguồn đúng đời cần đăng nhập, tiếp tục ghép bộ phận CC0 và tham khảo ảnh Mazda khi chỉnh thân.
2. Chuẩn hóa kích thước, trục và tên bộ phận. Chia hông thành tấm có thể tháo, tạo mép cửa, kính, vòm bánh và chuyển tiếp ca pô. Ghép GLB qua exporter và giữ vật liệu nhúng.
3. Kiểm tra cấu trúc, build và xem trực quan lắp ráp, khoang nội thất và cơ khí.

## 6. Acceptance criteria

- [ ] AC-01: Một GLB độc lập, chứa mesh và vật liệu ghế trước, vô lăng, mâm từ nguồn có giấy phép và ghi xuất xứ.
- [ ] AC-02: Ghế trước có đệm và tựa lưng định hình, ghế sau có băng và tựa đầu bo cong. Mui, kính và hông ăn khớp hơn, cửa có mesh riêng.
- [ ] AC-03: Viewer tải được GLB. Xem khoang lái, máy và gầm, tháo toàn bộ và lắp lại đều hoạt động, giữ chức năng tải tệp.

## 7. Rủi ro, rollback và xác minh

| Rủi ro | Giảm thiểu |
|---|---|
| Nguồn Mazda đúng đời yêu cầu đăng nhập | Kiểm tra API chính thức; ghi kết quả truy cập và mức độ giống mẫu |
| Mô hình donor lệch tỷ lệ hoặc hướng | Đọc bounds, chỉnh trục, kiểm tra qua trình xem |
| Tăng dung lượng | Dùng chung mesh và texture cho ghế trước và bốn mâm |

Rollback bằng revision đầu hoặc khôi phục các file ghi ở mục 4. Xác minh bằng chạy generator, kiểm tra các node/ảnh nhúng, chạy production build, dùng browser kiểm tra trực quan, ghi SHA-256 GLB và revision triển khai.

## 8. Xác nhận đóng băng

Codex đóng băng phạm vi và tiêu chí trên ngày 2026-12-06 trước khi sửa mã.

## 9. Change Log

Chưa có.

## 10. Implementation log và verification evidence

Chờ triển khai.

## 11. Kết quả và đóng chức năng

Chờ xác minh.
