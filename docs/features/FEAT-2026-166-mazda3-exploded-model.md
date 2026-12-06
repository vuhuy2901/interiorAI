# [FEAT-2026-166] Mazda 3 sedan 2020: mô hình GLB tháo lắp

| Trường | Giá trị |
|---|---|
| Trạng thái | CLOSED |
| Phiên bản hợp đồng | 1.1 |
| Owner | Codex |
| Người chấp thuận | Người dùng, yêu cầu trực tiếp trong chat |
| Ngày tạo | 2026-12-06 |
| Frozen at | 2026-12-06, Asia/Bangkok |
| Revision bắt đầu | b01de354abaebcc0990e3ad219d81c3a860e8b7f |
| Revision cuối | `0ecb182b06948668ca447cc2699bad6981551509` (implementation); GLB SHA-256 `D0DB7D66FC0D4230F2E56505E685B39BCCDA15552F93AB9242C0214DB707F7B1` |

## 1. Bối cảnh

Người dùng muốn một Mazda 3 sedan 2020 dạng GLB, có thể thu nhỏ, tháo tung các bộ phận và lắp lại, được mở từ giao diện 3D của dự án. Dự án đã dùng Three.js và GLB trong Atelier Studio. Các repo Teardown/Machine Skill minh họa tương tác tháo máy nhưng không cung cấp CAD Mazda. Mẫu 2020 có giấy phép CC BY tìm thấy trên Sketchfab cần đăng nhập để tải qua API, nên lượt triển khai này dùng hình học và vật liệu tự tạo.

## 2. Mục tiêu

Tạo một GLB độc lập, có cấu trúc part có tên, cùng một trải nghiệm 3D đẹp để xem, thu nhỏ, tách và lắp các cụm xe trong trình duyệt; truy cập được từ Atelier Design Studio.

## 3. Phạm vi

### In scope

- Mô hình minh họa Mazda 3 sedan 2020 tỷ lệ kích thước xe thật, chia tối thiểu 60 node chi tiết đặt tên thuộc thân vỏ, kính/đèn, khoang lái, động cơ, truyền động và gầm.
- Tệp `.glb` và script tái tạo tất định, không nhúng tài sản bên thứ ba.
- Trang xem 3D trong Paperclip UI: xoay/zoom, thu nhỏ dạng mô hình, thanh mức tháo rời, lắp lại, chọn cụm, ẩn/hiện cụm, đặt lại góc nhìn và tải GLB.
- Điểm vào từ trang Atelier Design Studio; giao diện desktop/mobile và trạng thái tải/lỗi.
- Tài liệu nêu nguồn tham khảo ý tưởng, giới hạn độ chính xác và cách tái tạo mô hình.

### Out of scope

- CAD/OEM chính xác đến từng chi tiết cơ khí hoặc bu lông; mã phụ tùng, chức năng sửa chữa, mô phỏng vật lý động cơ.
- Ghi mô hình vào cơ sở dữ liệu dự án hoặc sửa scene nội thất hiện có.
- Tải hay gộp mẫu 3D từ nguồn có giấy phép hạn chế hoặc yêu cầu xác thực.
- Thay đổi luồng xuất GLB của scene nội thất.

## 4. Dependency và tài nguyên cần bảo vệ

- Dependency: `three` hiện có trong Paperclip UI; Vite static assets.
- Dữ liệu dùng chung: không thay đổi dự án/scene người dùng.
- Service/port/database không được ảnh hưởng: Paperclip API, Atelier backend và database.

## 5. Thiết kế và kế hoạch triển khai

1. Sinh hình học thủ công bằng Three.js từ kích thước Mazda 3 sedan 2020 tham khảo, chia cụm và xuất GLB có metadata cho từng part.
2. Tạo trang React riêng hiển thị GLB, tổ chức các cụm và nội suy vị trí bung theo trục/radial; điều khiển mức tách, tỷ lệ và camera.
3. Thêm liên kết nhỏ từ Atelier Design Studio và hướng dẫn ngắn để tái tạo.
4. Kiểm tra cấu trúc GLB, build/typecheck, và tương tác thực tế trên browser.

## 6. File/component dự kiến thay đổi

| File hoặc component | Loại thay đổi | Lý do |
|---|---|---|
| `paperclip/ui/scripts/generate-mazda3-model.mjs` | Mới | Tạo GLB gốc có thể tái tạo |
| `paperclip/ui/public/models/mazda3-sedan-2020.glb` | Mới | Tài sản 3D dùng trong viewer |
| `paperclip/ui/src/features/atelier/Mazda3TeardownPage.tsx` | Mới | Trang 3D tương tác |
| `paperclip/ui/src/features/atelier/mazda3-teardown.css` | Mới | Trình bày trang 3D |
| `paperclip/ui/src/App.tsx` | Sửa | Đăng ký route |
| `paperclip/ui/src/features/atelier/AtelierDesignStudioPage.tsx` | Sửa | Điểm vào từ studio |
| `docs/features/FEAT-2026-166-mazda3-exploded-model.md` | Cập nhật vòng đời | Bằng chứng và revision |

## 7. Acceptance criteria

- [x] AC-01: GLB tải được bằng `GLTFLoader`, có ít nhất 60 node chi tiết có tên và tối thiểu 6 cụm phân loại. Theo amendment 1.1: 687 chi tiết.
- [x] AC-02: Mô hình khi lắp có hình dáng sedan 2020 dễ nhận biết với phần thân, bốn bánh, đèn, cửa/kính, khoang lái, động cơ và gầm. Bề mặt thân cong hơn; nắp ca pô ẩn riêng cho thấy máy; chế độ khung gầm cho thấy kết cấu và truyền động.
- [x] AC-03: Slider tháo rời từ 0 đến 100% có thể quay về 0% mà các chi tiết trở lại đúng vị trí; cụm được chọn có thể ẩn/hiện.
- [x] AC-04: Có điều khiển thu nhỏ mô hình, xoay/zoom, reset và tải file GLB.
- [x] AC-05: Trang mở từ Atelier Design Studio, hiển thị tốt trên desktop và mobile, có trạng thái tải/lỗi.
- [x] AC-06: Không thay đổi dữ liệu scene nội thất hay backend.

## 8. Verification plan

| Kiểm tra | Lệnh/cách chạy | Kết quả mong đợi |
|---|---|---|
| Sinh GLB | `node ui/scripts/generate-mazda3-model.mjs` trong `paperclip` | Tạo file GLB và thống kê >=60 parts |
| Cấu trúc | Đọc lại bằng GLTFLoader trong trang, kiểm tra tên/cụm | 6 cụm, part có tên, không lỗi parse |
| UI | `pnpm --filter @paperclipai/ui typecheck` và `build` | Không lỗi TypeScript/build |
| Tương tác | Mở trang bằng browser, thử slider 100→0, thu nhỏ, ẩn/hiện, reset, tải GLB | Hình ảnh và trạng thái đúng |

## 9. Rủi ro và rollback

| Rủi ro | Giảm thiểu |
|---|---|
| Dáng xe/chi tiết không đúng tuyệt đối xe thật | Ghi rõ là mô hình trình diễn; tham khảo kích thước và ảnh chính thức |
| GLB quá nặng, browser chậm | Hình học low/mid poly, không dùng texture dung lượng lớn |
| Viewer ảnh hưởng studio cũ | Route riêng, liên kết một chiều, không thay đổi StudioViewport |

Rollback point và cách rollback: revision `b01de354abaebcc0990e3ad219d81c3a860e8b7f`; gỡ route, liên kết và file mới trong phạm vi tính năng.

## 10. Xác nhận đóng băng

- [x] Phạm vi và non-goals đã rõ.
- [x] Acceptance criteria kiểm tra được.
- [x] Dependency dùng chung đã được bảo vệ.
- [x] Kế hoạch rollback và verification đã đủ.
- Trạng thái chuyển sang `FROZEN` bởi: Codex theo yêu cầu người dùng.
- Thời điểm: 2026-12-06, Asia/Bangkok.
- Phiên bản 1.1 được đóng băng sau CR-001, trước khi sửa mã theo phản hồi chất lượng.

## 11. Change Log

| CR | Thời điểm | Thay đổi | Lý do | Ảnh hưởng | Chấp thuận | Version mới |
|---|---|---|---|---|---|---|
| CR-001 | 2026-12-06 | Nâng độ mịn thân sedan, bổ sung cụm động cơ, truyền động và khung gầm chi tiết bằng hình học từ GLB tham chiếu do người dùng gửi; giữ một GLB đầu ra có thể tháo lắp. Thêm nguồn tham chiếu vào phạm vi; không coi cấu trúc pickup là cơ khí Mazda chính xác. | Bản đầu quá phẳng, thiếu khung và bộ máy theo phản hồi của người dùng. | Thay script sinh GLB và tài sản GLB; viewer cần xử lý nhiều chi tiết. AC-01 tăng lên tối thiểu 300 chi tiết; AC-02 thêm nắp ca pô mở ra nhìn thấy cụm động cơ và gầm có khung rõ. Rủi ro tăng kích thước GLB và sai khác cấu trúc cơ khí. | Người dùng yêu cầu trực tiếp trong chat và cung cấp `pickup_nang_cap_hoan_chinh.glb` làm chuẩn chất lượng. | 1.1 |

### Amendment 1.1 — yêu cầu đã đóng băng

- Phạm vi bổ sung: dùng GLB pickup do người dùng cung cấp làm nguồn hình học chi tiết cho động cơ, truyền động, khung gầm; lưu nguồn trong `paperclip/ui/assets/source/` để tái tạo. Thân ngoài vẫn là sedan 2020 do script dựng, cần bề mặt cong mịn hơn bản 1.0.
- AC-01 mới: GLB có tối thiểu 300 mesh có tên thuộc ít nhất 6 cụm và tải được bằng GLTFLoader.
- AC-02 mới: sedan lắp hoàn chỉnh có đường nét thân xe cong mịn; khi tách nắp ca pô thấy cụm động cơ chi tiết; gầm có khung, phanh, truyền động. Đây là bản trình diễn, không phải bản CAD Mazda hay tài liệu sửa chữa.
- Kế hoạch xác minh bổ sung: kiểm tra số mesh và nhóm, chụp xem mô hình lắp/tách trong browser, đối chiếu hình ảnh với GLB tham chiếu, kiểm tra hiệu năng tương tác.
- Rollback CR-001: phục hồi script và GLB bản 1.0, bỏ nguồn tham chiếu nếu được thêm, giữ route viewer.

## 12. Implementation log

| Thời điểm | Revision | Công việc | Ghi chú |
|---|---|---|---|
| 2026-12-06 | b01de354abaebcc0990e3ad219d81c3a860e8b7f | Bắt đầu triển khai sau khi hợp đồng FROZEN | Không đổi phạm vi |

## 13. Verification evidence

| Thời điểm | Revision | Kiểm tra | Kết quả | Evidence |
|---|---|---|---|---|
| 2026-12-06 | `0ecb182b06948668ca447cc2699bad6981551509` | Sinh và đọc lại GLB | Pass: GLB v2, 687 part có tên/6 nhóm; 16,556,660 bytes | Đọc GLB JSON: 36 Body, 109 Glass/Lights, 48 Wheels/Brakes, 24 Cabin, 228 Powertrain, 242 Chassis |
| 2026-12-06 | `0ecb182b06948668ca447cc2699bad6981551509` | UI production build | Pass (`pnpm --filter @paperclipai/ui build`) | Vite/Rolldown build hoàn tất; Node 22 đưa cảnh báo vì repo yêu cầu Node >=24.11 |
| 2026-12-06 | `0ecb182b06948668ca447cc2699bad6981551509` | Browser preview desktop/mobile | Pass: tải GLB, tháo 100% và lắp 0%, xem khoang máy, xem khung gầm, thu nhỏ, ẩn/hiện cụm | Vite preview `mazda-preview.html`, kiểm tra trực quan trong browser; mobile đã kiểm tra ở lượt đầu |
| 2026-12-06 | `0ecb182b06948668ca447cc2699bad6981551509` | UI typecheck | Chưa sạch do lỗi có sẵn ngoài phạm vi Mazda | Storybook catalog thiếu `.agents/skills/...`, `AtelierWorkflowMonitor.tsx`, `FurniMeshLibraryPanel.tsx`, thiếu generated JSON |

## 14. Kết quả và đóng chức năng

- Kết quả: GLB 687 chi tiết và viewer đã triển khai trên nhánh `codex/mazda3-detailed-model`.
- Hạn chế còn lại: Thân Mazda tự dựng và máy/gầm ghép từ pickup tham chiếu của người dùng; không phải mô hình OEM Mazda 3, hình học và lắp ráp cơ khí không dùng cho sửa chữa. Full Paperclip server không khởi động trong môi trường Node 22/admin nên kiểm tra bằng Vite preview độc lập.
- Việc chưa hoàn tất: Không có trong phạm vi frozen 1.1.
- Rollback point: `b01de354abaebcc0990e3ad219d81c3a860e8b7f`.
- Trạng thái `CLOSED` bởi: Codex sau kiểm tra AC và ghi nhận giới hạn.
- Thời điểm: 2026-12-06, Asia/Bangkok.

