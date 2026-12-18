# Quy ước dự án (Project Conventions) – DeskHub Booking

Các quy ước dưới đây là bắt buộc và có thể kiểm chứng trực tiếp bằng mã nguồn, API và Git trước khi hoàn thành mỗi bước.

## 1. Quy ước đặt tên & Ngôn ngữ
- Mọi tệp, lớp (class), biến, hàm, bảng và cột mới trong mã nguồn và MySQL đều đặt bằng **tiếng Anh có nghĩa**:
  - Java/JS: `PascalCase` cho class/component, `camelCase` cho biến/hàm/field JSON, `UPPER_SNAKE_CASE` cho hằng số/enum.
  - MySQL: `snake_case` cho tên bảng (`extension_logs`) và tên cột (`booking_id`, `old_end_date`, `new_end_date`, `extra_days`, `created_at`).
- Giao diện người dùng (React) dùng **tiếng Việt** thống nhất với giao diện sẵn có.

## 2. Quy ước Backend (Java 17 + Spring Boot 3)
- **Ngày hệ thống**: Luôn lấy ngày hiện tại từ `BookingService.getToday()` (đọc biến `DESKHUB_TODAY` trong `.env`, mặc định `2026-12-15`). Tuyệt đối không dùng `LocalDate.now()`.
- **Tiền tệ**: Số nguyên `int` (đơn vị VND). Khi có phép nhân phần trăm (70%), làm tròn đến đồng bằng `(int) Math.round(...)`.
- **Xử lý lỗi thống nhất**: Mọi lỗi validation và nghiệp vụ đều ném `ApiException(HttpStatus, message)` để `GlobalExceptionHandler` trả JSON chuẩn `{ "error": "..." }` với đúng mã:
  - `400 Bad Request`: dữ liệu đầu vào thiếu, sai định dạng, sai kiểu hoặc ngoài phạm vi.
  - `404 Not Found`: không tìm thấy mã đơn (`bookingId`).
  - `409 Conflict`: vi phạm trạng thái hoặc quy tắc nghiệp vụ.
- **Kiểm tra kiểu JSON chặt chẽ**: Với `extraDays` (số nguyên) và `cardReturned` (boolean), nhận vào bằng `JsonNode` và kiểm tra bằng `isIntegralNumber()` / `isBoolean()` để tránh Jackson tự ép kiểu chuỗi `"3"`, số thực `2.5` hoặc `"true"`.
- **Tính toàn vẹn dữ liệu**: Không mutate entity `Zone` (đặc biệt `dailyRate`) khi tính phí gia hạn. Các thao tác cập nhật nhiều bảng (gia hạn + ghi lịch sử) đặt trong `@Transactional`.
- **Không hardcode dữ liệu mẫu**: Không viết cứng `id`, tên khách, ngày hoặc số tiền từ `init.sql` trong mã nguồn.

## 3. Quy ước Cơ sở dữ liệu (MySQL)
- Không chỉnh sửa `deskhub-booking/database/init.sql`.
- Bảng lịch sử gia hạn `extension_logs` được ánh xạ qua JPA `@Entity` (`ExtensionLog`) để Hibernate (`spring.jpa.hibernate.ddl-auto=update`) tự động tạo lại sau mỗi lần nạp lại `init.sql`.

## 4. Quy ước Frontend (React + Vite)
- Toàn bộ hàm gọi API nằm trong `deskhub-booking/frontend/src/api/bookingsApi.js` và dùng chung `parseResponse`.
- Sau mỗi thao tác (check-in, gia hạn, trả chỗ), hiển thị thông báo trên `banner` và gọi `refreshList()` để đồng bộ dữ liệu thật từ Backend/MySQL.
- Trước khi commit, chạy `npm run build` trong `deskhub-booking/frontend/` phải thành công không lỗi và kiểm tra không có lỗi đỏ trên Console trình duyệt.

## 5. Quy ước Git & An toàn kho mã
- Commit đầu tiên là `starter-kit` nguyên bản chưa chỉnh sửa.
- Tối thiểu 3 commit tiếp theo tương ứng các mốc tính năng rõ ràng.
- Không sửa `sample-agent.diff`, không làm hỏng các API/UI sẵn có (`GET /api/zones`, `POST /api/bookings`, lọc `status`).
- Tuyệt đối không commit `.env`, `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`.
