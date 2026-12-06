# [FEAT-2026-168] Mazda3 dùng hình học từ tệp SketchUp của người dùng

| Trường | Giá trị |
|---|---|
| Trạng thái | CLOSED |
| Phiên bản hợp đồng | 1.1 |
| Owner | Codex |
| Người chấp thuận | Người dùng qua yêu cầu dùng đúng tệp đính kèm |
| Ngày tạo / Frozen at | 2026-12-06, UTC+07 |
| Revision bắt đầu | `654d8b755a299745d0fe8ea95d35796d6d593e48` |
| Revision cuối | `e7789c84d3dc10706a280f15460a0e9713355177` |

## 1. Bối cảnh và mục tiêu

Người dùng cung cấp `Mazda+3.skp` và yêu cầu mô hình giống nguyên bản. Dùng hình học, vật liệu và tỷ lệ tương đối trong tệp đính kèm làm xe mặc định, giữ chức năng quan sát, thu nhỏ và tháo lắp trên các cụm hiện hữu.

## 2. Phạm vi và phần ngoài phạm vi

- Chuyển đổi cục bộ SKP sang GLB, xác định kích thước và hướng nhìn, giữ hình dáng, màu, chi tiết và các cụm sẵn có. Metadata tháo lắp được thêm vào bản dành cho Atelier.
- Không dựng thân thay thế, không ghép hình học khác vào bản gốc, không ghi đè tệp SKP của người dùng. Giữ bản tháo lắp minh họa trước đây cho trường hợp tệp nguồn thiếu cụm cơ khí hoặc không có khoang chi tiết. Không đổi backend.

## 3. Phụ thuộc và thành phần thay đổi

- Dùng OpenSKP trong quá trình chuyển đổi cục bộ và Three.js hiện có trong viewer. Có thể thử SketchUp đã cài nếu tương thích.
- Thay đổi giới hạn ở script chuyển đổi trong `paperclip/ui/scripts/`, tài sản GLB trong `paperclip/ui/public/models/`, viewer Mazda, CSS và tài liệu này. Tệp SKP nguồn đọc từ đường dẫn do người dùng cung cấp.

## 4. Tiêu chí và cách kiểm tra

- [x] AC-01: GLB của mẫu đính kèm tải được trong viewer và là xe mặc định. Kiểm tra số mesh, vật liệu, kích thước và hình dáng thực tế trên trình duyệt.
- [x] AC-02: Có thể tách và lắp các cụm thực sự có trong SKP. Khi ở 0%, mô hình trở về đúng các vị trí lắp sau chuyển đổi.
- [x] AC-03 theo CR-001: Một GLB chứa cả hình học SKP và cụm cơ khí minh họa, trình xem có góc khoang máy và khung gầm.

## 5. Rủi ro và rollback

- SDK SketchUp cũ có thể không mở được định dạng mới. Thử parser cục bộ trên tệp đính kèm. So sánh với ảnh thu nhỏ do chính tệp chứa.
- Nguồn thiếu số cụm mong muốn hoặc có nhóm gộp theo vật liệu. Tách theo nhóm có thật, ghi rõ giới hạn, giữ chế độ minh họa đã có khi cần.
- Rollback bằng revision bắt đầu, khôi phục viewer mặc định và bỏ GLB/script mới. Tệp SKP gốc luôn ở nguyên vị trí.

## 6. Xác nhận đóng băng và nhật ký

Codex đóng băng phạm vi và tiêu chí ngày 2026-12-06 trước khi thay đổi implementation.

### CR-001 — Ghép lại động cơ và chi tiết gầm

- Lý do: Người dùng xác nhận qua chat rằng các linh kiện gầm và bộ máy phải có trong cùng bản dùng hình dáng SketchUp.
- Chấp thuận: yêu cầu trực tiếp “mất các linh kiện gầm xe bộ máy rồi”.
- Tác động: bản 1.1 bổ sung các cụm động cơ, truyền động và gầm từ tệp pickup tham chiếu đã gửi trước đó. Giữ nguyên thân, nội thất, vật liệu và các cụm gốc SketchUp. Mô hình cơ khí bổ sung mang tính minh họa. Gộp trong một tệp GLB và bỏ bộ chọn phiên bản trên viewer.
- AC-03 (thay thế): một URL tải GLB chứa vỏ SketchUp và cơ khí minh họa. Trong viewer có góc khoang máy và khung gầm, hiển thị riêng nguồn hai phần.
- Xác minh: so sánh trạng thái lắp nguyên với ảnh SketchUp, thử khoang máy, gầm, tháo và lắp. Kiểm tra metadata và số linh kiện ghép. Rủi ro cơ khí chạm thân do khác loại xe được giảm bằng căn chỉnh và kiểm tra trực quan.
- Rollback CR-001: tạo lại GLB chỉ với tham số SKP và đầu ra. Phiên bản 1.1 được đóng băng ngày 2026-12-06 trước khi triển khai phần ghép.

## 7. Verification evidence và kết quả

| Kiểm tra | Kết quả |
|---|---|
| Chuyển SKP phiên bản 26.1.194 bằng OpenSKP 1.8.0 | Gọi export lần đầu trước parse báo lỗi; bổ sung parse, chuyển thành công. 64 cụm nguồn, kích thước 4,554 × 2,016 × 1,419 m (dài × rộng × cao). Các nhóm nền bị loại khỏi GLB. |
| Kiểm tra binary GLB | 534 cụm: 64 từ SketchUp và 470 chi tiết từ pickup. Có 228 phần máy/truyền động, 247 phần gầm (242 tham chiếu + 5 nguồn), 8 bánh/mâm. SHA-256 `8a58197369233393427a76903a1d59dbc4fdd7a2bf43fc20ea1aab9f790221b6`. |
| Browser | Dáng lắp kín đối chiếu thumbnail trong SKP, thấy máy dưới ca pô. Gầm lần đầu bị tấm sàn nguồn che; ẩn tấm che trong góc gầm và xác nhận nhìn thấy khung, trục và truyền động. Tháo 100%, lắp 0%, kiểm tra đúng tên tệp tải `mazda3-sketchup.glb`. |
| Build | `pnpm --filter @paperclipai/ui build` thành công. GLB trong thư mục dist có cùng SHA-256. |

Đóng ngày 2026-12-06. Nguồn đặt tên nhóm xe “2014 Mazda 3”. Thân, bánh và khoang lái chuyển từ SKP, phần máy và nhiều chi tiết gầm căn từ pickup. Khoang lái trong nguồn là một nhóm, không phân thành ghế riêng. Rollback về revision bắt đầu.
