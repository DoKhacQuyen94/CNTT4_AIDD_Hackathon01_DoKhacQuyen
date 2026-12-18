# Kế hoạch thực hiện (Implementation Plan) – DeskHub Booking

## Bước 0: Khởi tạo Git gốc, môi trường và tài liệu chuẩn bị
- **Công việc**:
  1. Khởi tạo Git repository, tạo commit đầu tiên (`chore: initial starter-kit`) chứa nguyên bản `starter-kit` (không gồm `.env`, `build/`, `.gradle/`, `node_modules/`).
  2. Hoàn thiện 3 tài liệu `docs/conventions.md`, `docs/spec.md`, `docs/plan.md`.
  3. Kiểm tra kết nối MySQL, nạp `database/init.sql` và chạy thử Backend/Frontend.
- **Cách kiểm**:
  - `git log --oneline` hiển thị commit đầu tiên là `starter-kit`.
  - `GET http://localhost:8080/api/health` trả `"today":"2026-12-15"`.
  - `http://localhost:5173` hiển thị 22 đơn mẫu.

## Bước 1: Hoàn thành Mục 4.1 (Tìm tên khách, lọc loại khu, Check-in)
- **Công việc**:
  1. Backend: Cập nhật `BookingController` và `BookingService.listBookings` hỗ trợ `zoneType` (`OPEN`, `QUIET`, `PRIVATE`; sai -> `400`) và sửa tìm kiếm `q` (trim + không phân biệt hoa/thường, rỗng/khoảng trắng không lọc).
  2. Backend: Thêm `POST /api/bookings/{id}/checkin` kiểm tra `404`, trạng thái `RESERVED` (`409`), và `startDate <= TODAY <= endDate` (`409`).
  3. Frontend: Cập nhật `bookingsApi.js` và `App.jsx` thêm bộ lọc `zoneType` và nút `Check-in` cho đơn `RESERVED`.
- **Cách kiểm**:
  - `curl` kiểm tra: `q=bui` (#8, #22), `q=%20Ly%20` (#11, #12), `zoneType=QUIET&status=ACTIVE` (#6, #8), `zoneType=INVALID` (400), check-in #1 (200), #4 (409), #21 (409), #999 (404).
  - Kiểm tra trên trình duyệt: lọc loại khu, bấm Check-in và reload trang.
- **Commit**: `feat: fix customer search, add zoneType filter and check-in`.

## Bước 2: Hoàn thành Mục 4.2 (Gia hạn chỗ ngồi, tính phí, lưu lịch sử & quy tắc hết chỗ)
- **Công việc**:
  1. Backend: Tạo `ExtensionLog` (`@Entity` bảng `extension_logs`), `ExtensionLogRepository`, `ExtendBookingRequest` (validate `JsonNode` số nguyên `1..10`).
  2. Backend: Thêm `GET /api/bookings/{id}` và `POST /api/bookings/{id}/extend` với đủ kiểm tra: `extraDays` (`400`), `404`, trạng thái `RESERVED`/`ACTIVE` (`409`), chưa quá hạn (`409`), `< 3` lần (`409`), hạn mức 20 ngày loại `CANCELLED`/`COMPLETED` và loại trừ chính đơn đang gia hạn (`409`), quy tắc tự quyết hết chỗ (`409`), tính phí 100%/70% không sửa `zone.dailyRate`, ghi `extension_logs`.
  3. Frontend: Thêm nút `Gia hạn` (nhập số ngày) và panel/modal xem lịch sử gia hạn đọc từ API.
- **Cách kiểm**:
  - `curl` kiểm tra: `#10` thêm 8 ngày (`fee=710000`, `zone.dailyRate` vẫn `100000`), `#1` thêm 5 ngày (`200`), `#1` thêm tiếp (`409`), `#11` thêm 8 ngày (`200`), `#9` lần 4 (`409`), `#3` thêm 2 ngày đụng `#4` (`409`), `#5` quá hạn (`409`), `extraDays=2.5` (`400`).
  - Reload trang vẫn xem được lịch sử gia hạn của đơn vừa thao tác.
- **Commit**: `feat: add booking extension, history logging and full-zone guard`.

## Bước 3: Hoàn thành Mục 4.3 (Trả chỗ, tính tiền cọc và Báo cáo tháng)
- **Công việc**:
  1. Backend: Tạo `CheckoutRequest` (validate `JsonNode` boolean `cardReturned`), thêm `POST /api/bookings/{id}/checkout` (tính `overstayFee` trần 3 ngày, `cardFee`, `refundAmount`, `extraCharge`, set `COMPLETED` và `checkoutDate = TODAY`).
  2. Backend: Tạo `ReportController` (hoặc endpoint `GET /api/reports/monthly`) và logic tổng hợp 3 nhóm `OPEN`, `QUIET`, `PRIVATE` + tổng số đơn & doanh thu theo `checkoutDate`.
  3. Frontend: Thêm nút `Trả chỗ` (chọn đã trả thẻ / mất thẻ) cho đơn `ACTIVE`, hiển thị hoàn cọc / thu thêm, và khu vực `Báo cáo tháng`.
- **Cách kiểm**:
  - `curl` kiểm tra: `#5` trả thẻ (`refundAmount=100000`), `#6` mất thẻ (`overstayFee=540000`, `cardFee=200000`, `extraCharge=240000`), thiếu `cardReturned` (`400`), `#1` chưa check-in (`409`), `#5` sau `COMPLETED` không gia hạn/check-in được (`409`), báo cáo `2026-11` (`OPEN 2/1340000`, `QUIET 1/750000`, `PRIVATE 1/210000`, tổng `4/4190000`), `month=2026-13` (`400`).
  - Kiểm tra thao tác trả chỗ và xem báo cáo tháng trên trình duyệt.
- **Commit**: `feat: add booking checkout and monthly revenue report`.

## Bước 4: Phản biện `sample-agent.diff`, kiểm chứng chạy thật và hoàn thiện `submission.md`
- **Công việc**:
  1. Nạp lại `database/init.sql` gốc, khởi động Backend & Frontend, chạy toàn bộ ca kiểm chứng thành công & lỗi của 4.1, 4.2, 4.3 và ghi kết quả thật vào `submission.md`.
  2. Điền đầy đủ 3 lỗi trong `sample-agent.diff` vào bảng mục 5 của `submission.md`.
  3. Chạy `npm run build` ở `deskhub-booking/frontend/`, kiểm tra `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` sạch và dán vào mục 6 của `submission.md`.
- **Cách kiểm**:
  - `npm run build` thoát mã `0`, không lỗi Console.
  - `git status` sạch, không có `.env`, `build/`, `.gradle/`, `node_modules/`.
- **Commit**: `docs: complete submission evidence and agent code review`.
