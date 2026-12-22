/* Tra cuu va huy don dat phong khong can tai khoan (Ma don + So dien thoai)
   Ket noi truc tiep GET api/public/booking-lookup va POST api/public/booking-cancel */
(() => {
  const form = document.getElementById('lookupForm');
  const codeInput = document.getElementById('l-code');
  const phoneInput = document.getElementById('l-phone');
  const codeErr = document.getElementById('l-code-err');
  const phoneErr = document.getElementById('l-phone-err');
  const statusEl = document.getElementById('lookupStatus');
  const resultEl = document.getElementById('lookupResult');
  const submitBtn = document.getElementById('lookupBtn');

  const navAuthLink = document.getElementById('navAuthLink');
  const navManageLink = document.getElementById('navManageLink');
  const navLogoutBtn = document.getElementById('navLogoutBtn');

  const isStaticPreview = window.location.protocol === 'file:'
    || (window.location.hostname === '127.0.0.1' && window.location.port !== '8080');

  let currentUser = null;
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

  function setNavAuth(user) {
    currentUser = user || null;
    if (navManageLink) navManageLink.hidden = !currentUser;
  }

  if (!isStaticPreview && navLogoutBtn) {
    fetch('api/pms/auth/me', { headers: { Accept: 'application/json' } })
      .then(r => r.ok ? r.json() : null)
      .then(json => setNavAuth(json && json.status === 'success' && json.data ? json.data : null))
      .catch(() => setNavAuth(null));
  }

  if (navLogoutBtn) {
    navLogoutBtn.addEventListener('click', async () => {
      if (isStaticPreview) {
        showNavToast('Hiện chưa có tài khoản nào đang đăng nhập.');
        return;
      }
      navLogoutBtn.disabled = true;
      const prevUser = currentUser;
      try {
        await fetch('api/pms/auth/logout', { method: 'POST', headers: { Accept: 'application/json' } });
        setNavAuth(null);
        showNavToast(prevUser
          ? `Đã đăng xuất khỏi tài khoản ${prevUser.fullName || prevUser.username}.`
          : 'Hiện chưa có tài khoản nào đang đăng nhập.');
      } catch {
        showNavToast('Không kết nối được máy chủ Tomcat để đăng xuất.');
      } finally {
        navLogoutBtn.disabled = false;
      }
    });
  }

  if (!form || !codeInput || !phoneInput || !resultEl) return;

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

  function renderBooking(b, flashMsg) {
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

    resultEl.innerHTML = `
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

  // Tu dong dien tu URL (?code=...&phone=...) hoac don vua dat trong phien
  const params = new URLSearchParams(window.location.search);
  const qCode = params.get('code');
  const qPhone = params.get('phone');
  if (qCode && qPhone) {
    codeInput.value = qCode;
    phoneInput.value = qPhone;
    runLookup(qCode, qPhone);
  } else {
    try {
      const last = JSON.parse(sessionStorage.getItem('antram_last_booking') || 'null');
      if (last && last.code && last.phone) {
        codeInput.value = last.code;
        phoneInput.value = last.phone;
      }
    } catch { /* ignore */ }
  }
})();
