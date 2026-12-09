<h1 align="center">ABI Merchant Helper · Tiếng Việt</h1>

<p align="center">
  Trợ lý quầy Field Merchant cho <em>Arena Breakout: Infinite</em> trên Windows.<br>
  Rê chuột để xem tỷ lệ đồ đỏ, kéo kiện để nhận diện thêm vật phẩm qua âm thanh.
</p>

<p align="center">
  <a href="https://github.com/DianNg25/abi-merchant-helper-vi/releases/latest"><strong>Tải bộ cài Windows x64</strong></a>
  ·
  <a href="#bắt-đầu">Hướng dẫn sử dụng</a>
  ·
  <a href="#dữ-liệu-và-tỷ-lệ">Dữ liệu và tỷ lệ</a>
</p>

## Bắt đầu

1. Mở bản phát hành mới nhất và tải tệp `*-x64-Setup.exe` trong **Assets**. Bộ cài cần Windows x64 build 20348 trở lên và Microsoft Edge WebView2 Runtime. [Tải bộ cài](https://github.com/DianNg25/abi-merchant-helper-vi/releases/latest) · [Tải WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)
2. Mở **ABI Merchant Helper VI** từ menu Start. Trong game, chọn chế độ **Cửa sổ không viền**. Đặt cửa sổ ứng dụng ở nửa trái màn hình để chừa chỗ thao tác tại quầy.
3. Bấm **Bắt đầu nhận diện**, chọn đúng **Bản đồ** và **Độ khó**, rồi mở Field Merchant. Cuộn qua danh sách để app dựng sơ đồ kiện.
4. Rê chuột lên kiện trong game để đọc giá và xem tỷ lệ dự kiến. Kéo kiện để app dùng âm thanh thu hẹp danh sách vật phẩm có thể rơi.

## Giao diện

<p align="center">
  <img src="docs/giao-dien.png" alt="Giao diện tiếng Việt hiển thị tỷ lệ đồ đỏ, vật phẩm dự kiến và sơ đồ kiện" width="375">
  <br>
  <sub>Giao diện cửa sổ dọc với dữ liệu minh họa.</sub>
</p>

- **Kết quả nhận diện** hiển thị các vật phẩm có thể rơi, tỷ lệ đồ đỏ và khả năng hoàn vốn khi đọc được giá.
- **Sơ đồ kiện** cho phép xem lại từng kiện và theo dõi các món đã mua trong phiên. Bấm lên ô để gán âm thanh vừa nghe, bấm chuột phải để bỏ gán.
- **Cửa sổ ghim** giúp bạn theo dõi kết quả khi chuyển sang game. Nút thu nhỏ đưa app xuống thanh tác vụ và giữ phiên nhận diện đang chạy.

## Cập nhật ứng dụng

Từ bản **3.3.0-vi.4**, mở **Cài đặt → Kiểm tra cập nhật**. Khi có phiên bản mới, chọn **Tải và cài đặt**. App tải bộ cài từ GitHub Releases, kiểm tra SHA-256 và mở lại sau khi cài. [Xem lịch sử phát hành](https://github.com/DianNg25/abi-merchant-helper-vi/releases)

## Dữ liệu và tỷ lệ

- Bảng dữ liệu đi kèm cung cấp trọng số rơi theo loại kiện và hồ sơ bản đồ, độ khó. Danh mục lấy dữ liệu từ ABI Tracker và ABI Builder. [Danh mục trong kho](Merchant-Viet/ui/library/merchant.json) · [ABI Tracker](https://abi-tracker.azurewebsites.net/GameInfo/Merchant) · [ABI Builder](https://abibuilder.com/merchant)
- Khi có mạng, app nạp thêm dữ liệu lượt mua cộng đồng để hiệu chỉnh ước tính. Các lượt mua thiếu hồ sơ bản đồ và độ khó chỉ được dùng trong chế độ **Tất cả bản đồ**. [Nguồn lượt mua](https://github.com/neverh8me/abi-merchant-helper/blob/main/library/purchases.json)
- Tỷ lệ và giá trị vật phẩm là **ước tính**. Khi âm thanh mâu thuẫn với thông tin kiện, app hiện **Âm thanh không khớp dữ liệu kiện** và sơ đồ dùng tỷ lệ từ bảng dữ liệu.

## Mã nguồn và giấy phép

Bản Việt hóa được xây dựng từ ABI Merchant Helper v3.3.0 của **neverh8me**. Giao diện, thư viện âm thanh và danh mục vật phẩm nằm trong thư mục `Merchant-Viet/ui`. Bộ cài kèm mã nguồn tương ứng trong `source.zip`. [Mã nguồn gốc](https://github.com/neverh8me/abi-merchant-helper/tree/v3.3.0) · [Giấy phép GPL v3](LICENSE) · [Giấy phép từ commit khởi tạo](LICENSE-MIT)

<details>
<summary>Kiểm tra giao diện và tạo bộ cài từ Linux</summary>

Chạy từ thư mục gốc của kho bằng Python 3. Mở địa chỉ `http://127.0.0.1:8877/` để kiểm tra giao diện và dữ liệu trong trình duyệt. Tính năng nhận âm thanh và hình ảnh trực tiếp từ game dùng ứng dụng Windows.

```sh
python3 -m http.server 8877 --bind 127.0.0.1 --directory Merchant-Viet/ui
```

Chạy kiểm tra hồi quy tỷ lệ với Node.js.

```sh
node --test tests/merchant-odds.test.cjs
```

Để tạo bộ cài Windows, cần Git, Python 3, Rust với target `x86_64-pc-windows-gnu`, MinGW-w64 x64 và NSIS. Script lấy mã nguồn upstream tại commit tương ứng với v3.3.0, dùng `Cargo.lock` của phiên bản đó và đóng gói giao diện hiện tại. [Script đóng gói](scripts/release/build-windows.sh)

```sh
scripts/release/build-windows.sh /tmp/Merchant-Helper-Tieng-Viet-x64-Setup.exe
```

</details>
