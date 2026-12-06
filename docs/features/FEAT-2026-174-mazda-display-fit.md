# [FEAT-2026-174] Căn màn hình trong kính chắn gió

| Trường | Giá trị |
|---|---|
| Trạng thái | VERIFYING |
| Phiên bản hợp đồng | 1.0 |
| Owner | Codex |
| Người chấp thuận | Người dùng báo màn hình quá cao, xuyên kính qua ảnh |
| Ngày tạo / Frozen at | 2026-12-06 |
| Revision bắt đầu | a823084a |
| Revision cuối | d5e8574357151fa11815293d6648a838a4eaea13 |

## 1. Bối cảnh
Màn hình trung tâm bổ sung ở Y=1.016, Z=-.89 lộ ra ngoài kính chắn gió khi nhìn ngang. Cần căn theo kính nguồn thực tế.
## 2. Mục tiêu
Màn hình và vỏ nằm dưới kính, chân màn hình gắn trên táp-lô, mặt hiển thị còn nhìn được từ cabin.
## 3. Phạm vi / non-goals
Đo hình học kính và táp-lô; hạ/lùi/điều chỉnh kích thước cụm màn hình nếu cần, căn chân và cả vỏ/mặt đồng bộ. Kiểm cụm đồng hồ cạnh đó để không bỏ sót va chạm cùng vùng. Xuất GLB và cập nhật Downloads. Không đổi kiểu xe, gầm, cửa/cốp/bánh, tag hay backend/dependency.
## 4. Dependency và bảo vệ
Generator cabin và converter hiện có, source SKP/donor giữ nguyên. Bảo toàn các node khác, texture màn hình và metadata tag/motion.
## 5. Thiết kế
Dùng mặt kính thực đo để chọn khoảng hở phía trong; màn hình thấp hơn và lùi về cabin khi cần. Giữ liên kết với táp-lô, không chỉ giấu bằng visibility.
## 6. Components
generate-mazda-cabin.mjs, GLB mặc định, bản Downloads và contract này. Script kiểm hình học tạm không thay ứng dụng.
## 7. Acceptance
- [ ] AC-01: Mặt/vỏ màn hình nằm phía trong kính với khoảng hở, không xuyên khi ráp; chân chạm táp-lô.
- [ ] AC-02: Giữ texture, tên node/tháo rời; các cụm khác không biến đổi ngoài vùng màn hình cần sửa.
## 8. Verification
Đo mặt kính và bounds trước/sau, kiểm khoảng hở các đỉnh màn hình và cụm đồng hồ; kiểm GLB finite/index, diff check; ảnh bên ngoài nếu native UI khả dụng. Ghi rõ giới hạn kiểm ảnh, không coi đo hình học là nghiệm thu thẩm mỹ.
## 9. Rủi ro / rollback
Kính cong/nhóm hai mặt: dùng tam giác thực tế, không chỉ bounding box. Màn hình chìm trong táp-lô: kiểm sàn chân và phần hiển thị. Rollback riêng revision feature, không chạm FEAT-173.
## 10. Frozen
Phạm vi, AC, components, risks, rollback và verification đủ. FROZEN trước implementation theo yêu cầu trực tiếp.
## 11. Change Log
Chưa có.
## 12. Implementation log
Chưa có.
## 13. Verification evidence
Chưa có.
## 14. Kết quả
Chưa đóng.

### Implementation và evidence 2026-12-06
- Màn hình trung tâm hạ 6.9 cm, lùi về cabin 7 cm. Cụm đồng hồ/chụp hạ 3 cm, lùi 6 cm. Giữ kích thước, texture và tên node.
- Trước sửa: vỏ trung tâm xuyên mặt kính 7.56 cm; pod đồng hồ 2.28 cm, chụp 1.36 cm.
- PASS đo tam giác kính theo XZ ở mọi đỉnh và tâm tam giác màn hình/chụp sau sửa: khoảng hở nhỏ nhất trung tâm 3.189 cm, đồng hồ 8.773 cm, pod 3.994 cm, chụp 4.999 cm. Đáy vỏ Y=.8705, mặt táp-lô tại chân trước Y=.8789, có phần chân ăn vào táp-lô.
- PASS 538 parts finite/index bounds; đúng 6 node thay hình học/transform, 532 node khác và toàn bộ image payload giữ nguyên. SHA256 GLB `102d8e6459d6c3e8427149f6c28970934f5258c984812654eff4fbf53d6382d5`. Downloads cập nhật.
- Chrome đã tải bản mới, ảnh góc trước thấy màn hình trong cabin; cửa sổ hẹp và người dùng đang thao tác nên chưa tái tạo đủ góc ảnh ngang ban đầu. Giữ VERIFYING cho nghiệm thu ảnh cận; không coi phép đo là xác nhận thẩm mỹ mọi góc.
- Không thay UI nên không chạy lại build UI cho riêng sửa model. Generator/converter chạy thành công; diff check sẽ ghi tại commit.

- Exact tested implementation revision: `d5e8574357151fa11815293d6648a838a4eaea13`; diff check PASS.
