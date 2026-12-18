# Đặc tả kỹ thuật (Specification) – DeskHub Booking

## 1. Bối cảnh & Quy ước nền
- Hệ thống quản lý đơn thuê chỗ ngồi theo ngày (`deskhub-booking`) gồm Backend Spring Boot (cổng `8080`), MySQL (`deskhub_db`) và Frontend React + Vite (cổng `5173`).
- `TODAY` đọc từ `DESKHUB_TODAY` trong `.env` (mặc định `2026-12-15`).
- Số ngày kỳ thuê: `lengthOf(startDate, endDate) = (endDate - startDate) + 1`.
- Chỉ đơn `RESERVED` và `ACTIVE` giữ chỗ; `CANCELLED` và `COMPLETED` không giữ chỗ.
- Cùng khách: so khớp chính xác `customerName`.

---

## 2. Thiết kế Cơ sở dữ liệu bổ sung
Bảng `zones` và `bookings` giữ nguyên cấu trúc từ `init.sql`. Tạo thêm bảng `extension_logs` qua JPA entity `ExtensionLog`:

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Mã bản ghi lịch sử |
| `booking_id` | `BIGINT` | `NOT NULL` | Mã đơn được gia hạn |
| `old_end_date` | `DATE` | `NOT NULL` | Ngày kết thúc trước khi gia hạn |
| `new_end_date` | `DATE` | `NOT NULL` | Ngày kết thúc sau khi gia hạn |
| `extra_days` | `INT` | `NOT NULL` | Số ngày thêm |
| `fee` | `INT` | `NOT NULL` | Phí gia hạn của lần này (VND) |
| `created_at` | `DATE` | `NOT NULL` | Ngày thực hiện gia hạn (`TODAY`) |

---

## 3. Đặc tả chi tiết các nhóm chức năng & Trường hợp biên

### 3.1. Sửa ô tìm tên khách, thêm lọc loại khu và Check-in (Mục 4.1)

#### A. `GET /api/bookings?status=&zoneType=&q=`
- **Tìm tên khách (`q`)**:
  - Cắt khoảng trắng hai đầu (`trim()`), sau đó so khớp chứa chuỗi không phân biệt chữ hoa/thường (`toLowerCase(Locale.ROOT)`).
  - Nếu `q` là `null`, rỗng `""` hoặc toàn khoảng trắng `"   "` -> không lọc theo tên.
- **Lọc loại khu (`zoneType`)**:
  - Nếu rỗng/không truyền -> không lọc theo loại khu.
  - Chỉ chấp nhận `OPEN`, `QUIET`, `PRIVATE`. Giá trị khác -> `400 Bad Request`.
- **Kết hợp bộ lọc**: `status`, `zoneType`, `q` kết hợp đồng thời (AND), giữ nguyên thứ tự sắp xếp tăng dần theo `id`.
- **Trường hợp biên**:
  - `q=bui` -> trả `#8`, `#22`.
  - `q=%20Ly%20` -> trả `#11`, `#12`.
  - `q=%20%20%20` -> trả tất cả đơn.
  - `zoneType=QUIET&status=ACTIVE` -> trả `#6`, `#8`.
  - `zoneType=VIP` -> `400`.

#### B. `POST /api/bookings/{id}/checkin`
- Không tồn tại `id` -> `404 Not Found`.
- `status != RESERVED` (`ACTIVE`, `COMPLETED`, `CANCELLED`) -> `409 Conflict`.
- `TODAY < startDate` hoặc `TODAY > endDate` -> `409 Conflict`.
- Hợp lệ (`startDate <= TODAY <= endDate`) -> đổi `status = ACTIVE`, lưu MySQL, trả `200 { "booking": {...} }`.
- **Trường hợp biên**:
  - `#1` (`2026-12-15` đến `2026-12-19`, `TODAY = 2026-12-15`) -> `200`, chuyển `ACTIVE`.
  - `#4` (`2026-12-18` đến `2026-12-22`, chưa tới ngày) -> `409`.
  - `#21` (`2026-12-09` đến `2026-12-13`, đã hết kỳ) -> `409`.
  - `#3` (đang `ACTIVE`) hoặc `#13` (`COMPLETED`) -> `409`.
  - `#999` -> `404`.

#### C. Giao diện React (4.1)
- Thêm ô chọn `Loại khu` (`Tất cả loại khu`, `OPEN`, `QUIET`, `PRIVATE`) cạnh bộ lọc trạng thái và ô tìm tên.
- Các dòng đơn ở trạng thái `RESERVED` hiển thị nút `Check-in`.

---

### 3.2. Gia hạn chỗ ngồi theo ngày, tính phí và ghi lịch sử (Mục 4.2)

#### A. `POST /api/bookings/{id}/extend`
- **Request body**: `{ "extraDays": <integer 1..10> }`.
  - Thiếu body, thiếu `extraDays`, `null`, chuỗi `"3"`, số thập phân `2.5`, boolean, `< 1`, `> 10` -> `400 Bad Request`.
- **Kiểm tra đơn**:
  - Không tồn tại `id` -> `404 Not Found`.
  - `status` không phải `RESERVED` hoặc `ACTIVE` (`COMPLETED`, `CANCELLED`) -> `409 Conflict`.
  - `endDate.isBefore(TODAY)` (đã qua ngày kết thúc) -> `409 Conflict`. (`endDate.equals(TODAY)` vẫn hợp lệ).
  - `extensionCount >= 3` -> `409 Conflict`.
- **Hạn mức 20 ngày của khách**:
  - Tính tổng số ngày của tất cả đơn có `customerName` khớp chính xác và `status` thuộc `{RESERVED, ACTIVE}` (không tính `CANCELLED`, `COMPLETED`).
  - Loại trừ chính đơn đang gia hạn khỏi danh sách đơn khác, rồi cộng `lengthOf(startDate, newEndDate)` của đơn đang gia hạn.
  - Tổng `> 20` -> `409 Conflict`; tổng `== 20` -> hợp lệ.
  - Không áp dụng giới hạn 14 ngày của lúc tạo đơn.
- **Kiểm tra khu hết chỗ**: áp dụng quy tắc tự quyết ở Mục 3.4 bên dưới.
- **Tính phí gia hạn**:
  - `fullPriceDays = Math.min(extraDays, 5)` -> mỗi ngày `100% * zone.dailyRate`.
  - `discountedDays = Math.max(0, extraDays - 5)` -> mỗi ngày `(int) Math.round(zone.dailyRate * 0.7)`.
  - `fee = fullPriceDays * zone.dailyRate + discountedDays * discountedDailyRate`.
  - Tuyệt đối không thay đổi `zone.dailyRate`.
- **Cập nhật & Lưu lịch sử**:
  - Cập nhật `booking`: `endDate = newEndDate`, `extensionCount += 1`, `extensionFee += fee`.
  - Lưu 1 bản ghi vào `extension_logs` (`bookingId`, `oldEndDate`, `newEndDate`, `extraDays`, `fee`, `createdAt = TODAY`).
  - Trả về `200 { "booking": {...}, "fee": fee, "history": [...] }` (mảng mọi lần gia hạn của đơn theo thứ tự `id` tăng dần).

#### B. `GET /api/bookings/{id}`
- Không tồn tại `id` -> `404 Not Found`.
- Trả về `200 { "booking": {...}, "history": [...] }` để giao diện tải lịch sử gia hạn từ MySQL bất kỳ lúc nào (kể cả sau khi tải lại trang).

#### C. Trường hợp biên (4.2)
- `#10` (Open Hall B, `100.000/ngày`, 7 ngày) thêm `8` ngày: phí = `5*100.000 + 3*70.000 = 710.000`, `zone.dailyRate` vẫn `100.000`.
- `#1` (5 ngày) + `#7` (10 ngày) của `Nguyen Minh Anh`: `#1` thêm `5` ngày -> tổng `20` (`200`); `#1` thêm `6` ngày -> tổng `21` (`409`).
- `#11` (4 ngày) + `#12` (`CANCELLED`, 12 ngày) của `Ly Hoang Yen`: `#11` thêm `8` ngày -> tổng `12` (`200`).
- `#9` (`extensionCount = 3`) gia hạn thêm -> `409`.
- `#5` (`endDate = 2026-12-14 < TODAY`) gia hạn -> `409`; `#8` (`endDate = 2026-12-15 == TODAY`) gia hạn -> `200`.
- `extraDays = 0`, `11`, `2.5`, `"3"`, thiếu trường -> `400`.

#### D. Giao diện React (4.2)
- Đơn `RESERVED`/`ACTIVE` có nút `Gia hạn` (cho nhập số ngày `1–10` và gọi API).
- Mỗi đơn có nút `Lịch sử` để xem danh sách các lần gia hạn đọc trực tiếp từ MySQL (`GET /api/bookings/{id}`).

---

### 3.3. Trả chỗ, tính tiền cọc và Báo cáo tháng (Mục 4.3)

#### A. `POST /api/bookings/{id}/checkout`
- **Request body**: `{ "cardReturned": true | false }`.
  - Thiếu body, thiếu `cardReturned`, `null`, chuỗi `"true"`/`"abc"`, số `1` -> `400 Bad Request`.
- **Kiểm tra đơn**:
  - Không tồn tại `id` -> `404 Not Found`.
  - `status != ACTIVE` -> `409 Conflict`.
- **Công thức tính**:
  - `overstayDays = Math.max(0, ChronoUnit.DAYS.between(endDate, TODAY))`. (Trả sớm hoặc đúng hạn -> `0`, không hoàn tiền ngày chưa ngồi).
  - `overstayFee = Math.min(overstayDays, 3) * zone.dailyRate`.
  - `cardFee = cardReturned ? 0 : 200000`.
  - `T = overstayFee + cardFee`.
  - Nếu `deposit >= T`: `refundAmount = deposit - T`, `extraCharge = 0`.
  - Nếu `deposit < T`: `extraCharge = T - deposit`, `refundAmount = 0`.
- **Cập nhật**: Ghi 4 khoản tiền (`overstayFee`, `cardFee`, `refundAmount`, `extraCharge`), `status = COMPLETED`, `checkoutDate = TODAY`. Trả `200 { "booking": {...} }`.
- Đơn `COMPLETED` không thể check-in hay gia hạn (`409`).
- **Trường hợp biên**:
  - `#5` (`endDate 12-14`, `100.000/ngày`, cọc `200.000`, `cardReturned = true`): quá hạn 1 ngày -> `overstayFee = 100.000`, `cardFee = 0`, `refundAmount = 100.000`, `extraCharge = 0`.
  - `#6` (`endDate 12-10`, `180.000/ngày`, cọc `500.000`, `cardReturned = false`): quá hạn 5 ngày -> tính tối đa 3 ngày `overstayFee = 540.000`, `cardFee = 200.000`, `T = 740.000` -> `refundAmount = 0`, `extraCharge = 240.000`.
  - `#8` (`endDate 12-15`, đúng hạn, `cardReturned = false`): `overstayFee = 0`, `cardFee = 200.000`, `refundAmount = 200.000`.
  - `#1` (`RESERVED`) trả chỗ -> `409`. Thiếu `cardReturned` -> `400`. `#999` -> `404`.

#### B. `GET /api/reports/monthly?month=YYYY-MM`
- **Validation `month`**: Bắt buộc, đúng định dạng `^\d{4}-\d{2}$` và là tháng hợp lệ (`YearMonth.parse`). Thiếu, sai định dạng, hoặc tháng không tồn tại (VD `2026-13`, `2026-00`) -> `400 Bad Request`.
- **Phạm vi dữ liệu**: Chỉ lấy các đơn có `status == COMPLETED` và `checkoutDate != null` có `YearMonth.from(checkoutDate)` bằng `month`.
- **Kết quả**:
  - Mảng `items` luôn có đủ 3 nhóm `OPEN`, `QUIET`, `PRIVATE` (nhóm không có đơn thì `bookingCount = 0`, `revenue = 0`).
  - Doanh thu mỗi đơn = `bookingFee + extensionFee + overstayFee + cardFee`.
  - Cuối báo cáo có `totalBookings` và `totalRevenue`.
- **Trường hợp biên**:
  - `month=2026-11`: `OPEN` 2 đơn (`1.340.000`), `QUIET` 1 đơn (`750.000`), `PRIVATE` 1 đơn (`2.100.000`), tổng `4` đơn (`4.190.000`).
  - Tháng không có đơn (VD `2026-01`): cả 3 nhóm đều `0` đơn, `0` VND; tổng `0` đơn, `0` VND.
  - `month=2026-13` hoặc thiếu `month` -> `400`.

#### C. Giao diện React (4.3)
- Đơn `ACTIVE` có nút `Trả chỗ` (cho chọn trạng thái thẻ: đã trả thẻ / mất thẻ) và hiển thị kết quả hoàn cọc / thu thêm.
- Thêm khu vực `Báo cáo tháng theo loại khu` có ô chọn tháng (`YYYY-MM`) và bảng thống kê 3 loại khu + dòng tổng cộng.

---

### 3.4. Quy tắc tự quyết – Gia hạn khi khu đã hết chỗ (Mục 4.3)
- **Câu hỏi**: Khi một đơn yêu cầu gia hạn thêm `extraDays` ngày, nếu có ít nhất một ngày trong khoảng ngày thêm mới (`oldEndDate + 1` đến `newEndDate`) đã bị các đơn khác (`RESERVED` hoặc `ACTIVE`) giữ kín toàn bộ `seatCount` chỗ của khu thì hệ thống xử lý như thế nào?
- **Quyết định**: **Từ chối gia hạn và trả về lỗi `409 Conflict`** với thông báo `"The zone has no free seat on at least one extended day"`. Hệ thống không thay đổi ngày kết thúc, không tính phí và không ghi lịch sử gia hạn. Nếu mọi ngày thêm mới đều còn ít nhất 1 chỗ trống (không tính chính đơn đang gia hạn), cho phép gia hạn và tính phí bình thường theo bảng giá gia hạn.
- **Lý do**: Mỗi khu làm việc có giới hạn chỗ ngồi vật lý (`seatCount`). Việc từ chối gia hạn khi khu đã kín chỗ đảm bảo nhất quán với quy tắc chống hết chỗ khi tạo đơn mới, ngăn ngừa tình trạng xếp trùng chỗ ngồi (overbooking) cho khách đã đặt lịch trước.
- **Ca kiểm (Test case)**:
  - **Dữ liệu mẫu**: Đơn `#3` (Khu `5` – Private Booth 1, `seatCount = 1`, `ACTIVE`, `2026-12-10` đến `2026-12-16`) và Đơn `#4` (Khu `5`, `RESERVED`, `2026-12-18` đến `2026-12-22`).
  - **Đầu vào**: `POST /api/bookings/3/extend` với body `{"extraDays": 2}` (thêm ngày `2026-12-17` và `2026-12-18`).
  - **Kết quả mong đợi**: Mã `409 Conflict` (`{"error": "The zone has no free seat on at least one extended day"}`) vì ngày `2026-12-18` khu 5 đã có 1/1 chỗ bị giữ bởi đơn `#4`. Đơn `#3` vẫn giữ `endDate = 2026-12-16`, `extensionCount = 0`.

---

## 4. Phạm vi KHÔNG làm (Out of Scope)
- Không xây dựng chức năng hủy đơn (`CANCELLED`), sửa thông tin đơn hoặc xóa đơn.
- Không thêm xác thực người dùng (login/JWT/phân quyền) hoặc cổng thanh toán trực tuyến.
- Không chỉnh sửa tệp `deskhub-booking/database/init.sql`, `DESKHUB_TODAY`, hoặc `sample-agent.diff`.
- Không thay đổi hành vi của các chức năng sẵn có (`GET /api/health`, `GET /api/zones`, `POST /api/bookings`, kiểm tra hết chỗ khi tạo đơn, lọc `status`).
- Không cài thêm thư viện UI bên ngoài vào Frontend (giữ gọn với React + CSS hiện có).
