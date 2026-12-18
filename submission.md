# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 13
- **Họ và tên:**Đỗ Khắc Quyền
- **Lớp:**CNTT4
- **Link repository GitHub:** https://github.com/DoKhacQuyen94/CNTT4_AIDD_Hackathon01_DoKhacQuyen
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** OpenJDK 17.0.2 (toolchain Gradle), Node.js v22.23.5

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này). Ghi rõ tệp và mục chứa quyết định của bạn về trường hợp gia hạn khi khu đã hết chỗ (mục 4.3):

```text
- Quy ước dự án: docs/conventions.md
- Đặc tả kỹ thuật: docs/spec.md
- Kế hoạch triển khai: docs/plan.md
- Quyết định tự quyết về gia hạn khi khu đã hết chỗ (mục 4.3): docs/spec.md — Mục 3.4 "Quy tắc tự quyết – Gia hạn khi khu đã hết chỗ (Mục 4.3)" (từ chối gia hạn, trả 409 Conflict nếu ít nhất một ngày được thêm đã kín chỗ; có câu hỏi, quyết định, lý do và ca kiểm với đơn #3 / #4 ở Private Booth 1).
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Tìm tên khách, lọc loại khu, check-in)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: tìm `bui`, tìm có dấu cách ở đầu, loại khu sai, check-in chưa tới ngày, check-in đơn không tồn tại).

```shell
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/bookings?q=bui"
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/bookings?q=%20Ly%20"
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/bookings?zoneType=QUIET&status=ACTIVE"
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/bookings?zoneType=INVALID"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/1/checkin"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/4/checkin"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/21/checkin"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/999/checkin"
```

```text
=== q=bui ===
HTTP 200 -> Trả 2 đơn: #8 (Bui Thanh Mai, Quiet Room 1, ACTIVE) và #22 (Bui Thanh Mai, Open Hall B, COMPLETED)

=== q=" Ly " ===
HTTP 200 -> Trả 2 đơn: #11 (Ly Hoang Yen, RESERVED) và #12 (Ly Hoang Yen, CANCELLED)

=== zoneType=QUIET&status=ACTIVE ===
HTTP 200 -> Trả 2 đơn: #6 (Hoang Duc Anh, Quiet Room 2, ACTIVE) và #8 (Bui Thanh Mai, Quiet Room 1, ACTIVE)

=== zoneType=INVALID ===
{"error":"Invalid zoneType filter"}
HTTP 400

=== POST /api/bookings/1/checkin (RESERVED, trong kỳ 12-15..12-19) ===
{"booking":{"id":1,"zone":{"id":1,"name":"Open Hall A","zoneType":"OPEN","seatCount":4,"dailyRate":120000,"deposit":300000},"customerName":"Nguyen Minh Anh","startDate":"2026-12-15","endDate":"2026-12-19","bookingFee":600000,"deposit":300000,"status":"ACTIVE","extensionCount":0,"extensionFee":0,"overstayFee":0,"cardFee":0,"refundAmount":0,"extraCharge":0,"checkoutDate":null}}
HTTP 200

=== POST /api/bookings/4/checkin (chưa tới ngày 12-18) ===
{"error":"Check-in is only allowed during the booking period"}
HTTP 409

=== POST /api/bookings/21/checkin (hết kỳ 12-13) ===
{"error":"Check-in is only allowed during the booking period"}
HTTP 409

=== POST /api/bookings/999/checkin (không tồn tại) ===
{"error":"Booking not found"}
HTTP 404
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Gia hạn và lịch sử)

Ghi các ca: thêm 1–5 ngày, thêm từ 6 ngày, vượt hạn mức 20 ngày của khách, khách có đơn đã huỷ, gia hạn lần 4, số ngày thêm sai, đơn quá hạn, xem lịch sử.

```shell
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/8/extend" -H "Content-Type: application/json" -d '{\"extraDays\":3}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/10/extend" -H "Content-Type: application/json" -d '{\"extraDays\":8}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/1/extend" -H "Content-Type: application/json" -d '{\"extraDays\":5}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/1/extend" -H "Content-Type: application/json" -d '{\"extraDays\":1}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/11/extend" -H "Content-Type: application/json" -d '{\"extraDays\":8}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/9/extend" -H "Content-Type: application/json" -d '{\"extraDays\":1}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/5/extend" -H "Content-Type: application/json" -d '{\"extraDays\":2}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/10/extend" -H "Content-Type: application/json" -d '{\"extraDays\":2.5}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/999/extend" -H "Content-Type: application/json" -d '{\"extraDays\":1}'
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/bookings/10"
```

```text
=== #8 +3 ngày (1-5 ngày, endDate == TODAY) ===
{"booking":{"id":8,"zone":{"id":3,"name":"Quiet Room 1","zoneType":"QUIET","seatCount":2,"dailyRate":150000,"deposit":400000},"customerName":"Bui Thanh Mai","startDate":"2026-12-12","endDate":"2026-12-18","bookingFee":600000,"deposit":400000,"status":"ACTIVE","extensionCount":1,"extensionFee":450000,"overstayFee":0,"cardFee":0,"refundAmount":0,"extraCharge":0,"checkoutDate":null},"fee":450000,"history":[{"id":1,"bookingId":8,"oldEndDate":"2026-12-15","newEndDate":"2026-12-18","extraDays":3,"fee":450000,"createdAt":"2026-12-15"}]}
HTTP 200

=== #10 +8 ngày (>=6 ngày: 5*100.000 + 3*70.000 = 710.000; zone.dailyRate giữ nguyên 100000) ===
{"booking":{"id":10,"zone":{"id":2,"name":"Open Hall B","zoneType":"OPEN","seatCount":3,"dailyRate":100000,"deposit":200000},"customerName":"Ngo Bao Chau","startDate":"2026-12-14","endDate":"2026-12-28","bookingFee":700000,"deposit":200000,"status":"ACTIVE","extensionCount":1,"extensionFee":710000,"overstayFee":0,"cardFee":0,"refundAmount":0,"extraCharge":0,"checkoutDate":null},"fee":710000,"history":[{"id":2,"bookingId":10,"oldEndDate":"2026-12-20","newEndDate":"2026-12-28","extraDays":8,"fee":710000,"createdAt":"2026-12-15"}]}
HTTP 200

=== #1 +5 ngày (Nguyen Minh Anh: 10 + 10 = đúng 20 ngày) ===
{"booking":{"id":1,"zone":{"id":1,"name":"Open Hall A","zoneType":"OPEN","seatCount":4,"dailyRate":120000,"deposit":300000},"customerName":"Nguyen Minh Anh","startDate":"2026-12-15","endDate":"2026-12-24","bookingFee":600000,"deposit":300000,"status":"ACTIVE","extensionCount":1,"extensionFee":600000,"overstayFee":0,"cardFee":0,"refundAmount":0,"extraCharge":0,"checkoutDate":null},"fee":600000,"history":[{"id":3,"bookingId":1,"oldEndDate":"2026-12-19","newEndDate":"2026-12-24","extraDays":5,"fee":600000,"createdAt":"2026-12-15"}]}
HTTP 200

=== #1 +1 ngày tiếp (vượt hạn mức 20 ngày -> 21 ngày) ===
{"error":"Customer would hold more than 20 days of bookings"}
HTTP 409

=== #11 +8 ngày (Ly Hoang Yen: đơn #12 CANCELLED không tính vào hạn mức -> 4 + 8 = 12) ===
{"booking":{"id":11,"zone":{"id":4,"name":"Quiet Room 2","zoneType":"QUIET","seatCount":2,"dailyRate":180000,"deposit":500000},"customerName":"Ly Hoang Yen","startDate":"2026-12-16","endDate":"2026-12-27","bookingFee":720000,"deposit":500000,"status":"RESERVED","extensionCount":1,"extensionFee":1278000,"overstayFee":0,"cardFee":0,"refundAmount":0,"extraCharge":0,"checkoutDate":null},"fee":1278000,"history":[{"id":4,"bookingId":11,"oldEndDate":"2026-12-19","newEndDate":"2026-12-27","extraDays":8,"fee":1278000,"createdAt":"2026-12-15"}]}
HTTP 200

=== #9 +1 ngày (lần thứ 4) ===
{"error":"Maximum extension limit (3) reached"}
HTTP 409

=== #5 +2 ngày (đơn quá hạn endDate 2026-12-14 < TODAY) ===
{"error":"Booking is overdue; check it out instead of extending"}
HTTP 409

=== #10 extraDays=2.5 (số thập phân) ===
{"error":"extraDays must be a whole number from 1 to 10"}
HTTP 400

=== #999 (không tồn tại) ===
{"error":"Booking not found"}
HTTP 404

=== GET /api/bookings/10 (xem lịch sử đọc từ MySQL) ===
{"history":[{"id":2,"bookingId":10,"oldEndDate":"2026-12-20","newEndDate":"2026-12-28","extraDays":8,"fee":710000,"createdAt":"2026-12-15"}],"booking":{"id":10,"zone":{"id":2,"name":"Open Hall B","zoneType":"OPEN","seatCount":3,"dailyRate":100000,"deposit":200000},"customerName":"Ngo Bao Chau","startDate":"2026-12-14","endDate":"2026-12-28","bookingFee":700000,"deposit":200000,"status":"ACTIVE","extensionCount":1,"extensionFee":710000,"overstayFee":0,"cardFee":0,"refundAmount":0,"extraCharge":0,"checkoutDate":null}}
HTTP 200
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Trả chỗ và báo cáo)

Ghi các ca: quá hạn 1–3 ngày, quá hạn từ 4 ngày (chạm trần 3 ngày), mất thẻ, thiếu `cardReturned`, trả chỗ đơn chưa check-in, gia hạn khi khu đã hết chỗ (theo quyết định của bạn), báo cáo một tháng, báo cáo sai tham số.

```shell
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/3/extend" -H "Content-Type: application/json" -d '{\"extraDays\":2}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/5/checkout" -H "Content-Type: application/json" -d '{\"cardReturned\":true}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/6/checkout" -H "Content-Type: application/json" -d '{\"cardReturned\":false}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/8/checkout" -H "Content-Type: application/json" -d '{\"cardReturned\":false}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/10/checkout" -H "Content-Type: application/json" -d '{}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/2/checkout" -H "Content-Type: application/json" -d '{\"cardReturned\":true}'
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/5/extend" -H "Content-Type: application/json" -d '{\"extraDays\":1}'
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/reports/monthly?month=2026-11"
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/reports/monthly?month=2026-13"
```

```text
=== Gia hạn #3 +2 ngày khi khu 5 hết chỗ ngày 12-18 (quy tắc tự quyết) ===
{"error":"The zone has no free seat on at least one extended day"}
HTTP 409

=== Trả chỗ #5 (quá hạn 1 ngày, trả thẻ -> overstayFee 100000, refundAmount 100000) ===
{"booking":{"id":5,"zone":{"id":2,"name":"Open Hall B","zoneType":"OPEN","seatCount":3,"dailyRate":100000,"deposit":200000},"customerName":"Vo Lan Chi","startDate":"2026-12-08","endDate":"2026-12-14","bookingFee":700000,"deposit":200000,"status":"COMPLETED","extensionCount":0,"extensionFee":0,"overstayFee":100000,"cardFee":0,"refundAmount":100000,"extraCharge":0,"checkoutDate":"2026-12-15"}}
HTTP 200

=== Trả chỗ #6 (quá hạn 5 ngày chạm trần 3 ngày = 540000 + mất thẻ 200000 -> thu thêm 240000) ===
{"booking":{"id":6,"zone":{"id":4,"name":"Quiet Room 2","zoneType":"QUIET","seatCount":2,"dailyRate":180000,"deposit":500000},"customerName":"Hoang Duc Anh","startDate":"2026-12-01","endDate":"2026-12-10","bookingFee":1800000,"deposit":500000,"status":"COMPLETED","extensionCount":0,"extensionFee":0,"overstayFee":540000,"cardFee":200000,"refundAmount":0,"extraCharge":240000,"checkoutDate":"2026-12-15"}}
HTTP 200

=== Trả chỗ #8 (đúng hạn + mất thẻ 200000 -> hoàn cọc 200000) ===
{"booking":{"id":8,"zone":{"id":3,"name":"Quiet Room 1","zoneType":"QUIET","seatCount":2,"dailyRate":150000,"deposit":400000},"customerName":"Bui Thanh Mai","startDate":"2026-12-12","endDate":"2026-12-18","bookingFee":600000,"deposit":400000,"status":"COMPLETED","extensionCount":1,"extensionFee":450000,"overstayFee":0,"cardFee":200000,"refundAmount":200000,"extraCharge":0,"checkoutDate":"2026-12-15"}}
HTTP 200

=== Thiếu cardReturned ===
{"error":"cardReturned is required and must be true or false"}
HTTP 400

=== Trả chỗ #2 đang RESERVED ===
{"error":"Only ACTIVE bookings can be checked out"}
HTTP 409

=== Gia hạn #5 sau khi COMPLETED ===
{"error":"Only RESERVED or ACTIVE bookings can be extended"}
HTTP 409

=== Báo cáo tháng 2026-11 ===
{"items":[{"bookingCount":2,"zoneType":"OPEN","revenue":1340000},{"bookingCount":1,"zoneType":"QUIET","revenue":750000},{"bookingCount":1,"zoneType":"PRIVATE","revenue":2100000}],"month":"2026-11","totalBookings":4,"totalRevenue":4190000}
HTTP 200

=== Báo cáo tháng sai tham số 2026-13 ===
{"error":"month is not a valid calendar month"}
HTTP 400
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `BookingService.calculateExtensionFee` (dòng 216 trong `sample-agent.diff`): `zone.setDailyRate((int) Math.round(zone.getDailyRate() * 0.7));` | Làm thay đổi trực tiếp `dailyRate` của entity `Zone` đang được JPA quản lý trong `@Transactional extendBooking`, dẫn đến Hibernate tự động ghi đè giá ngày của khu xuống 70% trong bảng `zones` của MySQL. VD: gia hạn đơn `#10` (Open Hall B, `100.000/ngày`) thêm `8` ngày sẽ làm `daily_rate` của khu `2` bị đổi vĩnh viễn thành `70.000`, khiến mọi đơn tạo mới, gia hạn hoặc tính phí quá hạn sau đó ở Open Hall B đều bị tính sai tiền. | Dùng biến cục bộ để lưu giá giảm 70%, tuyệt đối không gọi `zone.setDailyRate(...)`: `int dailyRate = zone.getDailyRate(); int discountedRate = (int) Math.round(dailyRate * 0.7); return dailyRate * Math.min(extraDays, FULL_PRICE_EXTRA_DAYS) + discountedRate * Math.max(0, extraDays - FULL_PRICE_EXTRA_DAYS);` |
| 2 | `BookingRepository` & `BookingService.heldDaysOfOtherBookings` (dòng 141, 298 trong `sample-agent.diff`): `bookingRepository.findByCustomerNameAndStatusNot(booking.getCustomerName(), BookingStatus.COMPLETED)` | Chỉ loại trừ đơn `COMPLETED` mà **không loại trừ đơn `CANCELLED`**, nên các đơn đã huỷ vẫn bị cộng vào hạn mức 20 ngày của khách. VD: khách `Ly Hoang Yen` có đơn `#11` (`RESERVED`, 4 ngày) và đơn `#12` (`CANCELLED`, 12 ngày). Khi gia hạn `#11` thêm `8` ngày, đúng quy tắc tổng là `4 + 8 = 12 <= 20` (hợp lệ), nhưng mã lỗi cộng thêm 12 ngày của `#12` thành `>= 24 > 20` và chặn nhầm `409`. | Thay phương thức truy vấn bằng `findByCustomerNameAndStatusIn(booking.getCustomerName(), ACTIVE_STATUSES)` (với `ACTIVE_STATUSES = List.of(BookingStatus.RESERVED, BookingStatus.ACTIVE)`), chỉ tính đơn đang giữ chỗ (`RESERVED` và `ACTIVE`). |
| 3 | `BookingService.heldDaysOfOtherBookings` (dòng 297–301) kết hợp dòng 321 trong `sample-agent.diff`: `heldDaysOfOtherBookings(booking)` không lọc bỏ chính `booking` đang gia hạn, rồi dòng 321 lại cộng thêm `lengthOf(booking.getStartDate(), newEndDate)` | Số ngày gốc của đơn đang gia hạn bị **đếm trùng 2 lần** khi kiểm tra hạn mức 20 ngày. VD: khách `Nguyen Minh Anh` có `#1` (5 ngày, `RESERVED`) và `#7` (10 ngày, `RESERVED`). Khi gia hạn `#1` thêm `5` ngày, tổng đúng là `10 + 10 = 20` (đúng hạn mức, phải cho phép), nhưng mã lỗi tính `heldDaysOfOtherBookings` = `5 + 10 = 15`, cộng thêm `lengthOf(#1 mới) = 10` thành `25 > 20` và trả lỗi `409` sai quy tắc. | Lọc loại trừ chính đơn đang gia hạn trong `heldDaysOfOtherBookings`: `.filter(other -> !other.getId().equals(booking.getId()))` trước khi cộng `lengthOf(booking.getStartDate(), newEndDate)`. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
=== git log --oneline ===
1bab080 feat: add booking checkout and monthly revenue report
ab130c3 feat: add booking extension, history logging and full-zone guard
91648d3 feat: fix customer search, add zoneType filter and booking check-in
37ea4dd docs: add project conventions, specification, and implementation plan
e224717 chore: initial starter-kit

=== git diff --stat e224717 HEAD ===
 .gitignore                                         |   1 +
 .../com/deskhub/controller/BookingController.java  |  31 ++-
 .../com/deskhub/controller/ReportController.java   |  23 ++
 .../main/java/com/deskhub/dto/CheckoutRequest.java |  18 ++
 .../java/com/deskhub/dto/ExtendBookingRequest.java |  18 ++
 .../main/java/com/deskhub/model/ExtensionLog.java  |  51 ++++
 .../com/deskhub/repository/BookingRepository.java  |   4 +
 .../deskhub/repository/ExtensionLogRepository.java |   9 +
 .../java/com/deskhub/service/BookingService.java   | 203 +++++++++++++++-
 deskhub-booking/frontend/src/App.jsx               | 262 ++++++++++++++++++++-
 deskhub-booking/frontend/src/api/bookingsApi.js    |  41 +++-
 deskhub-booking/frontend/src/styles.css            |   3 +
 docs/conventions.md                                |  35 +++
 docs/plan.md                                       |  51 ++++
 docs/spec.md                                       | 165 +++++++++++++
 submission.md                                      | (cập nhật bằng chứng & phản biện ở commit cuối)

=== npm run build (trong deskhub-booking/frontend/) ===
> deskhub-frontend@1.0.0 build
> vite build
✓ 32 modules transformed.
dist/index.html                   0.42 kB │ gzip:  0.29 kB
dist/assets/index-C7-vD_dx.css    1.14 kB │ gzip:  0.54 kB
dist/assets/index-kfVMvHs5.js   152.16 kB │ gzip: 48.75 kB
✓ built in 985ms

=== git status ===
On branch master
nothing to commit, working tree clean

Nhận xét phạm vi sửa: Mọi thay đổi đều nằm đúng trong phạm vi các mục 4.1–4.5 (Backend controller/service/dto/entity/repository, Frontend App/API/CSS, tài liệu docs/ và submission.md). Không có tệp nào bị sửa ngoài phạm vi; các tệp sample-agent.diff, database/init.sql, .env.example giữ nguyên gốc và không commit .env, build/, .gradle/, node_modules/.
```
