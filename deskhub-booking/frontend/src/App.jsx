import { useEffect, useState } from "react";
import {
  checkInBooking,
  checkoutBooking,
  createBooking,
  extendBooking,
  fetchBookingDetail,
  fetchBookings,
  fetchHealth,
  fetchMonthlyReport,
  fetchZones,
} from "./api/bookingsApi";

const INITIAL_FORM = {
  zoneId: "1",
  customerName: "",
  startDate: "2026-12-20",
  endDate: "2026-12-21",
};

const STATUS_LABELS = {
  RESERVED: "Đã đặt",
  ACTIVE: "Đang ngồi",
  COMPLETED: "Đã trả chỗ",
  CANCELLED: "Đã huỷ",
};

const ZONE_TYPE_LABELS = {
  OPEN: "Khu mở (OPEN)",
  QUIET: "Khu yên tĩnh (QUIET)",
  PRIVATE: "Phòng riêng (PRIVATE)",
};

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} VND`;

export default function App() {
  const [today, setToday] = useState("...");
  const [zones, setZones] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({ status: "", zoneType: "", q: "" });
  const [banner, setBanner] = useState(null);
  const [extendingBooking, setExtendingBooking] = useState(null);
  const [extraDaysInput, setExtraDaysInput] = useState("1");
  const [historyDetail, setHistoryDetail] = useState(null);
  const [checkoutTarget, setCheckoutTarget] = useState(null);
  const [cardReturned, setCardReturned] = useState(true);
  const [reportMonth, setReportMonth] = useState("2026-11");
  const [monthlyReport, setMonthlyReport] = useState(null);

  async function refreshList(nextFilters = filters) {
    try {
      const [healthData, bookingsData] = await Promise.all([fetchHealth(), fetchBookings(nextFilters)]);
      setToday(healthData.today);
      setBookings(bookingsData.bookings);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
    fetchZones()
      .then((data) => setZones(data.zones))
      .catch((err) => setBanner({ type: "err", text: err.message }));
    fetchMonthlyReport("2026-11")
      .then((data) => setMonthlyReport(data))
      .catch(() => {});
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createBooking({ ...form, zoneId: Number(form.zoneId) });
      setBanner({ type: "ok", text: `Đã tạo đơn #${data.booking.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function changeFilter(field, value) {
    const next = { ...filters, [field]: value };
    setFilters(next);
    refreshList(next);
  }

  async function handleCheckIn(bookingId) {
    try {
      await checkInBooking(bookingId);
      setBanner({ type: "ok", text: `Đã check-in đơn #${bookingId}` });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleExtendSubmit(event) {
    event.preventDefault();
    if (!extendingBooking) return;
    try {
      const parsedDays = Number(extraDaysInput);
      const data = await extendBooking(extendingBooking.id, parsedDays);
      setBanner({
        type: "ok",
        text: `Đã gia hạn đơn #${extendingBooking.id} thêm ${parsedDays} ngày · Phí: ${money(data.fee)}`,
      });
      setExtendingBooking(null);
      setExtraDaysInput("1");
      setHistoryDetail({ booking: data.booking, history: data.history });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(bookingId) {
    try {
      const data = await fetchBookingDetail(bookingId);
      setHistoryDetail(data);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCheckoutSubmit(event) {
    event.preventDefault();
    if (!checkoutTarget) return;
    try {
      const data = await checkoutBooking(checkoutTarget.id, cardReturned);
      const b = data.booking;
      setBanner({
        type: "ok",
        text: `Đã trả chỗ đơn #${b.id} · Quá hạn: ${money(b.overstayFee)} · Phí thẻ: ${money(b.cardFee)} · Hoàn cọc: ${money(b.refundAmount)} · Thu thêm: ${money(b.extraCharge)}`,
      });
      setCheckoutTarget(null);
      setCardReturned(true);
      await refreshList();
      if (reportMonth) {
        fetchMonthlyReport(reportMonth)
          .then((rep) => setMonthlyReport(rep))
          .catch(() => {});
      }
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleLoadReport(event) {
    event.preventDefault();
    try {
      const data = await fetchMonthlyReport(reportMonth);
      setMonthlyReport(data);
    } catch (err) {
      setMonthlyReport(null);
      setBanner({ type: "err", text: err.message });
    }
  }

  return (
    <div>
      <h1>DeskHub</h1>
      <div className="meta">Quản lý thuê chỗ ngồi co-working · Ngày hệ thống: {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo đơn thuê chỗ</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <select value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
            {zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name} ({money(zone.dailyRate)}/ngày, {zone.seatCount} chỗ)
              </option>
            ))}
          </select>
          <input
            placeholder="Tên khách"
            value={form.customerName}
            onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          />
          <span />
          <label>
            Từ ngày <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </label>
          <label>
            Đến ngày <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </label>
          <button type="submit">Tạo đơn</button>
        </form>
      </div>

      <div className="card">
        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter("status", e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={filters.zoneType} onChange={(e) => changeFilter("zoneType", e.target.value)}>
            <option value="">Tất cả loại khu</option>
            {Object.entries(ZONE_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <input placeholder="Tìm tên khách" value={filters.q} onChange={(e) => changeFilter("q", e.target.value)} />
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Khu</th><th>Khách</th><th>Thời gian</th><th>Tiền thuê</th><th>Cọc</th><th>Trạng thái</th><th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>{booking.id}</td>
                <td>{booking.zone?.name}</td>
                <td>{booking.customerName}</td>
                <td>{booking.startDate} → {booking.endDate}</td>
                <td>{money(booking.bookingFee + booking.extensionFee)}</td>
                <td>{money(booking.deposit)}</td>
                <td>{STATUS_LABELS[booking.status] || booking.status}</td>
                <td className="actions-cell">
                  {booking.status === "RESERVED" && (
                    <button type="button" onClick={() => handleCheckIn(booking.id)}>Check-in</button>
                  )}
                  {(booking.status === "RESERVED" || booking.status === "ACTIVE") && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setExtendingBooking(booking);
                        setExtraDaysInput("1");
                      }}
                    >
                      Gia hạn
                    </button>
                  )}
                  {booking.status === "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutTarget(booking);
                        setCardReturned(true);
                      }}
                    >
                      Trả chỗ
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => handleViewHistory(booking.id)}
                  >
                    Lịch sử ({booking.extensionCount})
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {extendingBooking && (
        <div className="card">
          <h3>Gia hạn đơn #{extendingBooking.id} – {extendingBooking.customerName}</h3>
          <div className="meta">
            Khu: {extendingBooking.zone?.name} · Kỳ hiện tại: {extendingBooking.startDate} → {extendingBooking.endDate} · Đã gia hạn: {extendingBooking.extensionCount}/3 lần
          </div>
          <form className="filter-row" onSubmit={handleExtendSubmit}>
            <label>
              Số ngày thêm (1–10):{" "}
              <input
                type="number"
                min="1"
                max="10"
                step="1"
                value={extraDaysInput}
                onChange={(e) => setExtraDaysInput(e.target.value)}
              />
            </label>
            <button type="submit">Xác nhận gia hạn</button>
            <button type="button" className="secondary" onClick={() => setExtendingBooking(null)}>
              Đóng
            </button>
          </form>
        </div>
      )}

      {checkoutTarget && (
        <div className="card">
          <h3>Trả chỗ đơn #{checkoutTarget.id} – {checkoutTarget.customerName}</h3>
          <div className="meta">
            Khu: {checkoutTarget.zone?.name} · Kỳ thuê: {checkoutTarget.startDate} → {checkoutTarget.endDate} · Tiền cọc: {money(checkoutTarget.deposit)}
          </div>
          <form className="filter-row" onSubmit={handleCheckoutSubmit}>
            <select
              value={cardReturned ? "true" : "false"}
              onChange={(e) => setCardReturned(e.target.value === "true")}
            >
              <option value="true">Đã trả thẻ (phí thẻ 0 VND)</option>
              <option value="false">Mất thẻ (phí thẻ 200.000 VND)</option>
            </select>
            <button type="submit">Xác nhận trả chỗ</button>
            <button type="button" className="secondary" onClick={() => setCheckoutTarget(null)}>
              Đóng
            </button>
          </form>
        </div>
      )}

      {historyDetail && (
        <div className="card">
          <div className="section-header">
            <h3>Lịch sử gia hạn đơn #{historyDetail.booking.id} – {historyDetail.booking.customerName}</h3>
            <button type="button" className="secondary" onClick={() => setHistoryDetail(null)}>
              Đóng
            </button>
          </div>
          {historyDetail.history.length === 0 ? (
            <div className="meta">Chưa có bản ghi gia hạn nào trong hệ thống.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Lần</th><th>Ngày gia hạn</th><th>Kết thúc cũ</th><th>Kết thúc mới</th><th>Số ngày thêm</th><th>Phí gia hạn</th>
                </tr>
              </thead>
              <tbody>
                {historyDetail.history.map((item, idx) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td>{item.createdAt}</td>
                    <td>{item.oldEndDate}</td>
                    <td>{item.newEndDate}</td>
                    <td>{item.extraDays}</td>
                    <td>{money(item.fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="card">
        <h3>Báo cáo tháng theo loại khu</h3>
        <form className="filter-row" onSubmit={handleLoadReport}>
          <input
            type="month"
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
          />
          <button type="submit">Xem báo cáo</button>
        </form>
        {monthlyReport && (
          <table>
            <thead>
              <tr>
                <th>Loại khu</th><th>Số đơn hoàn tất</th><th>Doanh thu</th>
              </tr>
            </thead>
            <tbody>
              {monthlyReport.items.map((item) => (
                <tr key={item.zoneType}>
                  <td>{ZONE_TYPE_LABELS[item.zoneType] || item.zoneType}</td>
                  <td>{item.bookingCount}</td>
                  <td>{money(item.revenue)}</td>
                </tr>
              ))}
              <tr>
                <td><strong>Tổng cộng ({monthlyReport.month})</strong></td>
                <td><strong>{monthlyReport.totalBookings}</strong></td>
                <td><strong>{money(monthlyReport.totalRevenue)}</strong></td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
