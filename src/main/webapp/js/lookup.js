/* Tra cuu va huy don dat phong — Dong bo giao dien AN TRAM Hotel & Resort
   Ho tro ca khach chua dang nhap (Ma don + SDT) va khach hang da dang nhap (ho so + lich su don). */
(() => {
  const $ = id => document.getElementById(id);

  const form = $('lookupForm');
  const codeInput = $('l-code');
  const phoneInput = $('l-phone');
  const codeErr = $('l-code-err');
  const phoneErr = $('l-phone-err');
  const statusEl = $('lookupStatus');
  const resultEl = $('lookupResult');
  const submitBtn = $('lookupBtn');

  const isStaticPreview = window.location.protocol === 'file:'
    || (window.location.hostname === '127.0.0.1' && window.location.port !== '8080');

  let sessionState = { loggedIn: false, accountType: null, user: null };

  const vnd = n => Math.round(Number(n || 0)).toLocaleString('vi-VN') + ' ₫';
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const refreshIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  };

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

  const STATUS_META = {
    PENDING: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
    CONFIRMED: { label: 'Đã xác nhận', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    CHECKED_IN: { label: 'Đang lưu trú', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
    CHECKED_OUT: { label: 'Đã trả phòng', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
    CANCELLED: { label: 'Đã hủy', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    NO_SHOW: { label: 'Không nhận phòng', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
  };

  const TIER_LABEL = {
    STANDARD: 'Thành viên Standard',
    SILVER: 'Hạng Bạc (Silver)',
    GOLD: 'Hạng Vàng (Gold)',
    VIP_DIAMOND: 'VIP Kim Cương (Diamond)'
  };

  function showToast(msg, type = 'success') {
    const wrap = $('toastContainer');
    if (!wrap) return;
    const el = document.createElement('div');
    const cls = type === 'success' ? 'bg-slate-900 text-white' : 'bg-rose-600 text-white';
    el.className = `toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium ${cls}`;
    el.innerHTML = `<i data-lucide="${type === 'success' ? 'check-circle-2' : 'alert-circle'}" class="w-4 h-4 shrink-0 ${type === 'success' ? 'text-amber-400' : 'text-white'}"></i><span>${esc(msg)}</span>`;
    wrap.appendChild(el);
    refreshIcons();
    setTimeout(() => el.remove(), 3800);
  }

  function toggleHidden(el, shouldHide, showClass = 'block') {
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
    }
  }

  async function handleLogout() {
    const prevName = sessionState.user ? (sessionState.user.fullName || sessionState.user.username) : '';
    try {
      await fetchJson('api/customer/logout', { method: 'POST' });
      applyNavSession(null);
      showToast(prevName ? `Đã đăng xuất khỏi tài khoản ${prevName}.` : 'Đã đăng xuất thành công.');
    } catch {
      showToast('Không kết nối được máy chủ Tomcat để đăng xuất.', 'error');
    }
  }

  if ($('navLogoutBtn')) $('navLogoutBtn').addEventListener('click', handleLogout);
  if ($('mobileLogoutBtn')) $('mobileLogoutBtn').addEventListener('click', handleLogout);
  if ($('mobileMenuBtn')) {
    $('mobileMenuBtn').addEventListener('click', () => $('mobileMenu').classList.toggle('hidden'));
  }

  if (!form || !codeInput || !phoneInput || !resultEl) {
    refreshIcons();
    return;
  }

  function clearFieldError(input, errEl) {
    input.removeAttribute('aria-invalid');
    if (errEl) errEl.hidden = true;
  }

  function showFieldError(input, errEl, msg) {
    input.setAttribute('aria-invalid', 'true');
    if (errEl) {
      if (msg) errEl.textContent = msg;
      errEl.hidden = false;
    }
  }

  codeInput.addEventListener('input', () => clearFieldError(codeInput, codeErr));
  phoneInput.addEventListener('input', () => clearFieldError(phoneInput, phoneErr));

  function validate() {
    let ok = true;
    const code = codeInput.value.trim();
    const digits = phoneInput.value.replace(/[^0-9]/g, '');
    if (!code) {
      showFieldError(codeInput, codeErr, 'Nhập mã đặt phòng được cấp khi xác nhận.');
      ok = false;
    }
    if (digits.length < 8) {
      showFieldError(phoneInput, phoneErr, 'Nhập đúng số điện thoại đã đặt (ít nhất 8 chữ số).');
      ok = false;
    }
    return ok;
  }

  function renderError(msg) {
    resultEl.innerHTML = `
      <div class="rounded-3xl bg-rose-50 border border-rose-200 p-6 flex items-start gap-3 text-rose-800 shadow-sm" role="alert">
        <i data-lucide="alert-circle" class="w-5 h-5 text-rose-600 shrink-0 mt-0.5"></i>
        <div class="space-y-1">
          <div class="font-bold text-sm">Không tra cứu được đơn đặt phòng</div>
          <p class="text-sm text-rose-700">${esc(msg)}</p>
        </div>
      </div>`;
    refreshIcons();
  }

  function renderAccountHistory(customer, bookings) {
    const tier = TIER_LABEL[customer.membershipTier] || customer.membershipTier || 'Thành viên';
    const listHtml = bookings && bookings.length
      ? `<div class="divide-y divide-stone-200 border border-stone-200 rounded-2xl overflow-hidden">
          ${bookings.map(b => {
            const st = STATUS_META[b.status] || { label: b.status, cls: 'bg-stone-100 text-stone-700 border-stone-200' };
            const roomText = b.roomNumber ? `Phòng ${esc(b.roomNumber)}` : esc(b.roomTypeName);
            return `
              <button type="button" data-open-booking="${esc(b.bookingCode)}" class="w-full text-left px-4 py-3.5 bg-white hover:bg-amber-50/70 transition flex items-center justify-between gap-4">
                <div class="min-w-0">
                  <div class="font-bold text-sm text-slate-900 flex flex-wrap items-center gap-1.5">
                    <span class="font-mono text-amber-700">${esc(b.bookingCode)}</span>
                    <span class="text-stone-400">•</span>
                    <span>${roomText} (${esc(b.roomTypeName)})</span>
                  </div>
                  <div class="text-xs text-stone-500 mt-1">
                    ${esc(b.checkIn)} → ${esc(b.checkOut)} (${esc(b.nights)} đêm) · <strong class="text-slate-800">${vnd(b.estimatedTotal)}</strong>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full border text-[11px] font-bold shrink-0 ${st.cls}">${esc(st.label)}</span>
              </button>`;
          }).join('')}
        </div>`
      : `<div class="rounded-2xl bg-stone-50 border border-stone-200 p-5 text-sm text-stone-600">
           Tài khoản của bạn chưa có đơn đặt phòng nào.
           <a href="index.html#booking" class="font-bold text-amber-700 underline ml-1">Đặt phòng ngay →</a>
         </div>`;

    resultEl.innerHTML = `
      <article class="bg-white rounded-3xl border border-stone-200 shadow-xl p-6 sm:p-8 space-y-6">
        <div class="flex items-start justify-between gap-4 flex-wrap pb-5 border-b border-stone-200">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600">Hồ sơ thành viên</span>
            <h2 class="text-2xl font-extrabold text-slate-900 mt-1">${esc(customer.fullName)}</h2>
            <p class="text-xs text-stone-500 mt-1">@${esc(customer.username)} · ${esc(customer.phone)}${customer.email ? ` · ${esc(customer.email)}` : ''}</p>
          </div>
          <span class="px-3 py-1 rounded-full bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold">${esc(tier)}</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="p-4 rounded-2xl bg-amber-50/80 border border-amber-200">
            <div class="text-xs font-semibold text-amber-800">Điểm thành viên tích lũy</div>
            <div class="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">${Number(customer.loyaltyPoints || 0).toLocaleString('vi-VN')} <span class="text-xs font-semibold text-stone-500">điểm</span></div>
          </div>
          <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200">
            <div class="text-xs font-semibold text-stone-500">Lượt lưu trú &amp; Tổng chi tiêu</div>
            <div class="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">${Number(customer.totalStays || 0)} lượt · ${vnd(customer.totalSpent || 0)}</div>
          </div>
        </div>

        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-slate-900">Lịch sử đơn đặt phòng (${bookings ? bookings.length : 0} đơn)</h3>
            <span class="text-xs text-stone-500">Bấm mã đơn để xem chi tiết hoặc hủy</span>
          </div>
          ${listHtml}
        </div>
      </article>
    `;

    resultEl.querySelectorAll('[data-open-booking]').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.openBooking;
        const found = (bookings || []).find(item => item.bookingCode === code);
        if (found) {
          codeInput.value = found.bookingCode;
          phoneInput.value = found.phone || customer.phone || '';
          renderBooking(found, null, () => loadCustomerAccountBookings());
        }
      });
    });
    refreshIcons();
  }

  async function loadCustomerAccountBookings() {
    try {
      const { res, json } = await fetchJson('api/customer/bookings');
      if (!res.ok || !json) return;
      if (json.status === 'success' && json.data && json.data.customer) {
        if (!phoneInput.value.trim() && json.data.customer.phone) {
          phoneInput.value = json.data.customer.phone;
        }
        renderAccountHistory(json.data.customer, json.data.bookings || []);
      }
    } catch { /* ignore */ }
  }

  function renderBooking(b, flashMsg, onBackToAccount) {
    const st = STATUS_META[b.status] || { label: b.status, cls: 'bg-stone-100 text-stone-700 border-stone-200' };
    const tier = TIER_LABEL[b.membershipTier] || b.membershipTier || 'Thành viên';
    const roomLabel = b.roomNumber
      ? `Phòng ${esc(b.roomNumber)}${b.floorNumber ? ` (Tầng ${esc(b.floorNumber)})` : ''}`
      : 'Lễ tân xếp khi nhận phòng';

    const servicesHtml = (b.services && b.services.length)
      ? `<div class="space-y-2.5 pt-2">
           <h3 class="text-xs font-bold uppercase tracking-wider text-stone-500">Dịch vụ phát sinh đã ghi nhận</h3>
           <div class="divide-y divide-stone-200 rounded-2xl border border-stone-200 overflow-hidden bg-stone-50/50">
             ${b.services.map(sv => `
               <div class="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                 <div>
                   <span class="font-semibold text-slate-900">${esc(sv.serviceName)} × ${esc(sv.quantity)}</span>
                   ${sv.note ? `<div class="text-xs text-stone-500">${esc(sv.note)}</div>` : ''}
                 </div>
                 <span class="font-bold text-slate-900 tabular-nums shrink-0">${vnd(sv.lineTotal)}</span>
               </div>
             `).join('')}
           </div>
         </div>`
      : '';

    const cancelSection = b.canCancel
      ? `<div class="pt-3 border-t border-amber-200/80 space-y-3" id="cancelSection">
           <div id="cancelTriggerRow">
             <button type="button" id="openCancelBtn" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold transition">
               <i data-lucide="x-circle" class="w-4 h-4"></i>
               Hủy đặt phòng miễn phí
             </button>
           </div>
           <div id="cancelConfirmBox" hidden class="hidden space-y-3 bg-white rounded-2xl border border-rose-200 p-4">
             <div>
               <label for="cancelReason" class="block text-xs font-semibold text-stone-600 mb-1">Lý do hủy (không bắt buộc)</label>
               <input id="cancelReason" type="text" placeholder="Ví dụ: Thay đổi lịch trình công tác" class="w-full text-sm rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500" />
             </div>
             <div class="flex flex-wrap gap-2">
               <button type="button" id="confirmCancelBtn" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition">Xác nhận hủy đơn ${esc(b.bookingCode)}</button>
               <button type="button" id="abortCancelBtn" class="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-bold transition">Giữ lại đơn</button>
             </div>
           </div>
         </div>`
      : '';

    const backBtnHtml = (onBackToAccount || (sessionState.loggedIn && sessionState.accountType === 'CUSTOMER'))
      ? `<button type="button" id="backToHistoryBtn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-stone-200 shadow-sm text-xs font-bold text-slate-700 hover:bg-stone-100 transition">
           <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
           Quay lại danh sách đơn của tài khoản
         </button>`
      : '';

    resultEl.innerHTML = `
      ${backBtnHtml}
      ${flashMsg ? `<div class="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center gap-2" role="status"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600 shrink-0"></i><span>${esc(flashMsg)}</span></div>` : ''}
      <article class="bg-white rounded-3xl border border-stone-200 shadow-xl p-6 sm:p-8 space-y-6">
        <div class="flex items-start justify-between gap-4 flex-wrap pb-5 border-b border-stone-200">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600">Chi tiết đơn đặt phòng</span>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono mt-1">${esc(b.bookingCode)}</h2>
            <p class="text-xs text-stone-500 mt-1">${esc(b.customerName)} · ${esc(b.phone)} · ${esc(tier)} (${Number(b.loyaltyPoints || 0).toLocaleString('vi-VN')} điểm)</p>
          </div>
          <span class="px-3.5 py-1.5 rounded-full border text-xs font-bold ${st.cls}">${esc(st.label)}</span>
        </div>

        <div class="divide-y divide-stone-200 text-sm">
          <div class="py-3 flex items-start justify-between gap-4">
            <div>
              <div class="font-semibold text-slate-900">Hạng phòng &amp; số phòng</div>
              <div class="text-xs text-stone-500 mt-0.5">${esc(b.roomTypeName)}${b.areaM2 ? ` · ${esc(b.areaM2)} m²` : ''}${b.bedConfig ? ` · ${esc(b.bedConfig)}` : ''}</div>
            </div>
            <div class="font-bold text-slate-900 text-right shrink-0">${roomLabel}</div>
          </div>

          <div class="py-3 flex items-start justify-between gap-4">
            <div>
              <div class="font-semibold text-slate-900">Thời gian lưu trú</div>
              <div class="text-xs text-stone-500 mt-0.5">Nhận phòng từ 14:00 (${esc(b.checkIn)}) · Trả phòng trước 12:00 (${esc(b.checkOut)})</div>
            </div>
            <div class="font-bold text-slate-900 text-right shrink-0">${esc(b.nights)} đêm</div>
          </div>

          <div class="py-3 flex items-start justify-between gap-4">
            <div>
              <div class="font-semibold text-slate-900">Số lượng khách</div>
              <div class="text-xs text-stone-500 mt-0.5">${esc(b.adults || b.guests)} người lớn${b.children ? `, ${esc(b.children)} trẻ em` : ''}</div>
            </div>
            <div class="font-bold text-slate-900 text-right shrink-0">${esc(b.guests)} khách</div>
          </div>

          <div class="py-3 flex items-start justify-between gap-4">
            <div>
              <div class="font-semibold text-slate-900">Tiền phòng tạm tính</div>
              <div class="text-xs text-stone-500 mt-0.5">Đơn giá ${vnd(b.ratePerNight)}/đêm</div>
            </div>
            <div class="font-bold text-slate-900 text-right tabular-nums shrink-0">${vnd(b.roomSubtotal != null ? b.roomSubtotal : b.estimatedTotal)}</div>
          </div>

          <div class="py-3.5 flex items-start justify-between gap-4">
            <div>
              <div class="font-bold text-slate-900">Tổng ước tính (chưa gồm VAT 8%)</div>
              <div class="text-xs text-stone-500 mt-0.5">Đã đặt cọc: ${vnd(b.deposit)}</div>
            </div>
            <div class="text-lg font-extrabold text-amber-700 text-right tabular-nums shrink-0">${vnd(b.estimatedTotal)}</div>
          </div>

          ${b.specialRequests ? `
          <div class="py-3 flex items-start justify-between gap-4">
            <div>
              <div class="font-semibold text-slate-900">Ghi chú &amp; yêu cầu</div>
              <div class="text-xs text-stone-600 mt-0.5">${esc(b.specialRequests)}</div>
            </div>
            <span class="text-xs font-semibold text-stone-400 shrink-0">Ghi chú</span>
          </div>` : ''}
        </div>

        ${servicesHtml}

        <div class="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 space-y-3 text-xs text-amber-950">
          <div class="flex items-start gap-2">
            <i data-lucide="info" class="w-4 h-4 text-amber-700 shrink-0 mt-0.5"></i>
            <p class="leading-relaxed">${esc(b.cancelPolicyNote || 'Chính sách: Miễn phí hủy trước 48 giờ; sau 48 giờ tính 50% tiền cọc.')}</p>
          </div>
          ${cancelSection}
        </div>
      </article>
    `;

    const backBtn = $('backToHistoryBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => loadCustomerAccountBookings());
    }

    if (b.canCancel) {
      const openBtn = $('openCancelBtn');
      const triggerRow = $('cancelTriggerRow');
      const confirmBox = $('cancelConfirmBox');
      const abortBtn = $('abortCancelBtn');
      const confirmBtn = $('confirmCancelBtn');
      const reasonInput = $('cancelReason');

      openBtn.addEventListener('click', () => {
        triggerRow.classList.add('hidden');
        confirmBox.hidden = false;
        confirmBox.classList.remove('hidden');
        reasonInput.focus();
      });

      abortBtn.addEventListener('click', () => {
        confirmBox.hidden = true;
        confirmBox.classList.add('hidden');
        triggerRow.classList.remove('hidden');
      });

      confirmBtn.addEventListener('click', async () => {
        confirmBtn.disabled = true;
        statusEl.textContent = 'Đang xử lý yêu cầu hủy đơn...';
        try {
          const { res, json } = await fetchJson('api/public/booking-cancel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: b.bookingCode,
              phone: phoneInput.value.trim() || b.phone,
              reason: reasonInput.value.trim()
            })
          });
          if (!res.ok || !json || json.status !== 'success') {
            const msg = (json && json.message) || `Lỗi HTTP ${res.status} — không thể hủy đơn đặt phòng.`;
            statusEl.textContent = msg;
            showToast(msg, 'error');
            confirmBtn.disabled = false;
            return;
          }
          statusEl.textContent = '';
          const okMsg = json.message || 'Đã hủy đơn đặt phòng thành công.';
          showToast(okMsg);
          renderBooking(json.data, okMsg);
        } catch {
          statusEl.textContent = 'Không kết nối được máy chủ Tomcat. Vui lòng thử lại.';
          showToast(statusEl.textContent, 'error');
          confirmBtn.disabled = false;
        }
      });
    }
    refreshIcons();
  }

  async function runLookup(code, phone) {
    statusEl.textContent = 'Đang tra cứu dữ liệu từ hệ thống lễ tân...';
    if (submitBtn) submitBtn.disabled = true;
    try {
      const qs = new URLSearchParams({ code: code.trim(), phone: phone.trim() });
      const { res, json } = await fetchJson('api/public/booking-lookup?' + qs.toString());
      if (!res.ok || !json || json.status !== 'success') {
        statusEl.textContent = '';
        renderError((json && json.message) || (res.status >= 400
          ? `Lỗi HTTP ${res.status} từ Tomcat — không tìm thấy đơn đặt phòng hoặc hãy Restart Tomcat.`
          : 'Không tìm thấy đơn đặt phòng khớp với thông tin đã nhập.'));
        return;
      }
      statusEl.textContent = '';
      renderBooking(json.data);
    } catch {
      statusEl.textContent = '';
      renderError('Không kết nối được máy chủ Apache Tomcat. Hãy mở trang này qua http://localhost:8080/HotelManagementWeb/lookup.html.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) return;
    runLookup(codeInput.value, phoneInput.value);
  });

  document.querySelectorAll('[data-sample-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      codeInput.value = btn.dataset.sampleCode || '';
      phoneInput.value = btn.dataset.samplePhone || '';
      clearFieldError(codeInput, codeErr);
      clearFieldError(phoneInput, phoneErr);
      runLookup(codeInput.value, phoneInput.value);
    });
  });

  const params = new URLSearchParams(window.location.search);
  const qCode = params.get('code');
  const qPhone = params.get('phone');

  async function initPage() {
    refreshIcons();
    if (!isStaticPreview) {
      try {
        const { res, json } = await fetchJson('api/customer/me');
        if (res.ok && json && json.status === 'success') {
          applyNavSession(json.data);
        }
      } catch {
        applyNavSession(null);
      }
    }

    if (qCode && qPhone) {
      codeInput.value = qCode;
      phoneInput.value = qPhone;
      runLookup(qCode, qPhone);
    } else if (sessionState.loggedIn && sessionState.accountType === 'CUSTOMER') {
      loadCustomerAccountBookings();
    } else {
      try {
        const last = JSON.parse(sessionStorage.getItem('antram_last_booking') || 'null');
        if (last && last.code && last.phone) {
          codeInput.value = last.code;
          phoneInput.value = last.phone;
        }
      } catch { /* ignore */ }
    }
  }

  initPage();
})();
