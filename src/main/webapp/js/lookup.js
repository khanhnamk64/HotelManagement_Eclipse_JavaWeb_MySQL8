/* Tra cuu va huy don dat phong (ho tro ca khach chua dang nhap bang Ma don + SDT
   va khach hang da dang nhap tu dong hien thi ho so thanh vien + lich su don dat phong) */
(() => {
  const form = document.getElementById('lookupForm');
  const codeInput = document.getElementById('l-code');
  const phoneInput = document.getElementById('l-phone');
  const codeErr = document.getElementById('l-code-err');
  const phoneErr = document.getElementById('l-phone-err');
  const statusEl = document.getElementById('lookupStatus');
  const resultEl = document.getElementById('lookupResult');
  const submitBtn = document.getElementById('lookupBtn');

  const navLoginBtn = document.getElementById('navLoginBtn');
  const navRegisterBtn = document.getElementById('navRegisterBtn');
  const navAccountLink = document.getElementById('navAccountLink');
  const navLogoutBtn = document.getElementById('navLogoutBtn');

  const isStaticPreview = window.location.protocol === 'file:'
    || (window.location.hostname === '127.0.0.1' && window.location.port !== '8080');

  let sessionState = { loggedIn: false, accountType: null, user: null };
  let toastTimer = null;

  const vnd = n => Math.round(Number(n || 0)).toLocaleString('vi-VN') + ' ₫';
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const STATUS_META = {
    PENDING: { label: 'Chờ xác nhận', cls: '' },
    CONFIRMED: { label: 'Đã xác nhận', cls: 'status-tag--ok' },
    CHECKED_IN: { label: 'Đang lưu trú', cls: 'status-tag--stay' },
    CHECKED_OUT: { label: 'Đã trả phòng', cls: '' },
    CANCELLED: { label: 'Đã hủy', cls: 'status-tag--cancelled' },
    NO_SHOW: { label: 'Không nhận phòng', cls: 'status-tag--cancelled' }
  };

  const TIER_LABEL = {
    STANDARD: 'Tiêu chuẩn (Standard)',
    SILVER: 'Hạng Bạc (Silver)',
    GOLD: 'Hạng Vàng (Gold)',
    VIP_DIAMOND: 'VIP Kim Cương (Diamond)'
  };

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
      }
    }
  }

  if (navLogoutBtn) {
    navLogoutBtn.addEventListener('click', async () => {
      navLogoutBtn.disabled = true;
      const prevName = sessionState.user ? (sessionState.user.fullName || sessionState.user.username) : '';
      try {
        await fetch('api/customer/logout', { method: 'POST', headers: { Accept: 'application/json' } });
        applyNavSession(null);
        showNavToast(prevName ? `Đã đăng xuất khỏi tài khoản ${prevName}.` : 'Đã đăng xuất thành công.');
      } catch {
        showNavToast('Không kết nối được máy chủ Tomcat để đăng xuất.');
      } finally {
        navLogoutBtn.disabled = false;
      }
    });
  }

  if (!form || !codeInput || !phoneInput || !resultEl) return;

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
    resultEl.innerHTML = `<div class="lookup-alert lookup-alert--error" role="alert">${esc(msg)}</div>`;
  }

  function renderAccountHistory(customer, bookings) {
    const tier = TIER_LABEL[customer.membershipTier] || customer.membershipTier || 'Tiêu chuẩn';
    const listHtml = bookings && bookings.length
      ? `<ul class="rows">
          ${bookings.map(b => {
            const st = STATUS_META[b.status] || { label: b.status, cls: '' };
            const roomText = b.roomNumber ? `Phòng ${esc(b.roomNumber)}` : esc(b.roomTypeName);
            return `
              <li>
                <span class="rows__name">
                  <button type="button" class="sample-btn" data-open-booking="${esc(b.bookingCode)}" style="font-size:15px;">
                    ${esc(b.bookingCode)} · ${roomText} (${esc(b.roomTypeName)})
                  </button>
                  <span class="rows__sub">${esc(b.checkIn)} → ${esc(b.checkOut)} (${esc(b.nights)} đêm) · ${vnd(b.estimatedTotal)}</span>
                </span>
                <span class="status-tag ${st.cls}">${esc(st.label)}</span>
              </li>`;
          }).join('')}
        </ul>`
      : `<p class="result-card__sub">Tài khoản của bạn chưa có đơn đặt phòng nào. <a class="link" href="index.html#booking">Đặt phòng ngay</a></p>`;

    resultEl.innerHTML = `
      <article class="result-card">
        <div class="result-card__head">
          <div>
            <p class="result-card__code">${esc(customer.fullName)}</p>
            <p class="result-card__sub">@${esc(customer.username)} · ${esc(customer.phone)}${customer.email ? ` · ${esc(customer.email)}` : ''}</p>
          </div>
          <span class="status-tag status-tag--ok">${esc(tier)}</span>
        </div>
        <ul class="rows">
          <li><span class="rows__name">Điểm thành viên tích lũy</span><span class="rows__value">${Number(customer.loyaltyPoints || 0).toLocaleString('vi-VN')} điểm</span></li>
          <li><span class="rows__name">Số lần lưu trú &amp; tổng chi tiêu</span><span class="rows__value">${Number(customer.totalStays || 0)} lượt · ${vnd(customer.totalSpent || 0)}</span></li>
        </ul>
        <div style="margin-top: 4px;">
          <p class="t-label" style="margin-bottom: 12px; color: var(--ink);">Lịch sử đơn đặt phòng (${bookings ? bookings.length : 0} đơn) — bấm mã đơn để xem chi tiết / hủy</p>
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
  }

  async function loadCustomerAccountBookings() {
    try {
      const res = await fetch('api/customer/bookings', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const json = await res.json();
      if (json.status === 'success' && json.data && json.data.customer) {
        if (!phoneInput.value.trim() && json.data.customer.phone) {
          phoneInput.value = json.data.customer.phone;
        }
        renderAccountHistory(json.data.customer, json.data.bookings || []);
      }
    } catch { /* ignore */ }
  }

  function renderBooking(b, flashMsg, onBackToAccount) {
    const st = STATUS_META[b.status] || { label: b.status, cls: '' };
    const tier = TIER_LABEL[b.membershipTier] || b.membershipTier || 'Tiêu chuẩn';
    const roomLabel = b.roomNumber
      ? `Phòng ${esc(b.roomNumber)}${b.floorNumber ? ` (Tầng ${esc(b.floorNumber)})` : ''}`
      : 'Lễ tân xếp khi nhận phòng';

    const servicesHtml = (b.services && b.services.length)
      ? `<div style="margin-top: 8px;">
           <p class="t-label" style="margin-bottom: 12px; color: var(--ink);">Dịch vụ phát sinh đã ghi nhận</p>
           <ul class="rows">
             ${b.services.map(sv => `
               <li>
                 <span class="rows__name">${esc(sv.serviceName)} × ${esc(sv.quantity)}${sv.note ? `<span class="rows__sub">${esc(sv.note)}</span>` : ''}</span>
                 <span class="rows__value">${vnd(sv.lineTotal)}</span>
               </li>
             `).join('')}
           </ul>
         </div>`
      : '';

    const cancelSection = b.canCancel
      ? `<div class="cancel-box" id="cancelSection">
           <div class="btn-row" id="cancelTriggerRow">
             <button type="button" class="btn btn--secondary" id="openCancelBtn">Hủy đặt phòng miễn phí</button>
           </div>
           <div id="cancelConfirmBox" hidden style="display: none; gap: 12px;">
             <div class="field">
               <label for="cancelReason">Lý do hủy (không bắt buộc)</label>
               <input id="cancelReason" type="text" placeholder="Ví dụ: Thay đổi lịch trình công tác">
             </div>
             <div class="btn-row">
               <button type="button" class="btn btn--danger" id="confirmCancelBtn">Xác nhận hủy đơn ${esc(b.bookingCode)}</button>
               <button type="button" class="btn btn--secondary" id="abortCancelBtn">Giữ lại đơn</button>
             </div>
           </div>
         </div>`
      : '';

    const backBtnHtml = (onBackToAccount || (sessionState.loggedIn && sessionState.accountType === 'CUSTOMER'))
      ? `<p style="margin-bottom: 4px;"><button type="button" class="sample-btn" id="backToHistoryBtn">← Quay lại danh sách đơn của tài khoản</button></p>`
      : '';

    resultEl.innerHTML = `
      ${backBtnHtml}
      ${flashMsg ? `<div class="lookup-alert" role="status">${esc(flashMsg)}</div>` : ''}
      <article class="result-card">
        <div class="result-card__head">
          <div>
            <p class="result-card__code">${esc(b.bookingCode)}</p>
            <p class="result-card__sub">${esc(b.customerName)} · ${esc(b.phone)} · ${esc(tier)} (${Number(b.loyaltyPoints || 0).toLocaleString('vi-VN')} điểm)</p>
          </div>
          <span class="status-tag ${st.cls}">${esc(st.label)}</span>
        </div>

        <ul class="rows">
          <li>
            <span class="rows__name">Hạng phòng &amp; số phòng<span class="rows__sub">${esc(b.roomTypeName)}${b.areaM2 ? ` · ${esc(b.areaM2)} m²` : ''}${b.bedConfig ? ` · ${esc(b.bedConfig)}` : ''}</span></span>
            <span class="rows__value">${roomLabel}</span>
          </li>
          <li>
            <span class="rows__name">Thời gian lưu trú<span class="rows__sub">Nhận phòng từ 14:00 (${esc(b.checkIn)}) · Trả phòng trước 12:00 (${esc(b.checkOut)})</span></span>
            <span class="rows__value">${esc(b.nights)} đêm</span>
          </li>
          <li>
            <span class="rows__name">Số lượng khách<span class="rows__sub">${esc(b.adults || b.guests)} người lớn${b.children ? `, ${esc(b.children)} trẻ em` : ''}</span></span>
            <span class="rows__value">${esc(b.guests)} khách</span>
          </li>
          <li>
            <span class="rows__name">Tiền phòng tạm tính<span class="rows__sub">Đơn giá ${vnd(b.ratePerNight)}/đêm${b.promoCode ? ` · Mã ưu đãi ${esc(b.promoCode)}` : ''}</span></span>
            <span class="rows__value">${vnd(b.roomSubtotal != null ? b.roomSubtotal : b.estimatedTotal)}</span>
          </li>
          <li>
            <span class="rows__name">Tổng ước tính (chưa gồm VAT 8%)<span class="rows__sub">Đã đặt cọc: ${vnd(b.deposit)}</span></span>
            <span class="rows__value">${vnd(b.estimatedTotal)}</span>
          </li>
          ${b.specialRequests ? `<li><span class="rows__name">Ghi chú &amp; lịch sử yêu cầu<span class="rows__sub">${esc(b.specialRequests)}</span></span><span class="rows__value">Ghi chú</span></li>` : ''}
        </ul>

        ${servicesHtml}

        <div class="policy-box">
          <p>${esc(b.cancelPolicyNote || 'Chính sách: Miễn phí hủy trước 48 giờ; sau 48 giờ tính 50% tiền cọc.')}</p>
          ${cancelSection}
        </div>
      </article>
    `;

    const backBtn = document.getElementById('backToHistoryBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => loadCustomerAccountBookings());
    }

    if (b.canCancel) {
      const openBtn = document.getElementById('openCancelBtn');
      const triggerRow = document.getElementById('cancelTriggerRow');
      const confirmBox = document.getElementById('cancelConfirmBox');
      const abortBtn = document.getElementById('abortCancelBtn');
      const confirmBtn = document.getElementById('confirmCancelBtn');
      const reasonInput = document.getElementById('cancelReason');

      openBtn.addEventListener('click', () => {
        triggerRow.style.display = 'none';
        confirmBox.hidden = false;
        confirmBox.style.display = 'grid';
        reasonInput.focus();
      });

      abortBtn.addEventListener('click', () => {
        confirmBox.hidden = true;
        confirmBox.style.display = 'none';
        triggerRow.style.display = '';
      });

      confirmBtn.addEventListener('click', async () => {
        confirmBtn.disabled = true;
        statusEl.textContent = 'Đang xử lý yêu cầu hủy đơn...';
        try {
          const res = await fetch('api/public/booking-cancel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              code: b.bookingCode,
              phone: phoneInput.value.trim() || b.phone,
              reason: reasonInput.value.trim()
            })
          });
          const json = await res.json();
          if (!res.ok || json.status !== 'success') {
            statusEl.textContent = json.message || 'Không thể hủy đơn đặt phòng.';
            confirmBtn.disabled = false;
            return;
          }
          statusEl.textContent = '';
          renderBooking(json.data, json.message || 'Đã hủy đơn đặt phòng thành công.');
        } catch {
          statusEl.textContent = 'Không kết nối được máy chủ Tomcat. Vui lòng thử lại.';
          confirmBtn.disabled = false;
        }
      });
    }
  }

  async function runLookup(code, phone) {
    statusEl.textContent = 'Đang tra cứu dữ liệu từ hệ thống lễ tân...';
    if (submitBtn) submitBtn.disabled = true;
    try {
      const qs = new URLSearchParams({ code: code.trim(), phone: phone.trim() });
      const res = await fetch('api/public/booking-lookup?' + qs.toString(), { headers: { Accept: 'application/json' } });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        statusEl.textContent = '';
        renderError(json.message || 'Không tìm thấy đơn đặt phòng khớp với thông tin đã nhập.');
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
    if (!isStaticPreview) {
      try {
        const res = await fetch('api/customer/me', { headers: { Accept: 'application/json' } });
        if (res.ok) {
          const json = await res.json();
          if (json && json.status === 'success') {
            applyNavSession(json.data);
          }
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
