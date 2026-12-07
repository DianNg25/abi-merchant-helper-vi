# ABI Merchant Helper tiếng Việt

Gói Việt hóa 3.3.0 cho Field Merchant trong *Arena Breakout: Infinite*. Giao diện, thư viện âm thanh, danh mục vật phẩm và công cụ cập nhật dữ liệu nằm trong [Merchant-Helper-Tieng-Viet](Merchant-Helper-Tieng-Viet).

## Chạy trên Windows

Tải và giải nén toàn bộ kho. Mở `Merchant-Helper-Tieng-Viet/Mo-Merchant-Tieng-Viet.cmd` trên Windows 10 build 20348 trở lên hoặc Windows 11 có WebView2 Runtime. Nếu giao diện chưa hiện tiếng Việt, chọn **ENG** trong phần cài đặt ngôn ngữ. Tên vật phẩm và kiện hàng vẫn hiển thị bằng tiếng Anh.

## Kiểm tra giao diện trên Linux

Chạy từ thư mục gốc của kho bằng Python 3.

```sh
python3 -m http.server 8877 --bind 127.0.0.1 --directory Merchant-Helper-Tieng-Viet/Merchant-Viet/ui
```

Mở `http://127.0.0.1:8877/` trong trình duyệt để kiểm tra giao diện và dữ liệu. Tính năng thu âm và hình ảnh trực tiếp từ game cần ứng dụng Windows.

## Nguồn và giấy phép

Gói Việt hóa giữ [giấy phép GPL v3 đi kèm](Merchant-Helper-Tieng-Viet/LICENSE). Tệp `abi-merchant-helper.exe` trùng SHA-256 với tệp bên trong bộ cài [ABI Merchant Helper v3.3.0 của neverh8me](https://github.com/neverh8me/abi-merchant-helper/releases/tag/v3.3.0). Mã nguồn tương ứng có tại [thẻ v3.3.0](https://github.com/neverh8me/abi-merchant-helper/tree/v3.3.0). Các tệp giao diện Việt hóa nằm trong `Merchant-Helper-Tieng-Viet/Merchant-Viet/ui`.
