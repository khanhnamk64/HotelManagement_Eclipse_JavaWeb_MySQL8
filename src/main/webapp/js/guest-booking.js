/* Cong khach hang Khach san An Tram — Dung chung cho index.html, rooms.html, services.html, reviews.html
   Ket noi truc tiep Java Servlet API & MySQL 8.0 (khong dung so lieu ao).
   Tu dong nhung Modal dat phong co anh phong + Toast va dong bo trang thai dang nhap tren moi trang. */
(() => {
  const RATING_TEXT = {
    1: '1/5 — Chưa hài lòng',
    2: '2/5 — Cần cải thiện',
    3: '3/5 — Bình thường',
    4: '4/5 — Hài lòng',
    5: '5/5 — Rất hài lòng'
  };

  const isStaticPreview = window.location.protocol === 'file:'
    || (window.location.hostname === '127.0.0.1' && (window.location.pathname === '/' || window.location.pathname === '/index.html') && window.location.port !== '8080');
  const isTomcatApp = !isStaticPreview;

  const $ = id => document.getElementById(id);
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
    return formatIso(new Date(y, m - 1, d + days));
  };
  const diffNights = (inIso, outIso) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inIso) || !/^\d{4}-\d{2}-\d{2}$/.test(outIso)) return 1;
    const [y1, m1, d1] = inIso.split('-').map(Number);
    const [y2, m2, d2] = outIso.split('-').map(Number);
    const ms = Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1);
    return Math.max(1, Math.round(ms / 86400000));
  };

  const refreshIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  };

  // Toan bo du lieu tai truc tiep tu MySQL 8.0 qua /api/public/overview (khong dung so lieu ao)
  let roomTypesCache = [];
  let roomsCache = [];
  let servicesCache = [];
  let feedbacksCache = [];
  let feedbackSummary = { avgRating: 0, totalReviews: 0 };
  let activeFilter = 'all';
  let sessionState = { loggedIn: false, accountType: null, user: null };
  let availReqToken = 0;

  // =========================================================================
  // 0. TU DONG NHUNG MODAL DAT PHONG CO ANH PHONG & TOAST (TRÁNH LẶP HTML)
  // =========================================================================
  function ensureSharedShell() {
    if (!$('bookingModal')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = `
        <div id="bookingModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="bookingModalTitle">
          <div class="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div class="sticky top-0 z-10 bg-white/95 backdrop-blur px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 id="bookingModalTitle" class="text-lg font-extrabold text-slate-900">Đặt phòng tại Khách sạn An Tràm</h3>
                <p class="text-xs text-stone-500">Kiểm tra lịch trống trực tiếp &amp; lưu ngay vào hệ thống lễ tân MySQL</p>
              </div>
              <button id="closeBookingModal" type="button" class="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500" aria-label="Đóng cửa sổ đặt phòng">
                <i data-lucide="x" class="w-5 h-5"></i>
              </button>
            </div>
            <form id="bookingForm" class="p-6 space-y-5">
              <div class="rounded-2xl border border-stone-200 bg-stone-50 overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                <div class="sm:col-span-5 relative aspect-[4/3] sm:aspect-auto sm:min-h-[168px] bg-stone-200 overflow-hidden">
                  <img id="bmRoomImg" src="assets/img/photo-m61856012-960.jpg" alt="Hình ảnh phòng bạn muốn đặt" class="w-full h-full object-cover" />
                  <span id="bmRoomFloorBadge" class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-900/85 text-white text-[11px] font-bold">Đang tải...</span>
                </div>
                <div class="sm:col-span-7 p-4 flex flex-col justify-between gap-2.5">
                  <div>
                    <div class="flex items-start justify-between gap-2">
                      <h4 id="bmRoomTitle" class="font-extrabold text-base text-slate-900 leading-snug">—</h4>
                      <span id="bmRoomPriceBadge" class="shrink-0 text-xs font-extrabold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">—</span>
                    </div>
                    <p id="bmRoomSpecs" class="text-xs text-stone-500 mt-1">—</p>
                    <p id="bmRoomAmenities" class="text-xs text-stone-600 mt-1.5 line-clamp-2">—</p>
                  </div>
                  <div id="bmAvailBadge" class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-slate-200/70 text-slate-700">
                    Đang kiểm tra lịch phòng trống...
                  </div>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="sm:col-span-2">
                  <label for="bmRoom" class="block text-xs font-semibold text-stone-600 mb-1">Chọn phòng muốn đặt *</label>
                  <select id="bmRoom" name="roomId" required class="w-full text-sm font-medium rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"></select>
                </div>
                <div>
                  <label for="bmAdults" class="block text-xs font-semibold text-stone-600 mb-1">Số khách *</label>
                  <select id="bmAdults" name="adults" class="w-full text-sm font-medium rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500">
                    <option value="1">1 khách</option>
                    <option value="2" selected>2 khách</option>
                    <option value="3">3 khách</option>
                    <option value="4">4 khách</option>
                    <option value="5">5 khách</option>
                    <option value="6">6 khách</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="bmCheckIn" class="block text-xs font-semibold text-stone-600 mb-1">Ngày nhận phòng *</label>
                  <input id="bmCheckIn" name="checkIn" type="date" required class="w-full text-sm rounded-xl border border-stone-200 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500" />
                </div>
                <div>
                  <label for="bmCheckOut" class="block text-xs font-semibold text-stone-600 mb-1">Ngày trả phòng *</label>
                  <input id="bmCheckOut" name="checkOut" type="date" required class="w-full text-sm rounded-xl border border-stone-200 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500" />
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="bmName" class="block text-xs font-semibold text-stone-600 mb-1">Họ và tên người đặt *</label>
                  <input id="bmName" name="fullName" type="text" required placeholder="Nguyễn Văn A" autocomplete="name" class="w-full text-sm rounded-xl border border-stone-200 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500" />
                </div>
                <div>
                  <label for="bmPhone" class="block text-xs font-semibold text-stone-600 mb-1">Số điện thoại liên hệ *</label>
                  <input id="bmPhone" name="phone" type="tel" required placeholder="0912 345 678" autocomplete="tel" class="w-full text-sm rounded-xl border border-stone-200 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500" />
                </div>
              </div>
              <div>
                <label for="bmNotes" class="block text-xs font-semibold text-stone-600 mb-1">Ghi chú / Yêu cầu đặc biệt (không bắt buộc)</label>
                <input id="bmNotes" name="specialRequests" type="text" maxlength="255" placeholder="VD: Nhận phòng muộn sau 18h, yêu cầu thêm gối mềm, đưa đón sân bay..." class="w-full text-sm rounded-xl border border-stone-200 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </div>
              <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="text-xs text-amber-900 font-semibold">
                    Tổng tạm tính (<span id="bmNights">2</span> đêm • <span id="bmDateSummary">—</span>)
                  </div>
                  <div id="bmRateBreakdown" class="text-[11px] text-amber-800/80 mt-0.5">Chưa gồm VAT 8% · Miễn phí hủy trước 48 giờ</div>
                </div>
                <div id="bmTotal" class="text-xl font-extrabold text-slate-900">0 ₫</div>
              </div>
              <div id="bmStatusBox" class="hidden rounded-2xl px-4 py-3 text-sm leading-relaxed"></div>
              <button id="bmSubmitBtn" type="submit" class="w-full py-3 rounded-xl bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white text-sm font-bold transition flex items-center justify-center gap-2">
                <i data-lucide="check-circle-2" class="w-4 h-4"></i>
                Xác nhận đặt phòng
              </button>
            </form>
          </div>
        </div>
      `;
      document.body.appendChild(wrap.firstElementChild);
    }
    if (!$('toastContainer')) {
      const t = document.createElement('div');
      t.id = 'toastContainer';
      t.className = 'fixed bottom-4 right-4 z-50 space-y-2 pointer-events-none max-w-sm';
      document.body.appendChild(t);
    }
  }

  function showToast(msg, type = 'success') {
    const wrap = $('toastContainer');
    if (!wrap) return;
    const el = document.createElement('div');
    const cls = type === 'success' ? 'bg-slate-900 text-white' : 'bg-rose-600 text-white';
    el.className = `toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium ${cls}`;
    el.innerHTML = `<i data-lucide="${type === 'success' ? 'check-circle-2' : 'alert-circle'}" class="w-4 h-4 shrink-0 ${type === 'success' ? 'text-amber-400' : 'text-white'}"></i><span>${esc(msg)}</span>`;
    wrap.appendChild(el);
    refreshIcons();
    setTimeout(() => el.remove(), 4000);
  }

  function syncDatePair(inEl, outEl, defaultNights = 2) {
    if (!inEl || !outEl) return;
    const today = todayIso();
    inEl.min = today;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inEl.value) || inEl.value < today) {
      inEl.value = today;
    }
    const minOut = addDaysIso(inEl.value, 1);
    outEl.min = minOut;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(outEl.value) || outEl.value <= inEl.value) {
      outEl.value = addDaysIso(inEl.value, defaultNights);
    }
  }

  function roomTypeCategories(rt) {
    const code = String(rt.typeCode || '').toUpperCase();
    const cats = ['all'];
    if (code === 'STD' || code === 'SUP' || code === 'DLX') cats.push('couple');
    if (code === 'DLX' || code === 'TER') cats.push('sea');
    if (code === 'SUT' || code === 'TER' || Number(rt.maxAdults || 0) >= 4) cats.push('family');
    return cats;
  }

  function getRoomImage(room) {
    if (room && room.imageUrl) return room.imageUrl;
    const rt = roomTypesCache.find(t => Number(t.roomTypeId) === Number(room && room.roomTypeId));
    return (rt && rt.imageUrl) || 'assets/img/photo-m61856012-960.jpg';
  }

  function findFirstRoomForType(roomTypeId) {
    const targetId = Number(roomTypeId);
    return roomsCache.find(r => Number(r.roomTypeId) === targetId && r.roomStatus !== 'MAINTENANCE')
      || roomsCache.find(r => Number(r.roomTypeId) === targetId)
      || roomsCache[0];
  }

  // =========================================================================
  // 1. DONG BO DANG NHAP / DANG XUAT
  // =========================================================================
  function prefillForms(user) {
    if (!user) return;
    [['bmName', 'fullName'], ['bmPhone', 'phone'], ['fbName', 'fullName'], ['fbPhone', 'phone']].forEach(([elId, key]) => {
      const el = $(elId);
      if (el && !el.value.trim() && user[key]) {
        el.value = user[key];
      }
    });
  }

  function toggleHidden(el, shouldHide, showClass = 'inline-flex') {
    if (!el) return;
    if (shouldHide) {
      el.classList.add('hidden');
      el.classList.remove(showClass);
    } else {
      el.classList.remove('hidden');
      if (showClass) el.classList.add(showClass);
    }
  }

  function applyNavSession(payload) {
    sessionState = (payload && payload.loggedIn && payload.user)
      ? payload
      : { loggedIn: false, accountType: null, user: null };

    const loggedIn = sessionState.loggedIn;
    const navLogin = $('navLoginBtn');
    const navReg = $('navRegisterBtn');
    const navAcc = $('navAccountLink');
    const navOut = $('navLogoutBtn');
    const mLogin = $('mobileLoginBtn');
    const mReg = $('mobileRegisterBtn');
    const mAcc = $('mobileAccountLink');
    const mOut = $('mobileLogoutBtn');

    if (navLogin) navLogin.classList.toggle('sm:inline-flex', !loggedIn);
    if (navLogin) navLogin.classList.toggle('hidden', true);
    if (navReg) navReg.classList.toggle('xl:inline-flex', !loggedIn);
    if (navReg) navReg.classList.toggle('hidden', true);
    if (navAcc) navAcc.classList.toggle('sm:inline-flex', loggedIn);
    if (navAcc) navAcc.classList.toggle('hidden', true);
    if (navOut) navOut.classList.toggle('sm:inline-flex', loggedIn);
    if (navOut) navOut.classList.toggle('hidden', true);

    toggleHidden(mLogin, loggedIn, 'block');
    toggleHidden(mReg, loggedIn, 'block');
    toggleHidden(mAcc, !loggedIn, 'block');
    toggleHidden(mOut, !loggedIn, 'block');

    if (loggedIn) {
      const isStaff = sessionState.accountType === 'STAFF';
      const isAdmin = isStaff && String(sessionState.user && sessionState.user.roleCode || '').toUpperCase() === 'ADMIN';
      const label = isStaff ? (isAdmin ? 'Quản trị hệ thống' : 'Cổng Lễ tân') : 'Đơn của tôi';
      const href = isStaff ? (isAdmin ? 'admin.html' : 'reception.html') : 'lookup.html';
      if (navAcc) { navAcc.textContent = label; navAcc.href = href; }
      if (mAcc) { mAcc.textContent = label; mAcc.href = href; }
      if (!isStaff) prefillForms(sessionState.user);
    }
  }

  async function fetchJson(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: { Accept: 'application/json', ...(options.headers || {}) }
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { res, json };
  }

  async function syncNavSession() {
    try {
      const { res, json } = await fetchJson('api/customer/me');
      if (!res.ok || !json) { applyNavSession(null); return; }
      applyNavSession(json.status === 'success' ? json.data : null);
    } catch {
      applyNavSession(null);
    }
  }

  async function handleLogout() {
    const prevName = sessionState.user ? (sessionState.user.fullName || sessionState.user.username) : '';
    try {
      await fetchJson('api/customer/logout', { method: 'POST' });
      applyNavSession(null);
      ['bmName', 'bmPhone', 'fbName', 'fbPhone'].forEach(id => {
        const el = $(id);
        if (el) el.value = '';
      });
      showToast(prevName ? `Đã đăng xuất khỏi tài khoản ${prevName}.` : 'Đã đăng xuất thành công.');
    } catch {
      showToast('Không kết nối được máy chủ để đăng xuất.', 'error');
    }
  }

  // =========================================================================
  // 2. HIEN THI HANG PHONG, DICH VU VA DANH GIA THEO TUNG TRANG
  // =========================================================================
  function renderHeroRoomTypeSelect() {
    const sel = $('hsRoomType');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = `<option value="all">Tất cả hạng phòng</option>` + roomTypesCache.map(rt =>
      `<option value="${esc(rt.roomTypeId)}">${esc(rt.typeName)} (${vnd(rt.basePrice)})</option>`
    ).join('');
    if (prev && sel.querySelector(`option[value="${CSS.escape(prev)}"]`)) {
      sel.value = prev;
    }
  }

  function buildRoomTypeCardHtml(rt, showRoomPills = true) {
    const typeRooms = roomsCache.filter(r => Number(r.roomTypeId) === Number(rt.roomTypeId));
    const maxCap = Number(rt.maxAdults || 2) + Number(rt.maxChildren || 0);
    const pills = showRoomPills ? typeRooms.map(r => {
      const isMaint = r.roomStatus === 'MAINTENANCE';
      const pillCls = isMaint
        ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed line-through'
        : 'bg-stone-100 hover:bg-amber-100 hover:border-amber-300 text-slate-800 border-stone-200';
      return `<button type="button" data-book-room-id="${esc(r.roomId)}" ${isMaint ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${pillCls}" title="Đặt phòng ${esc(r.roomNumber)} (Tầng ${esc(r.floorNumber)})">P.${esc(r.roomNumber)}</button>`;
    }).join('') : '';

    return `
      <article class="room-card bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm flex flex-col">
        <div class="relative aspect-[4/3] overflow-hidden bg-stone-200">
          <img src="${esc(rt.imageUrl || 'assets/img/photo-m61856012-960.jpg')}" alt="${esc(rt.typeName)}" class="w-full h-full object-cover" loading="lazy" />
          <div class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur text-amber-200 text-[11px] font-semibold">
            ${esc(rt.typeCode)} • ${typeRooms.length || rt.totalRooms || 0} phòng
          </div>
          <div class="absolute top-3 right-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-slate-900 text-xs font-bold shadow">
            ${vnd(rt.basePrice)}/đêm
          </div>
        </div>
        <div class="p-6 flex-1 flex flex-col justify-between gap-4">
          <div class="space-y-2.5">
            <h3 class="text-xl font-extrabold text-slate-900">${esc(rt.typeName)}</h3>
            <div class="flex flex-wrap items-center gap-3 text-xs text-stone-500 font-medium">
              <span class="inline-flex items-center gap-1"><i data-lucide="maximize-2" class="w-3.5 h-3.5 text-amber-600"></i>${esc(rt.areaM2)} m²</span>
              <span class="inline-flex items-center gap-1"><i data-lucide="users" class="w-3.5 h-3.5 text-amber-600"></i>Tối đa ${maxCap} khách</span>
              <span class="inline-flex items-center gap-1"><i data-lucide="bed-double" class="w-3.5 h-3.5 text-amber-600"></i>${esc(rt.bedConfig)}</span>
            </div>
            <p class="text-sm text-stone-600 leading-relaxed">${esc(rt.description || rt.amenities || '')}</p>
            ${showRoomPills && rt.weekendPrice ? `<div class="text-xs text-stone-400">Giá cuối tuần (T6–T7): <strong class="text-stone-600">${vnd(rt.weekendPrice)}/đêm</strong></div>` : ''}
            ${pills ? `<div class="pt-1 flex flex-wrap items-center gap-1.5"><span class="text-[11px] font-semibold text-stone-400 mr-1">Chọn phòng:</span>${pills}</div>` : ''}
          </div>
          <button type="button" data-book-room-type="${esc(rt.roomTypeId)}" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white text-sm font-semibold transition flex items-center justify-center gap-2">
            <i data-lucide="image" class="w-4 h-4"></i>
            Đặt phòng này
          </button>
        </div>
      </article>
    `;
  }

  function renderRoomCards(filter = activeFilter) {
    activeFilter = filter;
    const grid = $('roomList');
    if (grid) {
      const list = filter === 'all'
        ? roomTypesCache
        : roomTypesCache.filter(rt => roomTypeCategories(rt).includes(filter));
      grid.innerHTML = list.length
        ? list.map(rt => buildRoomTypeCardHtml(rt, true)).join('')
        : '<div class="col-span-full bg-white rounded-2xl border border-stone-200 p-6 text-sm text-stone-500">Không có hạng phòng phù hợp bộ lọc này.</div>';
    }

    // Trang chu rut gon: chi hien 3 hang phong tieu bieu (STD, DLX, TER/SUT)
    const featured = $('featuredRoomList');
    if (featured && roomTypesCache.length) {
      const picked = [
        roomTypesCache.find(r => r.typeCode === 'STD'),
        roomTypesCache.find(r => r.typeCode === 'DLX'),
        roomTypesCache.find(r => r.typeCode === 'TER') || roomTypesCache.find(r => r.typeCode === 'SUT')
      ].filter(Boolean);
      const list = picked.length >= 3 ? picked : roomTypesCache.slice(0, 3);
      featured.innerHTML = list.map(rt => buildRoomTypeCardHtml(rt, false)).join('');
    }
    refreshIcons();
  }

  function serviceIcon(cat) {
    const map = {
      RESTAURANT: 'utensils',
      SPA: 'flower-2',
      TRANSPORT: 'car',
      AIRPORT_TRANSFER: 'car',
      TOUR: 'compass',
      LAUNDRY: 'shirt',
      MINIBAR: 'coffee',
      OTHER: 'sparkles'
    };
    return map[String(cat || '').toUpperCase()] || 'sparkles';
  }

  function serviceCategoryLabel(cat) {
    const map = {
      RESTAURANT: 'Nhà hàng tầng 1',
      SPA: 'Spa & Thư giãn',
      TRANSPORT: 'Di chuyển & Đưa đón',
      AIRPORT_TRANSFER: 'Đưa đón sân bay',
      TOUR: 'Tham quan Sơn Trà',
      LAUNDRY: 'Giặt ủi nhanh',
      MINIBAR: 'Đồ uống & Minibar',
      OTHER: 'Tiện ích khác'
    };
    return map[String(cat || '').toUpperCase()] || 'Dịch vụ khách sạn';
  }

  function renderServices() {
    const wrap = $('serviceList');
    if (!wrap) return;
    wrap.innerHTML = servicesCache.length
      ? servicesCache.map(s => `
          <div class="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5 hover:bg-white/10 transition flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2">
              <div class="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                <i data-lucide="${serviceIcon(s.category)}" class="w-5 h-5"></i>
              </div>
              <span class="text-[11px] font-semibold text-amber-200 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-full">${vnd(s.unitPrice)}/${esc(s.unitName || 'lượt')}</span>
            </div>
            <div>
              <h4 class="font-bold text-sm text-white">${esc(s.serviceName)}</h4>
              <p class="text-xs text-slate-400 mt-0.5">${esc(serviceCategoryLabel(s.category))}</p>
            </div>
          </div>
        `).join('')
      : '<div class="col-span-full text-sm text-slate-400">Chưa có dịch vụ nào được kích hoạt.</div>';
    refreshIcons();
  }

  function renderStarIcons(rating, sizeCls = 'w-4 h-4') {
    const score = Math.max(0, Math.min(5, Math.round(Number(rating || 0))));
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += i <= score
        ? `<i data-lucide="star" class="${sizeCls} fill-amber-400 text-amber-400"></i>`
        : `<i data-lucide="star" class="${sizeCls} text-stone-300"></i>`;
    }
    return html;
  }

  function renderFeedbacks() {
    const total = Number(feedbackSummary.totalReviews != null ? feedbackSummary.totalReviews : feedbacksCache.length);
    const hasReviews = total > 0;
    const avg = hasReviews ? Number(feedbackSummary.avgRating || 0).toFixed(1) : null;

    const badge = $('heroHotelBadge');
    if (badge) {
      badge.textContent = hasReviews
        ? `Khách sạn An Tràm • Sơn Trà, Đà Nẵng • Đánh giá ${avg}/5 (${total} lượt)`
        : 'Khách sạn An Tràm • Sơn Trà, Đà Nẵng';
    }
    const statAvg = $('statAvgRating');
    if (statAvg) statAvg.textContent = hasReviews ? `${avg}/5` : 'Chưa có';
    const statSub = $('statReviewSub');
    if (statSub) statSub.textContent = `${total} đánh giá từ khách lưu trú`;
    const homeReviewSub = $('homeReviewCardSub');
    if (homeReviewSub) {
      homeReviewSub.textContent = hasReviews
        ? `Điểm trung bình ${avg}/5 từ ${total} lượt đánh giá thật. Xem toàn bộ nhận xét hoặc gửi phản hồi mới.`
        : 'Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ trải nghiệm tại Khách sạn An Tràm.';
    }
    const avgBig = $('reviewAvgBig');
    if (avgBig) {
      avgBig.innerHTML = hasReviews
        ? `${esc(avg)}<span class="text-base font-semibold text-stone-400">/5</span>`
        : '<span class="text-xl font-extrabold text-stone-500">Chưa có</span>';
    }
    const countTxt = $('reviewCountText');
    if (countTxt) countTxt.textContent = `${total} đánh giá & phản hồi`;
    const avgStars = $('reviewAvgStars');
    if (avgStars) avgStars.innerHTML = renderStarIcons(hasReviews ? avg : 0, 'w-5 h-5');

    const listEl = $('reviewList');
    if (!listEl) return;
    if (!feedbacksCache.length) {
      listEl.innerHTML = `<div class="sm:col-span-2 bg-white rounded-2xl border border-stone-200 p-6 text-sm text-stone-500">Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ trải nghiệm tại Khách sạn An Tràm!</div>`;
      refreshIcons();
      return;
    }

    listEl.innerHTML = feedbacksCache.map(fb => {
      const dateStr = fb.createdAt ? String(fb.createdAt).slice(0, 10) : '';
      const statusBadge = fb.status === 'RESOLVED'
        ? '<span class="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">Đã ghi nhận</span>'
        : '<span class="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">Mới gửi</span>';
      return `
        <article class="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-sm flex flex-col justify-between">
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex gap-0.5">${renderStarIcons(fb.rating)}</div>
              ${statusBadge}
            </div>
            <p class="text-sm text-stone-700 leading-relaxed">“${esc(fb.comment)}”</p>
            ${fb.specialRequest ? `<div class="text-xs text-stone-500 bg-stone-50 border border-stone-200/70 rounded-xl px-3 py-2"><strong class="text-stone-700">Góp ý thêm:</strong> ${esc(fb.specialRequest)}</div>` : ''}
          </div>
          <div class="pt-2 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
            <div class="font-bold text-slate-900">${esc(fb.customerName)} <span class="font-normal text-stone-500">• ${esc(fb.channel || 'Website')}</span></div>
            ${dateStr ? `<span class="text-stone-400">${esc(dateStr)}</span>` : ''}
          </div>
        </article>
      `;
    }).join('');
    refreshIcons();
  }

  // =========================================================================
  // 3. TIM PHONG TRONG THUC TE TU THANH TIM KIEM
  // =========================================================================
  async function handleHeroSearch(e) {
    e.preventDefault();
    const ci = $('hsCheckIn').value;
    const co = $('hsCheckOut').value;
    const guests = $('hsGuests').value;
    const rtVal = $('hsRoomType').value;

    const today = todayIso();
    if (!ci || ci < today) {
      showToast(`Ngày nhận phòng không được nhỏ hơn hôm nay (${today}).`, 'error');
      return;
    }
    if (!co || co <= ci) {
      showToast('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.', 'error');
      return;
    }

    const section = $('searchResultSection');
    const titleEl = $('searchResultTitle');
    const gridEl = $('searchResultGrid');
    const btn = $('hsSubmitBtn');

    if (!isTomcatApp) {
      showToast('Hãy mở hệ thống trên Apache Tomcat để kiểm tra phòng trống thật từ MySQL.', 'error');
      return;
    }

    btn.disabled = true;
    try {
      const qs = new URLSearchParams({ checkIn: ci, checkOut: co, guests: String(guests) });
      if (rtVal && rtVal !== 'all') qs.set('roomTypeId', rtVal);

      const { res, json } = await fetchJson('api/public/search-rooms?' + qs.toString());
      if (!res.ok || !json || json.status !== 'success') {
        const msg = (json && json.message)
          || `Máy chủ Tomcat trả về lỗi HTTP ${res.status}. Hãy bấm Restart Tomcat trong Eclipse rồi tải lại trang.`;
        showToast(msg, 'error');
        return;
      }

      const items = json.data || [];
      const nights = diffNights(ci, co);
      section.classList.remove('hidden');
      titleEl.textContent = items.length
        ? `Tìm thấy ${items.length} phòng trống (${ci} → ${co} · ${nights} đêm · ${guests} khách)`
        : `Không còn phòng trống phù hợp (${ci} → ${co} · ${guests} khách)`;

      if (!items.length) {
        gridEl.innerHTML = `
          <div class="col-span-full bg-white rounded-2xl border border-amber-200 p-6 text-sm text-stone-600">
            Rất tiếc, hiện không còn phòng trống phù hợp cho lựa chọn này. Bạn hãy thử đổi ngày lưu trú hoặc chọn "Tất cả hạng phòng".
          </div>`;
      } else {
        gridEl.innerHTML = items.map(r => `
          <article class="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm flex flex-col">
            <div class="relative aspect-[16/10] bg-stone-200 overflow-hidden">
              <img src="${esc(r.imageUrl || getRoomImage(r))}" alt="Phòng ${esc(r.roomNumber)} - ${esc(r.typeName)}" class="w-full h-full object-cover" />
              <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-900/85 text-white text-xs font-bold">Phòng ${esc(r.roomNumber)} • Tầng ${esc(r.floorNumber)}</span>
              <span class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold">Còn trống</span>
            </div>
            <div class="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <div class="font-extrabold text-slate-900">${esc(r.typeName)}</div>
                <div class="text-xs text-stone-500 mt-1">${esc(r.areaM2)} m² · Tối đa ${Number(r.maxAdults || 0) + Number(r.maxChildren || 0)} khách · ${esc(r.bedConfig || '')}</div>
                <div class="mt-2 text-xs text-stone-600">
                  ${vnd(r.basePrice)}/đêm × ${esc(r.nights)} đêm = <strong class="text-slate-900 text-sm">${vnd(r.estimatedTotal)}</strong>
                </div>
              </div>
              <button type="button" data-search-book-room="${esc(r.roomId)}" data-ci="${esc(ci)}" data-co="${esc(co)}" data-guests="${esc(guests)}" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white text-xs font-bold transition">
                Chọn đặt Phòng ${esc(r.roomNumber)}
              </button>
            </div>
          </article>
        `).join('');
      }

      refreshIcons();
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
      showToast('Không kết nối được máy chủ kiểm tra phòng trống.', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  // =========================================================================
  // 4. MODAL DAT PHONG CO HINH ANH PHONG THUC TE
  // =========================================================================
  function renderBookingRoomSelect() {
    const sel = $('bmRoom');
    if (!sel) return;
    const prev = sel.value;
    const byFloor = new Map();
    roomsCache.forEach(r => {
      const f = Number(r.floorNumber || 1);
      if (!byFloor.has(f)) byFloor.set(f, []);
      byFloor.get(f).push(r);
    });
    const floors = [...byFloor.keys()].sort((a, b) => a - b);
    sel.innerHTML = floors.map(floor => {
      const opts = byFloor.get(floor).map(r => {
        const maintTag = r.roomStatus === 'MAINTENANCE' ? ' · Bảo trì' : '';
        return `<option value="${esc(r.roomId)}">Phòng ${esc(r.roomNumber)} · ${esc(r.typeName)} (${vnd(r.basePrice)}/đêm${maintTag})</option>`;
      }).join('');
      return `<optgroup label="Tầng ${floor}">${opts}</optgroup>`;
    }).join('');
    if (prev && sel.querySelector(`option[value="${CSS.escape(prev)}"]`)) {
      sel.value = prev;
    }
  }

  function updateSelectedRoomPreview() {
    const sel = $('bmRoom');
    if (!sel) return null;
    const roomId = Number(sel.value || 0);
    const room = roomsCache.find(r => Number(r.roomId) === roomId) || roomsCache[0];
    if (!room) return null;

    const imgEl = $('bmRoomImg');
    if (imgEl) {
      imgEl.src = getRoomImage(room);
      imgEl.alt = `Hình ảnh Phòng ${room.roomNumber} - ${room.typeName}`;
    }
    if ($('bmRoomFloorBadge')) $('bmRoomFloorBadge').textContent = `Phòng ${room.roomNumber} • Tầng ${room.floorNumber}`;
    if ($('bmRoomTitle')) $('bmRoomTitle').textContent = room.typeName;
    if ($('bmRoomPriceBadge')) $('bmRoomPriceBadge').textContent = `${vnd(room.basePrice)}/đêm`;
    if ($('bmRoomSpecs')) {
      const maxCap = Number(room.maxAdults || 2) + Number(room.maxChildren || 0);
      $('bmRoomSpecs').textContent = `${room.areaM2 || 0} m² · Tối đa ${maxCap} khách · ${room.bedConfig || ''}`;
    }
    if ($('bmRoomAmenities')) $('bmRoomAmenities').textContent = room.amenities || room.description || '';
    return room;
  }

  function recalcBookingTotal() {
    const room = updateSelectedRoomPreview();
    if (!room) return null;

    const ci = $('bmCheckIn').value;
    const co = $('bmCheckOut').value;
    const nights = diffNights(ci, co);
    const rate = Number(room.basePrice || 0);
    const total = nights * rate;

    $('bmNights').textContent = String(nights);
    $('bmDateSummary').textContent = (ci && co) ? `${ci} → ${co}` : '—';
    $('bmRateBreakdown').textContent = `${nights} đêm × ${vnd(rate)}/đêm · Chưa gồm VAT 8% · Miễn phí hủy trước 48h`;
    $('bmTotal').textContent = vnd(total);
    return { room, nights, rate, total, ci, co };
  }

  function setAvailBadge(state, text) {
    const el = $('bmAvailBadge');
    if (!el) return;
    const styles = {
      loading: 'bg-slate-200/70 text-slate-700',
      ok: 'bg-emerald-50 border border-emerald-200 text-emerald-800',
      warn: 'bg-amber-50 border border-amber-200 text-amber-800',
      err: 'bg-rose-50 border border-rose-200 text-rose-700'
    };
    const icon = state === 'ok' ? 'check-circle-2' : (state === 'err' ? 'x-circle' : (state === 'warn' ? 'alert-triangle' : 'loader-2'));
    el.className = `inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg ${styles[state] || styles.loading}`;
    el.innerHTML = `<i data-lucide="${icon}" class="w-3.5 h-3.5 shrink-0"></i><span>${esc(text)}</span>`;
    refreshIcons();
  }

  async function checkModalRoomAvailability() {
    const info = recalcBookingTotal();
    if (!info) return;
    const { room, ci, co } = info;
    const today = todayIso();

    if (!ci || ci < today) {
      setAvailBadge('err', `Ngày nhận phòng không được nhỏ hơn hôm nay (${today}).`);
      return;
    }
    if (!co || co <= ci) {
      setAvailBadge('err', 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.');
      return;
    }
    if (room.roomStatus === 'MAINTENANCE') {
      setAvailBadge('err', `Phòng ${room.roomNumber} hiện đang bảo trì. Vui lòng chọn phòng khác.`);
      return;
    }
    if (!isTomcatApp) {
      setAvailBadge('warn', 'Mở trang trên Apache Tomcat để kiểm tra lịch phòng thật.');
      return;
    }

    const token = ++availReqToken;
    const guests = Math.max(1, parseInt($('bmAdults').value || '2', 10) || 2);
    setAvailBadge('loading', `Đang kiểm tra lịch trống Phòng ${room.roomNumber}...`);

    try {
      const qs = new URLSearchParams({ checkIn: ci, checkOut: co, guests: String(guests) });
      const { res, json } = await fetchJson('api/public/search-rooms?' + qs.toString());
      if (token !== availReqToken) return;
      if (!res.ok || !json || json.status !== 'success') {
        setAvailBadge('err', (json && json.message)
          || `Lỗi HTTP ${res.status} từ Tomcat — hãy Restart Tomcat trong Eclipse.`);
        return;
      }

      const avail = json.data || [];
      const match = avail.find(r => Number(r.roomId) === Number(room.roomId));
      if (match) {
        setAvailBadge('ok', `Phòng ${room.roomNumber} còn trống cho ${match.nights} đêm (${ci} → ${co}).`);
        return;
      }
      const cap = Number(room.maxAdults || 0) + Number(room.maxChildren || 0);
      if (cap > 0 && guests > cap) {
        setAvailBadge('warn', `Phòng ${room.roomNumber} sức chứa tối đa ${cap} khách. Còn ${avail.length} phòng lớn hơn đang trống.`);
        return;
      }
      setAvailBadge('err', avail.length
        ? `Phòng ${room.roomNumber} đã có khách đặt ngày này. Còn ${avail.length} phòng khác trống.`
        : 'Không còn phòng trống phù hợp trong khoảng ngày này.');
    } catch {
      if (token === availReqToken) {
        setAvailBadge('warn', 'Không kết nối được máy chủ kiểm tra lịch phòng.');
      }
    }
  }

  async function openBookingModal(preRoomId = null, checkIn = null, checkOut = null, guests = null) {
    if (!roomsCache.length) {
      await syncOverview();
    }
    if (!roomsCache.length) {
      showToast('Chưa tải được danh sách phòng từ máy chủ Tomcat/MySQL.', 'error');
      return;
    }
    renderBookingRoomSelect();
    const sel = $('bmRoom');
    if (preRoomId && sel.querySelector(`option[value="${CSS.escape(String(preRoomId))}"]`)) {
      sel.value = String(preRoomId);
    } else {
      const firstOk = roomsCache.find(r => r.roomStatus !== 'MAINTENANCE') || roomsCache[0];
      if (firstOk) sel.value = String(firstOk.roomId);
    }

    const ciEl = $('bmCheckIn');
    const coEl = $('bmCheckOut');
    const hsIn = $('hsCheckIn');
    const hsOut = $('hsCheckOut');
    ciEl.value = checkIn || (hsIn && hsIn.value) || todayIso();
    coEl.value = checkOut || (hsOut && hsOut.value) || addDaysIso(ciEl.value, 2);
    syncDatePair(ciEl, coEl, 2);

    if (guests && $('bmAdults').querySelector(`option[value="${CSS.escape(String(guests))}"]`)) {
      $('bmAdults').value = String(guests);
    }

    const statusBox = $('bmStatusBox');
    if (statusBox) { statusBox.classList.add('hidden'); statusBox.innerHTML = ''; }

    if (sessionState.loggedIn && sessionState.accountType === 'CUSTOMER') {
      prefillForms(sessionState.user);
    }

    const modal = $('bookingModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';

    checkModalRoomAvailability();
  }

  function closeBookingModal() {
    const modal = $('bookingModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
  }

  async function handleBookingSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const statusBox = $('bmStatusBox');
    const submitBtn = $('bmSubmitBtn');
    const enteredPhone = $('bmPhone').value.trim();

    const info = recalcBookingTotal();
    if (!info) return;
    if (info.ci < todayIso()) {
      showToast('Ngày nhận phòng không được nhỏ hơn ngày hôm nay.', 'error');
      return;
    }
    if (info.co <= info.ci) {
      showToast('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.', 'error');
      return;
    }

    if (!isTomcatApp) {
      showToast('Hãy mở đồ án trên Apache Tomcat (localhost:8080/HotelManagementWeb) để lưu đơn vào MySQL.', 'error');
      return;
    }

    submitBtn.disabled = true;
    statusBox.className = 'rounded-2xl px-4 py-3 text-sm bg-slate-100 text-slate-700';
    statusBox.textContent = 'Đang lưu đơn đặt phòng vào hệ thống lễ tân...';

    try {
      const { res, json } = await fetchJson('api/public/book', {
        method: 'POST',
        body: new FormData(form)
      });
      if (!res.ok || !json || json.status !== 'success' || !json.data) {
        statusBox.className = 'rounded-2xl px-4 py-3 text-sm bg-rose-50 border border-rose-200 text-rose-700 font-medium';
        statusBox.textContent = (json && json.message)
          || `Lỗi HTTP ${res.status} từ Tomcat. Hãy bấm Restart Tomcat trong Eclipse rồi thử đặt lại.`;
        showToast(statusBox.textContent, 'error');
        return;
      }

      const d = json.data;
      try {
        sessionStorage.setItem('antram_last_booking', JSON.stringify({ code: d.bookingCode, phone: enteredPhone }));
      } catch { /* ignore */ }

      const qs = new URLSearchParams({ code: d.bookingCode, phone: enteredPhone }).toString();
      statusBox.className = 'rounded-2xl px-4 py-3.5 text-sm bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1.5';
      statusBox.innerHTML = `
        <div class="font-bold text-emerald-800">Đặt phòng thành công! Mã đơn: <span class="font-mono text-base">${esc(d.bookingCode)}</span></div>
        <div class="text-xs text-emerald-800">Phòng ${esc(d.roomNumber)} (${esc(d.roomTypeName)}) · ${esc(d.checkIn)} → ${esc(d.checkOut)} (${esc(d.nights)} đêm × ${vnd(d.ratePerNight)}) · Tạm tính <strong>${vnd(d.estimatedTotal)}</strong></div>
        <div><a href="lookup.html?${qs}" class="inline-flex items-center gap-1 text-xs font-bold text-slate-900 underline hover:text-amber-700">Tra cứu hoặc hủy đơn ngay →</a></div>
      `;
      showToast(`Đặt phòng thành công! Mã đơn ${d.bookingCode} — Phòng ${d.roomNumber}.`);
      $('bmNotes').value = '';
      checkModalRoomAvailability();
    } catch {
      statusBox.className = 'rounded-2xl px-4 py-3 text-sm bg-rose-50 border border-rose-200 text-rose-700 font-medium';
      statusBox.textContent = 'Không kết nối được máy chủ Tomcat để tạo đơn đặt phòng.';
      showToast(statusBox.textContent, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  }

  // =========================================================================
  // 5. DANH GIA & PHAN HOI KHACH HANG (reviews.html)
  // =========================================================================
  function setFeedbackRating(val) {
    const ratingInput = $('fbRating');
    if (!ratingInput) return;
    const score = Math.max(1, Math.min(5, Number(val || 5)));
    ratingInput.value = String(score);
    const label = $('fbRatingLabel');
    if (label) label.textContent = RATING_TEXT[score] || `${score}/5`;

    document.querySelectorAll('#fbStarPicker [data-star]').forEach(btn => {
      const s = Number(btn.dataset.star);
      const svg = btn.querySelector('svg');
      if (s <= score) {
        btn.classList.add('text-amber-400');
        btn.classList.remove('text-stone-300');
        if (svg) svg.classList.add('fill-amber-400');
      } else {
        btn.classList.remove('text-amber-400');
        btn.classList.add('text-stone-300');
        if (svg) svg.classList.remove('fill-amber-400');
      }
    });
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    const statusEl = $('fbFormStatus');
    const btn = $('fbSubmitBtn');

    if (!isTomcatApp) {
      showToast('Hãy mở trang trên Apache Tomcat để lưu đánh giá vào cơ sở dữ liệu.', 'error');
      return;
    }

    btn.disabled = true;
    statusEl.className = 'rounded-xl px-3.5 py-2.5 text-xs font-medium bg-stone-100 text-stone-600';
    statusEl.textContent = 'Đang gửi đánh giá của bạn...';

    try {
      const payload = {
        fullName: $('fbName').value.trim(),
        phone: $('fbPhone').value.trim(),
        rating: Number($('fbRating').value || 5),
        comment: $('fbComment').value.trim(),
        specialRequest: $('fbRequest').value.trim()
      };
      const { res, json } = await fetchJson('api/public/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok || !json || json.status !== 'success') {
        statusEl.className = 'rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700';
        statusEl.textContent = (json && json.message)
          || `Lỗi HTTP ${res.status} từ Tomcat. Hãy Restart Tomcat trong Eclipse rồi gửi lại.`;
        showToast(statusEl.textContent, 'error');
        return;
      }

      if (json.data) {
        if (json.data.summary) feedbackSummary = json.data.summary;
        if (Array.isArray(json.data.items)) feedbacksCache = json.data.items;
        renderFeedbacks();
      }

      $('fbComment').value = '';
      $('fbRequest').value = '';
      setFeedbackRating(5);
      statusEl.className = 'rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800';
      statusEl.textContent = json.message || 'Cảm ơn bạn đã gửi đánh giá & phản hồi!';
      showToast(statusEl.textContent);
    } catch {
      statusEl.className = 'rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700';
      statusEl.textContent = 'Không kết nối được máy chủ để gửi đánh giá.';
      showToast(statusEl.textContent, 'error');
    } finally {
      btn.disabled = false;
    }
  }

  function renderFooterRoomLinks() {
    const wrap = $('footerRoomLinks');
    if (!wrap) return;
    if (!roomsCache.length) {
      wrap.innerHTML = '<span>Chưa có dữ liệu phòng</span>';
      return;
    }
    wrap.innerHTML = roomsCache.map(r =>
      `<button type="button" data-select-room-id="${esc(r.roomId)}" class="text-left hover:text-amber-300 transition">Phòng ${esc(r.roomNumber)}</button>`
    ).join('');
  }

  function renderLiveHotelStats(configs) {
    const floors = new Set(roomsCache.map(r => r.floorNumber)).size;
    const availNow = roomsCache.filter(r => r.roomStatus === 'AVAILABLE').length;
    if ($('statTotalRooms')) $('statTotalRooms').textContent = `${roomsCache.length} phòng`;
    if ($('statRoomTypesSub')) $('statRoomTypesSub').textContent = `${roomTypesCache.length} hạng phòng trên ${floors} tầng`;
    if ($('statAvailableNow')) $('statAvailableNow').textContent = `${availNow} / ${roomsCache.length}`;
    if ($('homeServicesCardSub')) {
      $('homeServicesCardSub').textContent = `${servicesCache.length} dịch vụ đang phục vụ tại khách sạn cùng chính sách miễn phí hủy trước 48 giờ.`;
    }
    if (configs) {
      if (configs.cancellation_policy && $('policyCancelText')) {
        $('policyCancelText').textContent = `Đơn đặt phòng được lưu thẳng vào hệ thống lễ tân Khách sạn An Tràm. Chính sách hiện hành: ${configs.cancellation_policy}.`;
      }
      if (configs.checkin_time && $('cfgCheckIn')) $('cfgCheckIn').textContent = configs.checkin_time;
      if (configs.checkout_time && $('cfgCheckOut')) $('cfgCheckOut').textContent = configs.checkout_time;
      if (configs.breakfast_hours && $('cfgBreakfast')) $('cfgBreakfast').textContent = configs.breakfast_hours;
      if (configs.default_vat_percent && $('cfgVat')) $('cfgVat').textContent = `VAT ${configs.default_vat_percent}%`;
    }
  }

  function renderLoadError(msg) {
    const errHtml = `<div class="col-span-full bg-rose-50 border border-rose-200 rounded-2xl p-6 text-sm text-rose-700 font-medium">${esc(msg)}</div>`;
    if ($('roomList')) $('roomList').innerHTML = errHtml;
    if ($('featuredRoomList')) $('featuredRoomList').innerHTML = errHtml;
    if ($('serviceList')) $('serviceList').innerHTML = `<div class="col-span-full text-sm text-rose-300">${esc(msg)}</div>`;
    if ($('reviewList')) $('reviewList').innerHTML = `<div class="sm:col-span-2 bg-rose-50 border border-rose-200 rounded-2xl p-5 text-sm text-rose-700">${esc(msg)}</div>`;
  }

  // =========================================================================
  // 6. DONG BO DU LIEU THUC TU /api/public/overview (MYSQL 8.0)
  // =========================================================================
  async function syncOverview() {
    try {
      const { res, json } = await fetchJson('api/public/overview');
      if (!res.ok || !json || json.status !== 'success' || !json.data) {
        renderLoadError(`Không tải được dữ liệu thật từ máy chủ Tomcat (HTTP ${res.status}). Hãy kiểm tra Tomcat & MySQL 8.0.`);
        return;
      }

      const d = json.data;
      roomTypesCache = Array.isArray(d.roomTypes) ? d.roomTypes : [];
      roomsCache = Array.isArray(d.rooms) ? d.rooms : [];
      servicesCache = Array.isArray(d.services) ? d.services : [];
      feedbacksCache = Array.isArray(d.feedbacks) ? d.feedbacks : [];
      feedbackSummary = d.feedbackSummary || { avgRating: 0, totalReviews: feedbacksCache.length };

      renderLiveHotelStats(d.configs || {});
      renderHeroRoomTypeSelect();
      renderRoomCards(activeFilter);
      renderServices();
      renderFeedbacks();
      renderBookingRoomSelect();
      renderFooterRoomLinks();
    } catch {
      renderLoadError('Không kết nối được máy chủ Tomcat để tải dữ liệu thật từ MySQL 8.0.');
    }
  }

  // =========================================================================
  // 7. KHOI TAO SU KIEN DOM (TU DONG THICH UNG MOI TRANG CONG KHAI)
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    ensureSharedShell();
    syncDatePair($('hsCheckIn'), $('hsCheckOut'), 2);
    syncDatePair($('bmCheckIn'), $('bmCheckOut'), 2);

    refreshIcons();
    setFeedbackRating(5);

    if ($('hsCheckIn')) {
      $('hsCheckIn').addEventListener('change', () => syncDatePair($('hsCheckIn'), $('hsCheckOut'), 1));
    }
    if ($('heroSearchForm')) $('heroSearchForm').addEventListener('submit', handleHeroSearch);
    if ($('clearSearchBtn')) {
      $('clearSearchBtn').addEventListener('click', () => $('searchResultSection').classList.add('hidden'));
    }

    if ($('mobileMenuBtn') && $('mobileMenu')) {
      $('mobileMenuBtn').addEventListener('click', () => $('mobileMenu').classList.toggle('hidden'));
      document.querySelectorAll('.mobile-link').forEach(a => {
        a.addEventListener('click', () => $('mobileMenu').classList.add('hidden'));
      });
    }

    if ($('navBookBtn')) $('navBookBtn').addEventListener('click', () => openBookingModal());
    if ($('mobileBookBtn')) {
      $('mobileBookBtn').addEventListener('click', () => {
        if ($('mobileMenu')) $('mobileMenu').classList.add('hidden');
        openBookingModal();
      });
    }
    if ($('suiteBookBtn')) {
      $('suiteBookBtn').addEventListener('click', () => {
        const suiteRoom = findFirstRoomForType(4) || findFirstRoomForType(5);
        openBookingModal(suiteRoom ? suiteRoom.roomId : null);
      });
    }

    if ($('navLogoutBtn')) $('navLogoutBtn').addEventListener('click', handleLogout);
    if ($('mobileLogoutBtn')) $('mobileLogoutBtn').addEventListener('click', handleLogout);

    if ($('closeBookingModal')) $('closeBookingModal').addEventListener('click', closeBookingModal);
    if ($('bookingModal')) {
      $('bookingModal').addEventListener('click', e => {
        if (e.target === $('bookingModal')) closeBookingModal();
      });
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && $('bookingModal') && !$('bookingModal').classList.contains('hidden')) {
        closeBookingModal();
      }
    });

    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderRoomCards(btn.dataset.filter);
      });
    });

    document.body.addEventListener('click', e => {
      const exactRoomBtn = e.target.closest('[data-book-room-id], [data-select-room-id]');
      if (exactRoomBtn) {
        const rid = exactRoomBtn.dataset.bookRoomId || exactRoomBtn.dataset.selectRoomId;
        openBookingModal(rid);
        return;
      }
      const typeBtn = e.target.closest('[data-book-room-type]');
      if (typeBtn) {
        const firstRoom = findFirstRoomForType(typeBtn.dataset.bookRoomType);
        openBookingModal(firstRoom ? firstRoom.roomId : null);
        return;
      }
      const searchBookBtn = e.target.closest('[data-search-book-room]');
      if (searchBookBtn) {
        openBookingModal(
          searchBookBtn.dataset.searchBookRoom,
          searchBookBtn.dataset.ci,
          searchBookBtn.dataset.co,
          searchBookBtn.dataset.guests
        );
        return;
      }
      if (e.target.closest('[data-open-booking]')) {
        openBookingModal();
      }
    });

    if ($('bmCheckIn')) {
      $('bmCheckIn').addEventListener('change', () => {
        syncDatePair($('bmCheckIn'), $('bmCheckOut'), 1);
        checkModalRoomAvailability();
      });
    }
    ['bmRoom', 'bmCheckOut', 'bmAdults'].forEach(id => {
      if ($(id)) $(id).addEventListener('change', checkModalRoomAvailability);
    });
    if ($('bookingForm')) $('bookingForm').addEventListener('submit', handleBookingSubmit);

    document.querySelectorAll('#fbStarPicker [data-star]').forEach(btn => {
      btn.addEventListener('click', () => setFeedbackRating(btn.dataset.star));
    });
    if ($('feedbackForm')) $('feedbackForm').addEventListener('submit', handleFeedbackSubmit);

    const nav = $('navbar');
    if (nav && nav.dataset.transparent === 'true') {
      window.addEventListener('scroll', () => {
        if (window.scrollY > 40) {
          nav.classList.add('bg-slate-900/95', 'shadow-lg');
          nav.classList.remove('bg-slate-900/50');
        } else {
          nav.classList.remove('bg-slate-900/95', 'shadow-lg');
          nav.classList.add('bg-slate-900/50');
        }
      });
    }

    if (isTomcatApp) {
      syncNavSession();
      syncOverview().then(() => {
        if (window.location.hash === '#booking') openBookingModal();
      });
    } else {
      renderLoadError('Hãy mở hệ thống trên Apache Tomcat (http://localhost:8080/HotelManagementWeb/) để tải dữ liệu thật từ MySQL 8.0.');
    }

    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#booking') openBookingModal();
    });
  });
})();
