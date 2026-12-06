# Mô hình Mazda 3

Nhánh `codex/mazda3-detailed-model` có cả trình xem và `public/models/mazda3-sketchup.glb`. GLB đóng gói 538 chi tiết, vật liệu và ảnh màn hình. Trình xem đọc dữ liệu trong GLB để tháo, ráp, mở cửa và cốp, quay bánh và gắn nhãn linh kiện.

## Chạy từ Git

Cần Node.js 24.11 trở lên và pnpm 9.15.4, theo cấu hình workspace. Chạy các lệnh sau từ thư mục muốn clone dự án.

```sh
git clone --branch codex/mazda3-detailed-model --single-branch https://github.com/vuhuy2901/interiorAI.git
cd interiorAI/paperclip
pnpm install --frozen-lockfile
pnpm --filter @paperclipai/ui dev --host 127.0.0.1
```

Mở [trang Mazda](http://127.0.0.1:5173/mazda-preview.html) sau khi Vite báo sẵn sàng. Nếu Vite chọn cổng khác, dùng cổng được in trong terminal. Trang này chạy độc lập với API và database. Có thể mở GLB trực tiếp trong Blender. Các nút tương tác nằm trong trình xem.

## Xuất lại GLB từ nguồn

Cài dependency Node ở bước trên và dùng Python 3.13. Từ thư mục `paperclip`, chạy các lệnh sau. Nên chạy trong môi trường ảo Python.

```sh
python -m pip install -r ui/scripts/requirements-mazda.txt
python ui/scripts/rebuild-mazda.py
```

Lệnh đọc `ui/assets/source/Mazda+3.skp`, `traditional_car_chassis.glb`, ghế/vô lăng Mint CC0 và ảnh PNG trong `mazda-screen-art/`. Kết quả ghi vào `ui/public/models/mazda3-sketchup.glb`. Dùng `--output đường/dẫn/mazda3.glb` nếu muốn xuất bản để so sánh. Toàn bộ nguồn mô hình nằm trong checkout. Bộ đồ họa đồng hồ dùng PNG có sẵn nên không cần font Windows khi xuất lại.

Kiểm thử trên bản clone sạch xác nhận hình học, ảnh và dữ liệu tương tác khớp bản có sẵn. Một số giá trị màu có thể chênh chữ số cuối khi xuất trên phiên bản Node khác, nên SHA-256 của cả tệp có thể khác dù hình hiển thị giống nhau.

Thân xe lấy từ tệp SketchUp đã cung cấp, trong tệp có nhóm tên «2014 Mazda 3». Cụm cơ khí lấy từ mẫu gầm đi kèm và được căn vào thân xe phục vụ minh họa.
