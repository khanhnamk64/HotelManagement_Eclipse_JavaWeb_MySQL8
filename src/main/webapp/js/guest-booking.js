/* Progressive enhancement: ket noi trang khach hang voi Java Servlet API (MySQL 8.0)
   Hoat dong muot ca khi xem tinh va khi chay tren Apache Tomcat 10.1. */
(() => {
  const form = document.getElementById('publicBookingForm');
  const roomSelect = document.getElementById('f-room');
  const checkInEl = document.getElementById('f-checkin');
  const checkOutEl = document.getElementById('f-checkout');
  const adultsEl = document.getElementById('f-adults');
  const nameEl = document.getElementById('f-name');
  const phoneEl = document.getElementById('f-phone');
  const availNote = document.getElementById('liveAvailNote');
  const statusEl = form ? form.querySelector('[data-form-status]') : null;

  const navLoginBtn = document.getElementById('navLoginBtn');
  const navRegisterBtn = document.getElementById('navRegisterBtn');
  const navAccountLink = document.getElementById('navAccountLink');
  const navLogoutBtn = document.getElementById('navLogoutBtn');

  const isStaticPreview = window.location.protocol === 'file:'
    || (window.location.hostname === '127.0.0.1' && (window.location.pathname === '/' || window.location.pathname === '/index.html') && window.location.port !== '8080');
  const isTomcatApp = !isStaticPreview;
  const vnd = n => Math.round(Number(n || 0)).toLocaleString('vi-VN') + ' ₫';
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const formatIso = d => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const todayIso = () => formatIso(new Date());
  const addDaysIso = (iso, days) => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    return formatIso(dt);
  };

  function syncDateBounds(defaultNights) {
    if (!checkInEl || !checkOutEl) return;
    const today = todayIso();
    checkInEl.min = today;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkInEl.value) || checkInEl.value < today) {
      checkInEl.value = today;
    }
    const minOut = addDaysIso(checkInEl.value, 1);
    checkOutEl.min = minOut;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkOutEl.value) || checkOutEl.value <= checkInEl.value) {
      checkOutEl.value = addDaysIso(checkInEl.value, defaultNights || 1);
    }
  }

  let roomsCache = [];
  let sessionState = { loggedIn: false, accountType: null, user: null };
  let toastTimer = null;

  function showNavToast(msg) {
    let el = document.getElementById('navAuthToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'navAuthToast';
      el.className = 'nav-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3600);
  }

  function prefillCustomerInfo(user) {
    if (!user) return;
    if (nameEl && !nameEl.value.trim() && user.fullName) {
      nameEl.value = user.fullName;
    }
    if (phoneEl && !phoneEl.value.trim() && user.phone) {
      phoneEl.value = user.phone;
    }
  }

  function applyNavSession(payload) {
    sessionState = (payload && payload.loggedIn && payload.user)
      ? payload
      : { loggedIn: false, accountType: null, user: null };

    const loggedIn = sessionState.loggedIn;
    if (navLoginBtn) navLoginBtn.hidden = loggedIn;
    if (navRegisterBtn) navRegisterBtn.hidden = loggedIn;
    if (navAccountLink) navAccountLink.hidden = !loggedIn;
    if (navLogoutBtn) navLogoutBtn.hidden = !loggedIn;

    if (loggedIn && navAccountLink) {
      if (sessionState.accountType === 'STAFF') {
        navAccountLink.textContent = 'Quản lý';
        navAccountLink.href = 'pms.html';
      } else {
        navAccountLink.textContent = 'Đơn của tôi';
        navAccountLink.href = 'lookup.html';
        prefillCustomerInfo(sessionState.user);
      }
    }
  }

  async function syncNavSession() {
    try {
      const res = await fetch('api/customer/me', { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        applyNavSession(null);
        return;
      }
      const json = await res.json();
      applyNavSession(json && json.status === 'success' ? json.data : null);
    } catch {
      applyNavSession(null);
    }
  }

  if (navLogoutBtn) {
    navLogoutBtn.addEventListener('click', async () => {
      navLogoutBtn.disabled = true;
      const prevName = sessionState.user ? (sessionState.user.fullName || sessionState.user.username) : '';
      try {
        await fetch('api/customer/logout', { method: 'POST', headers: { Accept: 'application/json' } });
        applyNavSession(null);
        if (nameEl) nameEl.value = '';
        if (phoneEl) phoneEl.value = '';
        showNavToast(prevName ? `Đã đăng xuất khỏi tài khoản ${prevName}.` : 'Đã đăng xuất thành công.');
      } catch {
        showNavToast('Không kết nối được máy chủ Tomcat để đăng xuất.');
      } finally {
        navLogoutBtn.disabled = false;
      }
    });
  }

  function selectRoomById(roomId) {
    if (!roomSelect || !roomId) return;
    roomSelect.value = String(roomId);
    if (isTomcatApp) checkLiveAvailability();
  }

  function selectFirstRoomOfType(roomTypeId) {
    if (!roomSelect || !roomTypeId) return;
    const opts = [...roomSelect.querySelectorAll('option')];
    const target = opts.find(o => o.dataset.roomTypeId === String(roomTypeId) && o.dataset.roomStatus !== 'MAINTENANCE')
      || opts.find(o => o.dataset.roomTypeId === String(roomTypeId));
    if (target) {
      roomSelect.value = target.value;
      if (isTomcatApp) checkLiveAvailability();
    }
  }

  // Chon nhanh tung phong cu the (tu 12 phong o chan trang)
  document.querySelectorAll('[data-select-room-id]').forEach(el => {
    el.addEventListener('click', () => {
      selectRoomById(el.dataset.selectRoomId);
    });
  });

  // Chon nhanh theo hang phong (tu the phong va menu)
  document.querySelectorAll('[data-select-room]').forEach(el => {
    el.addEventListener('click', () => {
      selectFirstRoomOfType(el.dataset.selectRoom);
    });
  });

  function renderRoomOptions(rooms) {
    if (!roomSelect || !rooms || !rooms.length) return;
    const prev = roomSelect.value;
    const byFloor = new Map();
    rooms.forEach(r => {
      const f = Number(r.floorNumber || 1);
      if (!byFloor.has(f)) byFloor.set(f, []);
      byFloor.get(f).push(r);
    });
    const floors = [...byFloor.keys()].sort((a, b) => a - b);
    roomSelect.innerHTML = floors.map(floor => {
      const opts = byFloor.get(floor).map(r => {
        const maintTag = r.roomStatus === 'MAINTENANCE' ? ' · Bảo trì' : '';
        return `<option value="${esc(r.roomId)}" data-room-type-id="${esc(r.roomTypeId)}" data-room-number="${esc(r.roomNumber)}" data-room-status="${esc(r.roomStatus)}">Phòng ${esc(r.roomNumber)} · ${esc(r.typeName)} (${vnd(r.basePrice)}${maintTag})</option>`;
      }).join('');
      return `<optgroup label="Tầng ${floor}">${opts}</optgroup>`;
    }).join('');
    if (prev && roomSelect.querySelector(`option[value="${CSS.escape(prev)}"]`)) {
      roomSelect.value = prev;
    }
  }

  // Dong bo danh sach du 12 phong & gia thuc tu MySQL 8.0 khi chay tren Tomcat
  async function syncOverview() {
    try {
      const res = await fetch('api/public/overview', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const json = await res.json();
      if (json.status !== 'success' || !json.data) return;

      if (Array.isArray(json.data.rooms) && json.data.rooms.length) {
        roomsCache = json.data.rooms;
        renderRoomOptions(roomsCache);
      }
      checkLiveAvailability();
    } catch {
      // Xem tinh khong co Tomcat: giu nguyen danh sach 12 phong mac dinh trong HTML
    }
  }

  async function checkLiveAvailability() {
    if (!roomSelect || !checkInEl || !checkOutEl || !availNote) return;
    const inVal = checkInEl.value.trim();
    const outVal = checkOutEl.value.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inVal) || !/^\d{4}-\d{2}-\d{2}$/.test(outVal)) return;
    const today = todayIso();
    if (inVal < today) {
      availNote.textContent = `Ngày nhận phòng không được nhỏ hơn ngày hôm nay (${today}).`;
      return;
    }
    if (outVal <= inVal) {
      availNote.textContent = 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.';
      return;
    }
    const guests = Math.max(1, parseInt(adultsEl ? adultsEl.value : '2', 10) || 2);
    const chosenId = Number(roomSelect.value || 0);
    const chosenOpt = roomSelect.selectedOptions && roomSelect.selectedOptions[0];
    const cachedRoom = roomsCache.find(r => Number(r.roomId) === chosenId) || null;
    const chosenNum = cachedRoom ? cachedRoom.roomNumber : (chosenOpt && chosenOpt.dataset.roomNumber ? chosenOpt.dataset.roomNumber : '');

    try {
      const qs = new URLSearchParams({
        checkIn: inVal,
        checkOut: outVal,
        guests: String(guests)
      });
      const res = await fetch('api/public/search-rooms?' + qs.toString(), { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        try {
          const errJson = await res.json();
          if (errJson && errJson.message) availNote.textContent = errJson.message;
        } catch { /* ignore */ }
        return;
      }
      const json = await res.json();
      if (json.status !== 'success') {
        availNote.textContent = json.message || 'Kiểm tra lại ngày nhận và ngày trả phòng.';
        return;
      }
      const availableRooms = json.data || [];
      if (cachedRoom && cachedRoom.roomStatus === 'MAINTENANCE') {
        availNote.textContent = `Phòng ${cachedRoom.roomNumber} hiện đang bảo trì. Hiện còn ${availableRooms.length} phòng khác trống trong khoảng ngày này.`;
        return;
      }
      const match = availableRooms.find(r => Number(r.roomId) === chosenId);
      if (match) {
        availNote.textContent = `Phòng ${match.roomNumber} còn trống (${match.nights} đêm · ${inVal} → ${outVal} · ${vnd(match.basePrice)}/đêm · tạm tính ${vnd(match.estimatedTotal)} chưa gồm VAT).`;
        return;
      }
      if (cachedRoom) {
        const cap = Number(cachedRoom.maxAdults || 0) + Number(cachedRoom.maxChildren || 0);
        if (cap > 0 && guests > cap) {
          availNote.textContent = `Phòng ${cachedRoom.roomNumber} sức chứa tối đa ${cap} khách. Hiện còn ${availableRooms.length} phòng khác phù hợp.`;
          return;
        }
      }
      if (availableRooms.length === 0) {
        availNote.textContent = 'Không còn phòng trống phù hợp trong khoảng ngày đã chọn.';
      } else {
        const label = chosenNum ? `Phòng ${chosenNum}` : 'Phòng đang chọn';
        availNote.textContent = `${label} đã có khách đặt trong khoảng ngày này. Hiện còn ${availableRooms.length} phòng khác còn trống.`;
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
        syncDateBounds(2);
        if (sessionState.loggedIn && sessionState.accountType === 'CUSTOMER') {
          prefillCustomerInfo(sessionState.user);
        }
        const qs = new URLSearchParams({ code: d.bookingCode, phone: enteredPhone }).toString();
        if (statusEl) {
          statusEl.innerHTML = `Đặt phòng thành công. Mã đơn <strong>${esc(d.bookingCode)}</strong> · Phòng ${esc(d.roomNumber)} (${esc(d.checkIn)} → ${esc(d.checkOut)} · ${esc(d.nights)} đêm × ${vnd(d.ratePerNight)}) · Tạm tính <strong>${vnd(d.estimatedTotal)}</strong>. <a class="link" href="lookup.html?${qs}">Tra cứu hoặc hủy đơn</a>`;
        }
        if (availNote) availNote.textContent = '';
      } catch {
        if (statusEl) statusEl.textContent = form.dataset.failed || 'Không kết nối được máy chủ đặt phòng.';
      } finally {
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
      }
    }, true);
  }

  if (checkInEl) {
    checkInEl.addEventListener('change', () => {
      syncDateBounds(1);
      if (isTomcatApp) checkLiveAvailability();
    });
  }
  [roomSelect, checkOutEl, adultsEl].forEach(el => {
    if (el) el.addEventListener('change', () => {
      if (isTomcatApp) checkLiveAvailability();
    });
  });

  syncDateBounds(2);

  if (isTomcatApp) {
    syncNavSession();
    syncOverview();
  }
})();
