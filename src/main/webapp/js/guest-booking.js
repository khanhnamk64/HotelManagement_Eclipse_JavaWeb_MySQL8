/* Progressive enhancement: ket noi trang khach hang voi Java Servlet API (MySQL 8.0)
   Hoat dong muot ca khi xem tinh va khi chay tren Apache Tomcat 10.1. */
(() => {
  const form = document.getElementById('publicBookingForm');
  const roomSelect = document.getElementById('f-room');
  const checkInEl = document.getElementById('f-checkin');
  const checkOutEl = document.getElementById('f-checkout');
  const adultsEl = document.getElementById('f-adults');
  const phoneEl = document.getElementById('f-phone');
  const availNote = document.getElementById('liveAvailNote');
  const statusEl = form ? form.querySelector('[data-form-status]') : null;

  const isStaticPreview = window.location.protocol === 'file:'
    || (window.location.hostname === '127.0.0.1' && (window.location.pathname === '/' || window.location.pathname === '/index.html') && window.location.port !== '8080');
  const isTomcatApp = !isStaticPreview;
  const vnd = n => Math.round(Number(n || 0)).toLocaleString('vi-VN') + ' ₫';

  // Chon nhanh hang phong tu cac the phong / menu
  document.querySelectorAll('[data-select-room]').forEach(el => {
    el.addEventListener('click', () => {
      if (roomSelect) {
        roomSelect.value = el.dataset.selectRoom;
        if (isTomcatApp) checkLiveAvailability();
      }
    });
  });

  // Dong bo danh sach hang phong & gia thuc tu MySQL 8.0 khi chay tren Tomcat
  async function syncOverview() {
    try {
      const res = await fetch('api/public/overview', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const json = await res.json();
      if (json.status !== 'success' || !json.data || !json.data.roomTypes) return;

      const types = json.data.roomTypes;
      if (roomSelect && types.length) {
        const prev = roomSelect.value;
        roomSelect.innerHTML = types.map(rt =>
          `<option value="${rt.roomTypeId}">${rt.typeName} (${vnd(rt.basePrice)})</option>`
        ).join('');
        if (prev) roomSelect.value = prev;
      }
      checkLiveAvailability();
    } catch {
      // Xem tinh khong co Tomcat: giu nguyen noi dung mac dinh trong HTML
    }
  }

  async function checkLiveAvailability() {
    if (!roomSelect || !checkInEl || !checkOutEl || !availNote) return;
    const inVal = checkInEl.value.trim();
    const outVal = checkOutEl.value.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inVal) || !/^\d{4}-\d{2}-\d{2}$/.test(outVal)) return;
    try {
      const qs = new URLSearchParams({
        checkIn: inVal,
        checkOut: outVal,
        roomTypeId: roomSelect.value,
        guests: adultsEl ? adultsEl.value : '2'
      });
      const res = await fetch('api/public/search-rooms?' + qs.toString(), { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const json = await res.json();
      if (json.status !== 'success') {
        availNote.textContent = json.message || 'Kiểm tra lại ngày nhận và ngày trả phòng.';
        return;
      }
      const rooms = json.data || [];
      if (rooms.length === 0) {
        availNote.textContent = 'Hạng phòng này đã hết phòng trống trong khoảng ngày đã chọn.';
      } else {
        const first = rooms[0];
        availNote.textContent = `Còn ${rooms.length} phòng trống (${first.nights} đêm · tạm tính ${vnd(first.estimatedTotal)} chưa gồm VAT).`;
      }
    } catch {
      // Static preview fallback
    }
  }

  // Khi chay truc tiep tren Tomcat: hien thi ro Ma dat phong + link sang trang Tra cuu & Huy don
  if (form && isTomcatApp) {
    form.addEventListener('submit', async e => {
      const fields = [...form.elements].filter(el => el.matches('input, select, textarea') && !/^(hidden|submit|button|reset|image)$/.test(el.type));
      if (fields.some(el => !el.checkValidity())) {
        // De assets/system.js hien thi loi tung o nhap theo dung quy chuan tro nang
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();

      const btn = form.querySelector('[type="submit"]');
      const enteredPhone = phoneEl ? phoneEl.value.trim() : '';
      if (statusEl) statusEl.textContent = 'Đang lưu đơn đặt phòng vào hệ thống lễ tân...';
      if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
      try {
        const res = await fetch('api/public/book', {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' }
        });
        const json = await res.json();
        if (!res.ok || json.status !== 'success' || !json.data) {
          if (statusEl) statusEl.textContent = (json && json.message) || form.dataset.failed;
          return;
        }
        const d = json.data;
        try {
          sessionStorage.setItem('antram_last_booking', JSON.stringify({ code: d.bookingCode, phone: enteredPhone }));
        } catch { /* ignore */ }
        form.reset();
        const qs = new URLSearchParams({ code: d.bookingCode, phone: enteredPhone }).toString();
        if (statusEl) {
          statusEl.innerHTML = `Đặt phòng thành công. Mã đơn <strong>${d.bookingCode}</strong> · Phòng ${d.roomNumber} · Tạm tính ${vnd(d.estimatedTotal)}. <a class="link" href="lookup.html?${qs}">Tra cứu hoặc hủy đơn</a>`;
        }
        checkLiveAvailability();
      } catch {
        if (statusEl) statusEl.textContent = form.dataset.failed || 'Không kết nối được máy chủ đặt phòng.';
      } finally {
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
      }
    }, true);
  }

  [roomSelect, checkInEl, checkOutEl, adultsEl].forEach(el => {
    if (el) el.addEventListener('change', () => {
      if (isTomcatApp) checkLiveAvailability();
    });
  });

  if (isTomcatApp) {
    syncOverview();
  }
})();
