# ABI Merchant Helper tiếng Việt

Gói Việt hóa 3.3.0-vi.5 cho Field Merchant trong *Arena Breakout: Infinite*. Giao diện, thư viện âm thanh và danh mục vật phẩm nằm trong [Merchant-Viet](Merchant-Viet). Công cụ cập nhật dữ liệu nằm trong [scripts](scripts).

## Chạy trên Windows

Tải `Merchant-Helper-Tieng-Viet-3.3.0-vi.5-x64-Setup.exe` từ [GitHub Releases](https://github.com/DianNg25/abi-merchant-helper-vi/releases/latest) và chạy trên Windows x64 build 20348 trở lên có Microsoft Edge WebView2 Runtime. Sau khi cài, mở **ABI Merchant Helper VI** từ menu Start. Giao diện mặc định là tiếng Việt. Tên vật phẩm và kiện hàng vẫn hiển thị bằng tiếng Anh.

Bộ cài chứa thư mục giao diện, thư viện và mã nguồn tương ứng trong `source.zip`. Bản Việt hóa giữ bước đồng bộ dữ liệu mua chung khi khởi động.

Cửa sổ chính **420 × 720** luôn ghim trên các cửa sổ khác. Chạy game ở chế độ **Cửa sổ không viền**, kéo app sang nửa trái màn hình rồi bấm **Bắt đầu nhận diện** và chuyển vào game để kéo thả vật phẩm. Bạn có thể thu nhỏ app mà vẫn tiếp tục nhận diện.

## Cập nhật trong ứng dụng

Từ bản 3.3.0-vi.4, vào **Cài đặt → Kiểm tra cập nhật**. Khi có phiên bản mới, chọn **Tải và cài đặt**. App tải bộ cài Windows x64 từ Releases của kho này, đối chiếu SHA-256 GitHub cung cấp, cài đặt và tự mở lại.

## Kiểm tra giao diện trên Linux

Chạy từ thư mục gốc của kho bằng Python 3.

```sh
python3 -m http.server 8877 --bind 127.0.0.1 --directory Merchant-Viet/ui
```

Mở `http://127.0.0.1:8877/` trong trình duyệt để kiểm tra giao diện và dữ liệu. Tính năng thu âm và hình ảnh trực tiếp từ game cần ứng dụng Windows.

## Nguồn và giấy phép

Gói Việt hóa giữ [giấy phép GPL v3 đi kèm](LICENSE). Giấy phép từ commit khởi tạo được lưu tại [LICENSE-MIT](LICENSE-MIT). Bộ cài Windows được biên dịch lại từ ABI Merchant Helper của neverh8me với màn hình khởi động tiếng Việt. [Mã nguồn gốc v3.3.0](https://github.com/neverh8me/abi-merchant-helper/tree/v3.3.0). Các tệp giao diện Việt hóa nằm trong `Merchant-Viet/ui`.

## Tạo lại bộ cài Windows từ Linux

Cần Git, Python 3, Rust với target `x86_64-pc-windows-gnu`, MinGW-w64 x64 và NSIS. Script lấy mã nguồn upstream tại commit tương ứng với v3.3.0, dùng `Cargo.lock` của phiên bản đó và đóng gói giao diện hiện tại.

```sh
scripts/release/build-windows.sh /tmp/Merchant-Helper-Tieng-Viet-3.3.0-vi.5-x64-Setup.exe
```
