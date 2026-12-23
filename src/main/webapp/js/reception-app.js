/* ============================================================================
   Khach san An Tram — Bo dieu khien Cong Le tan (chi danh cho RECEPTIONIST)
   ============================================================================ */
(() => {
  const ICONS = {
    calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="1"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
    key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14a4.5 4.5 0 0 1 5 4.5V20"/></svg>',
    tray: '<svg viewBox="0 0 24 24"><path d="M3 16h18M5 16a7 7 0 0 1 14 0M12 6v3M10 6h4"/></svg>',
    receipt: '<svg viewBox="0 0 24 24"><path d="M5 3h14v18l-2.5-1.8L14 21l-2-1.8L10 21l-2.5-1.8L5 21V3zM8 8h8M8 12h8M8 16h5"/></svg>'
  };

  const MODULES = [
    { id: 'reservation', group: 'Lễ tân & Lưu trú', icon: 'calendar', title: 'Đặt phòng', sub: 'Tìm phòng trống theo ngày, đặt phòng đa kênh và quản lý tiền cọc.' },
    { id: 'frontdesk', group: 'Lễ tân & Lưu trú', icon: 'key', title: 'Lễ tân (Front Desk)', sub: 'Nhận phòng, trả phòng xuất hóa đơn VAT, đổi phòng, gia hạn và khách ở cùng.' },
    { id: 'rooms', group: 'Lễ tân & Lưu trú', icon: 'grid', title: 'Phòng & Sơ đồ tầng', sub: 'Trạng thái từng phòng theo 4 tầng và danh mục 5 hạng phòng.' },
    { id: 'crm', group: 'Khách hàng & Hóa đơn', icon: 'users', title: 'Khách hàng (CRM)', sub: 'Hồ sơ khách, hạng thành viên, điểm tích lũy và phản hồi.' },
    { id: 'services', group: 'Khách hàng & Hóa đơn', icon: 'tray', title: 'Dịch vụ phát sinh', sub: 'Ghi nhận nhà hàng, giặt ủi, spa, đưa đón sân bay vào đơn phòng.' },
    { id: 'billing', group: 'Khách hàng & Hóa đơn', icon: 'receipt', title: 'Thanh toán & Hóa đơn', sub: 'Danh sách hóa đơn GTGT 8%, xác nhận thu tiền và in phiếu thanh toán.' }
  ];

  const STATUS_LABELS = {
    AVAILABLE: ['Trống', 'ok'],
    OCCUPIED: ['Có khách', 'info'],
    RESERVED: ['Đã giữ', 'warn'],
    CLEANING: ['Đang dọn', 'warn'],
    MAINTENANCE: ['Bảo trì', 'danger'],
    CLEAN: ['Đã dọn', 'ok'],
    INSPECTED: ['Đã kiểm', 'ok'],
    DIRTY: ['Cần dọn', 'danger'],
    CONFIRMED: ['Đã xác nhận', 'warn'],
    CHECKED_IN: ['Đang lưu trú', 'info'],
    CHECKED_OUT: ['Đã trả phòng', 'ok'],
    CANCELLED: ['Đã hủy', 'neutral'],
    NO_SHOW: ['Không đến', 'danger'],
    PAID: ['Đã thanh toán', 'ok'],
    PARTIALLY_PAID: ['Thu một phần', 'warn'],
    UNPAID: ['Chưa thu', 'danger'],
    PENDING: ['Chờ xử lý', 'warn'],
    IN_PROGRESS: ['Đang làm', 'info'],
    COMPLETED: ['Hoàn tất', 'ok']
  };

  const CHANNEL_LABELS = {
    DIRECT: 'Trực tiếp',
    PHONE: 'Điện thoại',
    WEBSITE: 'Website',
    BOOKING_COM: 'Booking.com',
    AGODA: 'Agoda',
    TRAVELOKA: 'Traveloka',
    EXPEDIA: 'Expedia'
  };

  const METHOD_LABELS = {
    CASH: 'Tiền mặt',
    CREDIT_CARD: 'Thẻ (POS)',
    BANK_TRANSFER: 'Chuyển khoản',
    MIXED: 'Kết hợp',
    OTA_PREPAID: 'OTA trả trước'
  };

  let currentUser = null;
  let permissions = {};
  let pmsState = null;
  let activeTab = 'reservation';
  let floorFilter = 'ALL';
  let statusFilter = 'ALL';
  let resStatusFilter = 'ALL';
  let searchResults = null;

  const $ = id => document.getElementById(id);

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function vnd(n) {
    return Math.round(Number(n || 0)).toLocaleString('vi-VN') + ' ₫';
  }

  function badge(code) {
    const pair = STATUS_LABELS[code] || [code, 'neutral'];
    return `<span class="p-badge p-badge--${pair[1]}">${esc(pair[0])}</span>`;
  }

  function canAccess(modId) {
    if (permissions.all) return true;
    return Boolean(permissions[modId]);
  }

  function toast(message, isError = false) {
    const stack = $('toastStack');
    const el = document.createElement('div');
    el.className = 'p-toast' + (isError ? ' p-toast--error' : '');
    el.innerHTML = `<span>${esc(message)}</span><button type="button" aria-label="Đóng">×</button>`;
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }

  function openModal(title, html) {
    $('modalHeading').textContent = title;
    $('modalContent').innerHTML = html;
    $('pmsModal').classList.add('is-open');
  }

  function closeModal() {
    $('pmsModal').classList.remove('is-open');
  }

  async function apiGet(url) {
    const res = await fetch(url);
    if (res.status === 401) {
      location.href = 'login.html';
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    const json = await res.json();
    if (!res.ok || json.status !== 'success') {
      throw new Error(json.message || 'Không thể tải dữ liệu.');
    }
    return json.data;
  }

  async function apiPost(url, payload) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    });
    if (res.status === 401) {
      location.href = 'login.html';
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    const json = await res.json();
    if (!res.ok || json.status !== 'success') {
      throw new Error(json.message || 'Thao tác không thành công.');
    }
    return json;
  }

  async function reloadState(keepTab = true) {
    pmsState = await apiGet('api/pms/state');
    renderKpiStrip();
    if (!keepTab || !canAccess(activeTab)) {
      const first = MODULES.find(m => canAccess(m.id));
      activeTab = first ? first.id : 'reservation';
    }
    renderNav();
    renderWorkspace();
  }

  function renderNav() {
    const nav = $('pmsNav');
    let html = '';
    let lastGroup = '';
    for (const m of MODULES) {
      if (m.group !== lastGroup) {
        html += `<div class="pms-nav__group">${esc(m.group)}</div>`;
        lastGroup = m.group;
      }
      const allowed = canAccess(m.id);
      html += `<button type="button" class="pms-nav__btn ${activeTab === m.id ? 'is-active' : ''}" data-tab="${m.id}" ${allowed ? '' : 'disabled title="Vai trò hiện tại không có quyền phân hệ này"'}>
        ${ICONS[m.icon]}<span>${esc(m.title)}</span>
      </button>`;
    }
    nav.innerHTML = html;
    nav.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        activeTab = btn.dataset.tab;
        $('pmsSidebar').classList.remove('is-open');
        renderNav();
        renderWorkspace();
      });
    });
  }

  function renderKpiStrip() {
    const k = pmsState.kpi || {};
    $('kpiOcc').textContent = (k.occupancyRatePct || 0) + '%';
    $('kpiOccSub').textContent = `${k.occupiedRooms || 0} / ${k.totalRooms || 0} phòng có khách`;
    $('kpiAdr').textContent = vnd(k.adrVnd);
    $('kpiRevpar').textContent = vnd(k.revparVnd);
    $('kpiBookings').textContent = `${k.activeStays || 0} / ${k.upcomingBookings || 0}`;
    $('kpiHk').textContent = `${k.cleaningRooms || 0} / ${k.maintenanceRooms || 0}`;
    $('kpiRev').textContent = vnd(k.totalRevenueVnd);
    $('topAvailCount').textContent = k.availableRooms || 0;
  }

  function renderWorkspace() {
    const mod = MODULES.find(m => m.id === activeTab) || MODULES[0];
    $('modTitle').textContent = mod.title;
    $('modSub').textContent = mod.sub;

    const ws = $('workspace');
    switch (activeTab) {
      case 'reservation': ws.innerHTML = viewReservation(); wireReservation(); break;
      case 'frontdesk': ws.innerHTML = viewFrontDesk(); wireFrontDesk(); break;
      case 'rooms': ws.innerHTML = viewRooms(); wireRooms(); break;
      case 'crm': ws.innerHTML = viewCrm(); wireCrm(); break;
      case 'services': ws.innerHTML = viewServices(); wireServices(); break;
      case 'billing': ws.innerHTML = viewBilling(); wireBilling(); break;
    }
  }

  // =========================================================================
  // 1. QUAN LY DAT PHONG
  // =========================================================================
  function viewReservation() {
    const today = new Date().toISOString().slice(0, 10);
    const plus2 = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const list = pmsState.reservations.filter(r => resStatusFilter === 'ALL' || r.status === resStatusFilter);

    return `
      <div class="p-grid-2">
        <section class="p-card">
          <div class="p-card__head">
            <div><h2>Tra cứu phòng trống theo ngày</h2><p>Kiểm tra trực tiếp lịch phòng trong MySQL 8.0, tự động loại phòng trùng lịch.</p></div>
          </div>
          <form id="pmsSearchForm" class="p-form">
            <div class="p-field"><label for="sIn">Ngày nhận phòng</label><input id="sIn" type="date" value="${today}" required></div>
            <div class="p-field"><label for="sOut">Ngày trả phòng</label><input id="sOut" type="date" value="${plus2}" required></div>
            <div class="p-field"><label for="sType">Hạng phòng</label>
              <select id="sType"><option value="">Tất cả hạng phòng</option>
                ${pmsState.roomTypes.map(rt => `<option value="${rt.roomTypeId}">${esc(rt.typeName)} (${vnd(rt.basePrice)})</option>`).join('')}
              </select>
            </div>
            <div class="p-field"><label for="sGuests">Số khách</label><input id="sGuests" type="number" min="1" max="8" value="2"></div>
            <div class="p-field p-field--full"><button class="p-btn p-btn--primary" type="submit">Kiểm tra phòng trống</button></div>
          </form>
          <div id="pmsSearchOutput">${renderSearchResultHtml()}</div>
        </section>

        <section class="p-card">
          <div class="p-card__head">
            <div><h2>Tạo đơn đặt phòng mới</h2><p>Hỗ trợ đặt trực tiếp, điện thoại, OTA và đặt đoàn công tác.</p></div>
          </div>
          <form id="createResForm" class="p-form">
            <div class="p-field">
              <label for="rCust">Khách hàng</label>
              <select id="rCust" required>
                ${pmsState.customers.map(c => `<option value="${c.customerId}">${esc(c.custCode)} — ${esc(c.fullName)} (${esc(c.phone)})</option>`).join('')}
              </select>
            </div>
            <div class="p-field">
              <label for="rChannel">Kênh đặt phòng</label>
              <select id="rChannel">
                <option value="DIRECT">Trực tiếp tại quầy</option>
                <option value="PHONE">Điện thoại</option>
                <option value="WEBSITE">Website khách sạn</option>
                <option value="BOOKING_COM">Booking.com</option>
                <option value="AGODA">Agoda</option>
                <option value="TRAVELOKA">Traveloka</option>
              </select>
            </div>
            <div class="p-field">
              <label for="rType">Hạng phòng</label>
              <select id="rType" required>
                ${pmsState.roomTypes.map(rt => `<option value="${rt.roomTypeId}">${esc(rt.typeName)} — ${vnd(rt.basePrice)}/đêm</option>`).join('')}
              </select>
            </div>
            <div class="p-field">
              <label for="rRoom">Gán phòng cụ thể (tùy chọn)</label>
              <select id="rRoom"><option value="">Gán khi khách nhận phòng</option>
                ${pmsState.rooms.filter(rm => rm.roomStatus !== 'MAINTENANCE').map(rm => `<option value="${rm.roomId}">Phòng ${esc(rm.roomNumber)} (${esc(rm.typeName)})</option>`).join('')}
              </select>
            </div>
            <div class="p-field"><label for="rIn">Ngày nhận phòng</label><input id="rIn" type="date" value="${today}" required></div>
            <div class="p-field"><label for="rOut">Ngày trả phòng</label><input id="rOut" type="date" value="${plus2}" required></div>
            <div class="p-field"><label for="rDeposit">Tiền đặt cọc (₫)</label><input id="rDeposit" type="number" min="0" step="50000" value="500000"></div>
            <div class="p-field"><label for="rNotes">Ghi chú / Yêu cầu đặc biệt</label><input id="rNotes" type="text" placeholder="Nhận phòng muộn, xuất VAT công ty..."></div>
            <div class="p-field p-field--full"><button class="p-btn p-btn--primary" type="submit">Lưu đơn đặt phòng</button></div>
          </form>
        </section>
      </div>

      <section class="p-card">
        <div class="p-card__head">
          <div><h2>Danh sách đơn đặt phòng (${list.length})</h2><p>Dữ liệu trực tiếp từ bảng <code>reservations</code> trong MySQL 8.0.</p></div>
          <div class="filter-row">
            ${['ALL', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'].map(st =>
              `<button type="button" class="chip-btn ${resStatusFilter === st ? 'is-active' : ''}" data-res-filter="${st}">${st === 'ALL' ? 'Tất cả' : (STATUS_LABELS[st] ? STATUS_LABELS[st][0] : st)}</button>`
            ).join('')}
          </div>
        </div>
        <div class="p-table-wrap">
          <table class="p-table">
            <thead>
              <tr>
                <th>Mã đơn</th><th>Khách hàng</th><th>Phòng / Hạng</th><th>Kênh</th>
                <th>Lưu trú</th><th class="num">Tiền phòng</th><th class="num">Đặt cọc</th>
                <th>Trạng thái</th><th class="num">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(r => `
                <tr>
                  <td><strong>${esc(r.bookingCode)}</strong></td>
                  <td>${esc(r.customerName)}<div style="font-size:12px;color:var(--muted)">${esc(r.customerPhone)}</div></td>
                  <td>${r.roomNumber ? '<strong>Phòng ' + esc(r.roomNumber) + '</strong>' : 'Chưa gán'}<div style="font-size:12px;color:var(--muted)">${esc(r.typeName)}</div></td>
                  <td>${esc(CHANNEL_LABELS[r.channel] || r.channel)}</td>
                  <td>${esc(r.checkIn)} → ${esc(r.checkOut)}<div style="font-size:12px;color:var(--muted)">${r.nights} đêm</div></td>
                  <td class="num">${vnd(r.roomTotal)}</td>
                  <td class="num">${vnd(r.deposit)}</td>
                  <td>${badge(r.status)}</td>
                  <td class="num">
                    ${r.status === 'CONFIRMED' ? `<button type="button" class="p-btn p-btn--danger p-btn--sm" data-cancel-res="${r.reservationId}">Hủy đơn</button>` : '—'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderSearchResultHtml() {
    if (!searchResults) return '<p style="font-size:13px;color:var(--muted);">Chọn ngày nhận/trả phòng và nhấn Kiểm tra phòng trống.</p>';
    if (!searchResults.length) return '<p style="font-size:14px;color:var(--danger);">Không còn phòng trống nào trong khoảng ngày đã chọn.</p>';
    return `<div class="p-table-wrap"><table class="p-table">
      <thead><tr><th>Phòng</th><th>Hạng phòng</th><th class="num">Đơn giá / đêm</th><th class="num">Tạm tính</th></tr></thead>
      <tbody>${searchResults.map(r => `<tr>
        <td><strong>${esc(r.roomNumber)}</strong> (Tầng ${r.floorNumber})</td>
        <td>${esc(r.typeName)} · ${r.areaM2} m²</td>
        <td class="num">${vnd(r.basePrice)}</td>
        <td class="num"><strong>${vnd(r.estimatedTotal)}</strong> (${r.nights} đêm)</td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  function wireReservation() {
    $('pmsSearchForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const qs = new URLSearchParams({
          checkIn: $('sIn').value,
          checkOut: $('sOut').value,
          roomTypeId: $('sType').value,
          guests: $('sGuests').value
        });
        searchResults = await apiGet('api/pms/search-rooms?' + qs.toString());
        $('pmsSearchOutput').innerHTML = renderSearchResultHtml();
      } catch (err) {
        toast(err.message, true);
      }
    });

    $('createResForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiPost('api/pms/reservations/create', {
          customerId: $('rCust').value,
          roomTypeId: $('rType').value,
          roomId: $('rRoom').value || null,
          channel: $('rChannel').value,
          checkIn: $('rIn').value,
          checkOut: $('rOut').value,
          deposit: $('rDeposit').value,
          specialRequests: $('rNotes').value
        });
        toast(res.message);
        await reloadState();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.querySelectorAll('[data-res-filter]').forEach(b => b.addEventListener('click', () => {
      resStatusFilter = b.dataset.resFilter;
      renderWorkspace();
    }));

    document.querySelectorAll('[data-cancel-res]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Xác nhận hủy đơn đặt phòng này?')) return;
      try {
        const res = await apiPost('api/pms/reservations/cancel', { reservationId: b.dataset.cancelRes });
        toast(res.message);
        await reloadState();
      } catch (err) {
        toast(err.message, true);
      }
    }));
  }

  // =========================================================================
  // 2. LE TAN (FRONT DESK)
  // =========================================================================
  function viewFrontDesk() {
    const arrivals = pmsState.reservations.filter(r => r.status === 'CONFIRMED');
    const inHouse = pmsState.reservations.filter(r => r.status === 'CHECKED_IN');
    const availRooms = pmsState.rooms.filter(r => r.roomStatus === 'AVAILABLE' || r.roomStatus === 'RESERVED');

    return `
      <section class="p-card">
        <div class="p-card__head">
          <div><h2>Khách chờ nhận phòng — Check-in (${arrivals.length})</h2><p>Gán phòng và chuyển trạng thái phòng sang Đang có khách trong một giao dịch.</p></div>
        </div>
        ${arrivals.length === 0 ? '<p style="color:var(--muted);">Hiện không có đơn chờ nhận phòng.</p>' : `
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Hạng phòng</th><th>Ngày lưu trú</th><th>Phòng dự kiến</th><th class="num">Thao tác</th></tr></thead>
          <tbody>${arrivals.map(r => `
            <tr>
              <td><strong>${esc(r.bookingCode)}</strong></td>
              <td>${esc(r.customerName)}<div style="font-size:12px;color:var(--muted)">${esc(r.specialRequests || '')}</div></td>
              <td>${esc(r.typeName)}</td>
              <td>${esc(r.checkIn)} → ${esc(r.checkOut)}</td>
              <td>
                <select data-ci-room="${r.reservationId}" style="min-height:32px;padding:4px 8px;border:1px solid var(--line-strong);">
                  ${availRooms.map(rm => `<option value="${rm.roomId}" ${Number(r.roomId) === rm.roomId ? 'selected' : ''}>Phòng ${esc(rm.roomNumber)} (${esc(rm.typeCode)})</option>`).join('')}
                </select>
              </td>
              <td class="num"><button type="button" class="p-btn p-btn--primary p-btn--sm" data-checkin="${r.reservationId}">Nhận phòng</button></td>
            </tr>
          `).join('')}</tbody>
        </table></div>`}
      </section>

      <section class="p-card">
        <div class="p-card__head">
          <div><h2>Khách đang lưu trú — In-house (${inHouse.length})</h2><p>Trả phòng &amp; lập hóa đơn VAT, đổi phòng hoặc gia hạn ngày trả.</p></div>
        </div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Phòng</th><th>Mã đơn</th><th>Khách hàng</th><th>Lưu trú</th><th class="num">Tiền phòng</th><th class="num">Dịch vụ</th><th class="num">Thao tác</th></tr></thead>
          <tbody>${inHouse.map(r => `
            <tr>
              <td><strong>${esc(r.roomNumber || '—')}</strong></td>
              <td>${esc(r.bookingCode)}</td>
              <td>${esc(r.customerName)}</td>
              <td>${esc(r.checkIn)} → ${esc(r.checkOut)} (${r.nights} đêm)</td>
              <td class="num">${vnd(r.roomTotal)}</td>
              <td class="num">${vnd(r.serviceTotal)}</td>
              <td class="num" style="white-space:nowrap;">
                <button type="button" class="p-btn p-btn--primary p-btn--sm" data-open-checkout="${r.reservationId}">Trả phòng</button>
                <button type="button" class="p-btn p-btn--secondary p-btn--sm" data-open-change="${r.reservationId}">Đổi phòng</button>
                <button type="button" class="p-btn p-btn--secondary p-btn--sm" data-open-extend="${r.reservationId}">Gia hạn</button>
              </td>
            </tr>
          `).join('')}</tbody>
        </table></div>
      </section>

      <section class="p-card">
        <div class="p-card__head">
          <div><h2>Khách lưu trú khai báo tạm trú (${pmsState.stayGuests.length})</h2><p>Ghi nhận giấy tờ tùy thân của khách chính và khách ở cùng phòng.</p></div>
        </div>
        <form id="addStayGuestForm" class="p-form p-form--4">
          <div class="p-field"><label for="sgRes">Phòng đang ở</label>
            <select id="sgRes" required>${inHouse.map(r => `<option value="${r.reservationId}">Phòng ${esc(r.roomNumber)} — ${esc(r.bookingCode)}</option>`).join('')}</select>
          </div>
          <div class="p-field"><label for="sgName">Họ tên khách đi cùng</label><input id="sgName" type="text" required placeholder="Nguyễn Văn A"></div>
          <div class="p-field"><label for="sgCard">CCCD / Hộ chiếu</label><input id="sgCard" type="text" required placeholder="048095001234"></div>
          <div class="p-field"><label for="sgNat">Quốc tịch</label><input id="sgNat" type="text" value="Việt Nam"></div>
          <div class="p-field p-field--full"><button type="submit" class="p-btn p-btn--secondary p-btn--sm">Thêm khách ở cùng</button></div>
        </form>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Phòng</th><th>Mã đơn</th><th>Họ tên</th><th>CCCD / Hộ chiếu</th><th>Quốc tịch</th><th>Vai trò</th></tr></thead>
          <tbody>${pmsState.stayGuests.map(g => `
            <tr>
              <td><strong>${esc(g.roomNumber)}</strong></td>
              <td>${esc(g.bookingCode)}</td>
              <td>${esc(g.fullName)}</td>
              <td>${esc(g.idCard)}</td>
              <td>${esc(g.nationality)}</td>
              <td>${g.isPrimary ? '<span class="p-badge p-badge--info">Khách chính</span>' : '<span class="p-badge p-badge--neutral">Ở cùng</span>'}</td>
            </tr>
          `).join('')}</tbody>
        </table></div>
      </section>
    `;
  }

  function wireFrontDesk() {
    document.querySelectorAll('[data-checkin]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.checkin;
      const sel = document.querySelector(`[data-ci-room="${id}"]`);
      try {
        const res = await apiPost('api/pms/frontdesk/checkin', { reservationId: id, roomId: sel.value });
        toast(res.message);
        await reloadState();
      } catch (err) { toast(err.message, true); }
    }));

    document.querySelectorAll('[data-open-checkout]').forEach(btn => btn.addEventListener('click', () => {
      const r = pmsState.reservations.find(x => String(x.reservationId) === btn.dataset.openCheckout);
      if (!r) return;
      openModal(`Trả phòng & Lập hóa đơn — Phòng ${r.roomNumber}`, `
        <div style="background:var(--surface);padding:14px;display:grid;gap:4px;font-size:14px;">
          <div><strong>${esc(r.bookingCode)}</strong> · ${esc(r.customerName)}</div>
          <div>Tiền phòng (${r.nights} đêm): <strong>${vnd(r.roomTotal)}</strong> · Dịch vụ phát sinh: <strong>${vnd(r.serviceTotal)}</strong> · Đã đặt cọc: <strong>${vnd(r.deposit)}</strong></div>
          <div style="color:var(--muted);">Hệ thống tự cộng VAT 8%, khấu trừ cọc, tạo phiếu dọn phòng và cộng điểm thành viên.</div>
        </div>
        <form id="checkoutForm" class="p-form">
          <div class="p-field"><label for="coMethod">Phương thức thanh toán</label>
            <select id="coMethod">
              <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
              <option value="CREDIT_CARD">Thẻ tín dụng (POS)</option>
              <option value="CASH">Tiền mặt</option>
              <option value="MIXED">Kết hợp</option>
            </select>
          </div>
          <div class="p-field"><label for="coDisc">Giảm giá thêm (₫)</label><input id="coDisc" type="number" min="0" step="50000" value="0"></div>
          <div class="p-field"><label for="coComp">Tên công ty xuất VAT (nếu có)</label><input id="coComp" type="text"></div>
          <div class="p-field"><label for="coTax">Mã số thuế (nếu có)</label><input id="coTax" type="text"></div>
          <div class="p-field p-field--full"><button class="p-btn p-btn--primary" type="submit">Xác nhận trả phòng &amp; Xuất hóa đơn</button></div>
        </form>
      `);
      $('checkoutForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await apiPost('api/pms/frontdesk/checkout', {
            reservationId: r.reservationId,
            paymentMethod: $('coMethod').value,
            discount: $('coDisc').value,
            vatCompany: $('coComp').value,
            vatTaxCode: $('coTax').value
          });
          closeModal();
          toast(res.message);
          await reloadState();
          const newInv = pmsState.invoices.find(i => i.invoiceCode === res.data.invoiceCode);
          if (newInv) showInvoiceModal(newInv);
        } catch (err) { toast(err.message, true); }
      });
    }));

    document.querySelectorAll('[data-open-change]').forEach(btn => btn.addEventListener('click', () => {
      const r = pmsState.reservations.find(x => String(x.reservationId) === btn.dataset.openChange);
      const avail = pmsState.rooms.filter(rm => rm.roomStatus === 'AVAILABLE');
      openModal(`Đổi phòng cho đơn ${r.bookingCode}`, `
        <form id="changeRoomForm" class="p-form p-form--1">
          <div class="p-field"><label for="chNewRoom">Chọn phòng trống mới (hiện tại: phòng ${esc(r.roomNumber)})</label>
            <select id="chNewRoom" required>${avail.map(rm => `<option value="${rm.roomId}">Phòng ${esc(rm.roomNumber)} — ${esc(rm.typeName)}</option>`).join('')}</select>
          </div>
          <button class="p-btn p-btn--primary" type="submit">Xác nhận đổi phòng</button>
        </form>
      `);
      $('changeRoomForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await apiPost('api/pms/frontdesk/change-room', { reservationId: r.reservationId, newRoomId: $('chNewRoom').value });
          closeModal(); toast(res.message); await reloadState();
        } catch (err) { toast(err.message, true); }
      });
    }));

    document.querySelectorAll('[data-open-extend]').forEach(btn => btn.addEventListener('click', () => {
      const r = pmsState.reservations.find(x => String(x.reservationId) === btn.dataset.openExtend);
      openModal(`Gia hạn lưu trú — ${r.bookingCode}`, `
        <form id="extendForm" class="p-form p-form--1">
          <div class="p-field"><label for="exDate">Ngày trả phòng mới (hiện tại: ${esc(r.checkOut)})</label>
            <input id="exDate" type="date" value="${esc(r.checkOut)}" required>
          </div>
          <button class="p-btn p-btn--primary" type="submit">Lưu ngày trả phòng mới</button>
        </form>
      `);
      $('extendForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await apiPost('api/pms/frontdesk/extend', { reservationId: r.reservationId, newCheckOut: $('exDate').value });
          closeModal(); toast(res.message); await reloadState();
        } catch (err) { toast(err.message, true); }
      });
    }));

    const sgForm = $('addStayGuestForm');
    if (sgForm) {
      sgForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await apiPost('api/pms/frontdesk/stay-guests/add', {
            reservationId: $('sgRes').value,
            fullName: $('sgName').value,
            idCard: $('sgCard').value,
            nationality: $('sgNat').value
          });
          toast(res.message); await reloadState();
        } catch (err) { toast(err.message, true); }
      });
    }
  }

  // =========================================================================
  // 3. PHONG & SO DO TANG
  // =========================================================================
  function viewRooms() {
    const rooms = pmsState.rooms.filter(r =>
      (floorFilter === 'ALL' || String(r.floorNumber) === floorFilter) &&
      (statusFilter === 'ALL' || r.roomStatus === statusFilter)
    );
    return `
      <section class="p-card">
        <div class="p-card__head">
          <div><h2>Sơ đồ phòng 4 tầng (${rooms.length} / ${pmsState.rooms.length})</h2><p>Nhấp vào nút trạng thái để cập nhật trực tiếp xuống bảng <code>rooms</code>.</p></div>
          <div class="filter-row">
            ${['ALL', '1', '2', '3', '4'].map(f => `<button type="button" class="chip-btn ${floorFilter === f ? 'is-active' : ''}" data-floor="${f}">${f === 'ALL' ? 'Tất cả tầng' : 'Tầng ' + f}</button>`).join('')}
          </div>
        </div>
        <div class="filter-row">
          ${['ALL', 'AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING', 'MAINTENANCE'].map(st =>
            `<button type="button" class="chip-btn ${statusFilter === st ? 'is-active' : ''}" data-rm-st="${st}">${st === 'ALL' ? 'Mọi trạng thái' : STATUS_LABELS[st][0]}</button>`
          ).join('')}
        </div>
        <div class="p-grid-4">
          ${rooms.map(rm => `
            <article class="room-tile" data-status="${esc(rm.roomStatus)}">
              <div class="room-tile__top">
                <span class="room-tile__num">Phòng ${esc(rm.roomNumber)}</span>
                ${badge(rm.roomStatus)}
              </div>
              <div class="room-tile__meta">${esc(rm.typeName)} · Tầng ${rm.floorNumber} · ${rm.areaM2} m²</div>
              <div class="room-tile__meta">${vnd(rm.basePrice)}/đêm · Vệ sinh: <strong>${esc(STATUS_LABELS[rm.cleanStatus]?.[0] || rm.cleanStatus)}</strong></div>
              <div class="room-tile__meta">${esc(rm.notes || '—')}</div>
              <div class="room-tile__actions">
                ${rm.roomStatus !== 'AVAILABLE' && rm.roomStatus !== 'OCCUPIED' ? `<button type="button" class="p-btn p-btn--secondary p-btn--sm" data-set-room="${rm.roomId}:AVAILABLE:INSPECTED">Mở trống</button>` : ''}
                ${rm.roomStatus !== 'CLEANING' && rm.roomStatus !== 'OCCUPIED' ? `<button type="button" class="p-btn p-btn--secondary p-btn--sm" data-set-room="${rm.roomId}:CLEANING:DIRTY">Chuyển dọn</button>` : ''}
                ${rm.roomStatus !== 'MAINTENANCE' && rm.roomStatus !== 'OCCUPIED' ? `<button type="button" class="p-btn p-btn--danger p-btn--sm" data-set-room="${rm.roomId}:MAINTENANCE:DIRTY">Bảo trì</button>` : ''}
              </div>
            </article>
          `).join('')}
        </div>
      </section>

      <section class="p-card">
        <div class="p-card__head"><div><h2>Danh mục 5 hạng phòng Khách sạn An Tràm</h2></div></div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Mã</th><th>Tên hạng phòng</th><th>Cấu hình giường</th><th class="num">Diện tích</th><th class="num">Giá thường</th><th class="num">Cuối tuần</th><th>Tiện nghi</th></tr></thead>
          <tbody>${pmsState.roomTypes.map(rt => `
            <tr>
              <td><strong>${esc(rt.typeCode)}</strong></td>
              <td>${esc(rt.typeName)}</td>
              <td>${esc(rt.bedConfig)}</td>
              <td class="num">${rt.areaM2} m²</td>
              <td class="num">${vnd(rt.basePrice)}</td>
              <td class="num">${vnd(rt.weekendPrice)}</td>
              <td style="font-size:13px;color:var(--muted);">${esc(rt.amenities)}</td>
            </tr>
          `).join('')}</tbody>
        </table></div>
      </section>
    `;
  }

  function wireRooms() {
    document.querySelectorAll('[data-floor]').forEach(b => b.addEventListener('click', () => { floorFilter = b.dataset.floor; renderWorkspace(); }));
    document.querySelectorAll('[data-rm-st]').forEach(b => b.addEventListener('click', () => { statusFilter = b.dataset.rmSt; renderWorkspace(); }));
    document.querySelectorAll('[data-set-room]').forEach(b => b.addEventListener('click', async () => {
      const [roomId, roomStatus, cleanStatus] = b.dataset.setRoom.split(':');
      try {
        const res = await apiPost('api/pms/rooms/status', { roomId, roomStatus, cleanStatus, notes: 'Cập nhật từ sơ đồ phòng' });
        toast(res.message); await reloadState();
      } catch (err) { toast(err.message, true); }
    }));
  }

  // =========================================================================
  // 4. KHACH HANG (CRM)
  // =========================================================================
  function viewCrm() {
    return `
      <section class="p-card">
        <div class="p-card__head"><div><h2>Thêm hồ sơ khách hàng</h2></div></div>
        <form id="custCreateForm" class="p-form p-form--3">
          <div class="p-field"><label for="cName">Họ tên / Tên đơn vị</label><input id="cName" type="text" required></div>
          <div class="p-field"><label for="cCard">CCCD / Hộ chiếu / MST</label><input id="cCard" type="text" required></div>
          <div class="p-field"><label for="cPhone">Số điện thoại</label><input id="cPhone" type="text" required></div>
          <div class="p-field"><label for="cEmail">Email</label><input id="cEmail" type="email"></div>
          <div class="p-field"><label for="cTier">Hạng thành viên</label>
            <select id="cTier"><option value="STANDARD">Standard</option><option value="SILVER">Silver</option><option value="GOLD">Gold</option><option value="VIP_DIAMOND">VIP Diamond</option></select>
          </div>
          <div class="p-field"><label for="cPref">Ghi chú sở thích</label><input id="cPref" type="text" placeholder="Tầng cao, gối mềm..."></div>
          <div class="p-field p-field--full"><button class="p-btn p-btn--primary" type="submit">Lưu hồ sơ khách hàng</button></div>
        </form>
      </section>

      <section class="p-card">
        <div class="p-card__head"><div><h2>Danh bạ khách hàng (${pmsState.customers.length})</h2></div></div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Mã KH</th><th>Họ tên</th><th>Liên hệ</th><th>Hạng</th><th class="num">Lần lưu trú</th><th class="num">Điểm</th><th class="num">Tổng chi tiêu</th><th>Ghi chú sở thích</th></tr></thead>
          <tbody>${pmsState.customers.map(c => `
            <tr>
              <td><strong>${esc(c.custCode)}</strong></td>
              <td>${esc(c.fullName)}<div style="font-size:12px;color:var(--muted)">${esc(c.idCard)}</div></td>
              <td>${esc(c.phone)}<div style="font-size:12px;color:var(--muted)">${esc(c.email || '—')}</div></td>
              <td><span class="p-badge p-badge--neutral">${esc(c.tier)}</span></td>
              <td class="num">${c.stays}</td>
              <td class="num">${c.points}</td>
              <td class="num">${vnd(c.totalSpent)}</td>
              <td style="font-size:13px;color:var(--muted);">${esc(c.preferences || '—')}</td>
            </tr>
          `).join('')}</tbody>
        </table></div>
      </section>

      <section class="p-card">
        <div class="p-card__head">
          <div>
            <h2>Đánh giá &amp; Phản hồi khách hàng (${(pmsState.feedbacks || []).length})</h2>
            <p>Phản hồi gửi từ trang chủ Website và khách lưu trú. Lễ tân xác nhận xử lý ngay tại đây.</p>
          </div>
        </div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Khách hàng</th><th>Đánh giá</th><th>Kênh</th><th>Nội dung &amp; Góp ý</th><th>Thời gian</th><th>Trạng thái</th><th class="num">Thao tác</th></tr></thead>
          <tbody>${(pmsState.feedbacks || []).map(f => {
            const stars = '★'.repeat(Math.max(1, Math.min(5, Number(f.rating || 5)))) + '☆'.repeat(5 - Math.max(1, Math.min(5, Number(f.rating || 5))));
            const isResolved = f.status === 'RESOLVED';
            const nextStatus = isResolved ? 'PENDING' : 'RESOLVED';
            return `
              <tr>
                <td><strong>${esc(f.customerName)}</strong></td>
                <td style="white-space:nowrap;color:#b45309;font-weight:700;">${stars} <span style="color:var(--muted);font-weight:500;">(${f.rating}/5)</span></td>
                <td><span class="p-badge p-badge--neutral">${esc(f.channel || 'Website')}</span></td>
                <td>
                  <div>${esc(f.comment || '—')}</div>
                  ${f.specialRequest ? `<div style="font-size:12px;color:var(--muted);margin-top:4px;">Yêu cầu thêm: ${esc(f.specialRequest)}</div>` : ''}
                </td>
                <td style="font-size:12px;color:var(--muted);white-space:nowrap;">${esc(f.createdAt || '—')}</td>
                <td><span class="p-badge ${isResolved ? 'p-badge--ok' : 'p-badge--warn'}">${isResolved ? 'Đã xử lý' : 'Chờ xử lý'}</span></td>
                <td class="num">
                  <button class="p-btn p-btn--sm ${isResolved ? '' : 'p-btn--primary'}" data-fb-id="${f.feedbackId}" data-fb-next="${nextStatus}">
                    ${isResolved ? 'Mở lại' : 'Đánh dấu đã xử lý'}
                  </button>
                </td>
              </tr>
            `;
          }).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--muted);">Chưa có đánh giá nào.</td></tr>'}</tbody>
        </table></div>
      </section>
    `;
  }

  function wireCrm() {
    $('custCreateForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiPost('api/pms/customers/create', {
          fullName: $('cName').value, idCard: $('cCard').value, phone: $('cPhone').value,
          email: $('cEmail').value, tier: $('cTier').value, preferences: $('cPref').value
        });
        toast(res.message); await reloadState();
      } catch (err) { toast(err.message, true); }
    });
    document.querySelectorAll('[data-fb-id]').forEach(btn => btn.addEventListener('click', async () => {
      try {
        const res = await apiPost('api/pms/feedbacks/status', {
          feedbackId: Number(btn.dataset.fbId),
          status: btn.dataset.fbNext
        });
        toast(res.message); await reloadState();
      } catch (err) { toast(err.message, true); }
    }));
  }

  // =========================================================================
  // 6. DICH VU PHAT SINH
  // =========================================================================
  function viewServices() {
    const active = pmsState.reservations.filter(r => r.status === 'CHECKED_IN');
    return `
      <section class="p-card">
        <div class="p-card__head"><div><h2>Ghi nhận dịch vụ vào hóa đơn phòng</h2><p>Dịch vụ ghi nhận sẽ tự động cộng vào tổng thanh toán khi lễ tân trả phòng.</p></div></div>
        <form id="svcOrderForm" class="p-form p-form--4">
          <div class="p-field"><label for="svRes">Phòng đang lưu trú</label>
            <select id="svRes" required>${active.map(r => `<option value="${r.reservationId}">Phòng ${esc(r.roomNumber)} — ${esc(r.customerName)}</option>`).join('')}</select>
          </div>
          <div class="p-field"><label for="svId">Dịch vụ</label>
            <select id="svId" required>${pmsState.serviceCatalog.map(s => `<option value="${s.serviceId}">${esc(s.serviceName)} (${vnd(s.unitPrice)}/${esc(s.unitName)})</option>`).join('')}</select>
          </div>
          <div class="p-field"><label for="svQty">Số lượng</label><input id="svQty" type="number" min="1" value="1" required></div>
          <div class="p-field"><label for="svNote">Ghi chú</label><input id="svNote" type="text" placeholder="Giờ phục vụ..."></div>
          <div class="p-field p-field--full"><button class="p-btn p-btn--primary" type="submit">Ghi nhận dịch vụ</button></div>
        </form>
      </section>

      <section class="p-card">
        <div class="p-card__head"><div><h2>Lịch sử sử dụng dịch vụ</h2></div></div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Thời gian</th><th>Phòng</th><th>Mã đơn</th><th>Dịch vụ</th><th class="num">SL</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th><th>Ghi chú</th></tr></thead>
          <tbody>${pmsState.serviceOrders.map(o => `
            <tr>
              <td style="font-size:13px;color:var(--muted);">${esc(o.usedAt)}</td>
              <td><strong>${esc(o.roomNumber || '—')}</strong></td>
              <td>${esc(o.bookingCode)}</td>
              <td>${esc(o.serviceName)}</td>
              <td class="num">${o.quantity}</td>
              <td class="num">${vnd(o.unitPrice)}</td>
              <td class="num"><strong>${vnd(o.totalAmount)}</strong></td>
              <td>${esc(o.note || '—')}</td>
            </tr>
          `).join('')}</tbody>
        </table></div>
      </section>
    `;
  }

  function wireServices() {
    $('svcOrderForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiPost('api/pms/services/add', {
          reservationId: $('svRes').value, serviceId: $('svId').value,
          quantity: $('svQty').value, note: $('svNote').value
        });
        toast(res.message); await reloadState();
      } catch (err) { toast(err.message, true); }
    });
  }

  // =========================================================================
  // 7. THANH TOAN & HOA DON VAT
  // =========================================================================
  function viewBilling() {
    return `
      <section class="p-card">
        <div class="p-card__head"><div><h2>Danh sách hóa đơn GTGT (${pmsState.invoices.length})</h2><p>Gồm tiền phòng, dịch vụ phát sinh, chiết khấu, khấu trừ tiền cọc và thuế VAT 8%.</p></div></div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Mã hóa đơn</th><th>Mã đơn / Phòng</th><th>Khách hàng</th><th class="num">Tiền phòng</th><th class="num">Dịch vụ</th><th class="num">VAT 8%</th><th class="num">Phải thu</th><th>Hình thức</th><th>Trạng thái</th><th class="num">Thao tác</th></tr></thead>
          <tbody>${pmsState.invoices.map(i => `
            <tr>
              <td><strong>${esc(i.invoiceCode)}</strong><div style="font-size:12px;color:var(--muted)">${esc(i.issuedAt)}</div></td>
              <td>${esc(i.bookingCode)} · P.${esc(i.roomNumber || '—')}</td>
              <td>${esc(i.customerName)}<div style="font-size:12px;color:var(--muted)">${esc(i.vatCompany || 'Khách cá nhân')}</div></td>
              <td class="num">${vnd(i.roomTotal)}</td>
              <td class="num">${vnd(i.serviceTotal)}</td>
              <td class="num">${vnd(i.vatAmount)}</td>
              <td class="num"><strong>${vnd(i.finalPayable)}</strong></td>
              <td>${esc(METHOD_LABELS[i.paymentMethod] || i.paymentMethod)}</td>
              <td>${badge(i.paymentStatus)}</td>
              <td class="num" style="white-space:nowrap;">
                <button type="button" class="p-btn p-btn--secondary p-btn--sm" data-print-inv="${i.invoiceId}">Xem / In</button>
                ${i.paymentStatus !== 'PAID' ? `<button type="button" class="p-btn p-btn--primary p-btn--sm" data-pay-inv="${i.invoiceId}">Thu đủ</button>` : ''}
              </td>
            </tr>
          `).join('')}</tbody>
        </table></div>
      </section>
    `;
  }

  function showInvoiceModal(inv) {
    openModal(`Hóa đơn ${inv.invoiceCode}`, `
      <div class="invoice-print">
        <div class="invoice-print__head">
          <div>
            <h3 style="font-size:22px;">Khách sạn An Tràm</h3>
            <p style="font-size:13px;color:var(--muted);">Đường Võ Nguyên Giáp, quận Sơn Trà, Đà Nẵng</p>
          </div>
          <div style="text-align:right;font-size:13px;">
            <div><strong>${esc(inv.invoiceCode)}</strong></div>
            <div>Ngày lập: ${esc(inv.issuedAt)}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:14px;">
          <div><strong>Khách lưu trú:</strong> ${esc(inv.customerName)}</div>
          <div><strong>Mã đặt phòng:</strong> ${esc(inv.bookingCode)} (Phòng ${esc(inv.roomNumber || '—')})</div>
          <div><strong>Đơn vị xuất VAT:</strong> ${esc(inv.vatCompany || 'Khách lẻ cá nhân')}</div>
          <div><strong>Mã số thuế:</strong> ${esc(inv.vatTaxCode || '—')}</div>
        </div>
        <div class="invoice-totals">
          <div><span>Tiền phòng</span><span class="num">${vnd(inv.roomTotal)}</span></div>
          <div><span>Dịch vụ phát sinh</span><span class="num">${vnd(inv.serviceTotal)}</span></div>
          <div><span>Chiết khấu / Giảm giá</span><span class="num">-${vnd(inv.discount)}</span></div>
          <div><span>Thuế GTGT (${inv.vatPercent}%)</span><span class="num">${vnd(inv.vatAmount)}</span></div>
          <div><span>Khấu trừ tiền đặt cọc</span><span class="num">-${vnd(inv.deposit)}</span></div>
          <div class="grand"><span>Số tiền thanh toán</span><span class="num">${vnd(inv.finalPayable)}</span></div>
        </div>
        <div class="no-print" style="display:flex;justify-content:flex-end;gap:8px;padding-top:8px;">
          <button type="button" class="p-btn p-btn--primary" onclick="window.print()">In hóa đơn</button>
        </div>
      </div>
    `);
  }

  function wireBilling() {
    document.querySelectorAll('[data-print-inv]').forEach(btn => btn.addEventListener('click', () => {
      const inv = pmsState.invoices.find(x => String(x.invoiceId) === btn.dataset.printInv);
      if (inv) showInvoiceModal(inv);
    }));
    document.querySelectorAll('[data-pay-inv]').forEach(btn => btn.addEventListener('click', async () => {
      try {
        const res = await apiPost('api/pms/invoices/pay', { invoiceId: btn.dataset.payInv, paymentMethod: 'BANK_TRANSFER' });
        toast(res.message); await reloadState();
      } catch (err) { toast(err.message, true); }
    }));
  }


  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  async function boot() {
    try {
      currentUser = await apiGet('api/pms/auth/me');
      if (String(currentUser.roleCode || '').toUpperCase() === 'ADMIN') {
        location.href = 'admin.html';
        return;
      }
      permissions = JSON.parse(currentUser.permissionsJson || '{}');
      $('userFullName').textContent = currentUser.fullName;
      $('userRoleLabel').textContent = `${currentUser.roleName} (${currentUser.username})`;
      await reloadState(false);
    } catch (err) {
      toast(err.message, true);
    }
  }

  $('modalCloseBtn').addEventListener('click', closeModal);
  $('pmsModal').addEventListener('click', e => { if (e.target === $('pmsModal')) closeModal(); });
  $('mobileMenuBtn').addEventListener('click', () => $('pmsSidebar').classList.toggle('is-open'));
  $('quickRoomsBtn').addEventListener('click', () => { activeTab = 'rooms'; renderNav(); renderWorkspace(); });
  $('refreshStateBtn').addEventListener('click', () => reloadState(true).then(() => toast('Đã làm mới dữ liệu từ MySQL 8.0.')));
  $('logoutBtn').addEventListener('click', async () => {
    await fetch('api/pms/auth/logout', { method: 'POST' });
    location.href = 'login.html';
  });

  boot();
})();
