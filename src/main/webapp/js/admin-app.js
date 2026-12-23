/* ============================================================================
   Khach san An Tram — Bo dieu khien Cong Quan tri he thong (chi danh cho ADMIN)
   Tach biet hoan toan voi Cong nghiep vu Le tan (reception.html)
   ============================================================================ */
(() => {
  const ICONS = {
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3z"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14a4.5 4.5 0 0 1 5 4.5V20"/></svg>',
    sliders: '<svg viewBox="0 0 24 24"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>',
    activity: '<svg viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>'
  };

  const MODULES = [
    { id: 'overview', group: 'Giám sát hệ thống', icon: 'shield', title: 'Tổng quan & Phân quyền', sub: 'Báo cáo chỉ số tổng hợp và ma trận phân tách vai trò Khách hàng · Lễ tân · Quản trị.' },
    { id: 'accounts', group: 'Quản lý tài khoản', icon: 'users', title: 'Tài khoản & Nhân sự', sub: 'Quản lý danh sách tài khoản Quản trị, Lễ tân và tổng quan thành viên khách hàng.' },
    { id: 'config', group: 'Hệ thống & Dữ liệu', icon: 'sliders', title: 'Cấu hình & Sao lưu CSDL', sub: 'Chỉnh sửa thông số vận hành khách sạn và tải bản sao lưu thật MySQL 8.0 (.sql).' },
    { id: 'audit', group: 'Hệ thống & Dữ liệu', icon: 'activity', title: 'Nhật ký hoạt động', sub: 'Theo dõi lịch sử thao tác của Quản trị, Lễ tân và Khách hàng trên toàn hệ thống.' }
  ];

  const CONFIG_LABELS = {
    hotel_name: 'Tên khách sạn hiển thị',
    hotel_address: 'Địa chỉ khách sạn',
    checkin_time: 'Giờ nhận phòng tiêu chuẩn',
    checkout_time: 'Giờ trả phòng tiêu chuẩn',
    breakfast_hours: 'Khung giờ phục vụ bữa sáng',
    default_vat_percent: 'Thuế GTGT mặc định (VAT %)',
    cancellation_policy: 'Chính sách hủy đặt phòng'
  };

  let currentUser = null;
  let state = null;
  let activeTab = 'overview';
  let auditModuleFilter = 'ALL';

  const $ = id => document.getElementById(id);
  const esc = val => String(val == null ? '' : val)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const vnd = n => Math.round(Number(n || 0)).toLocaleString('vi-VN') + ' ₫';

  function toast(message, isError = false) {
    const stack = $('toastStack');
    const el = document.createElement('div');
    el.className = 'p-toast' + (isError ? ' p-toast--error' : '');
    el.innerHTML = `<span>${esc(message)}</span><button type="button" aria-label="Đóng">×</button>`;
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }

  function closeModal() {
    $('pmsModal').classList.remove('is-open');
  }

  async function apiGet(url) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.status === 401) {
      location.href = 'login.html';
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    const json = await res.json();
    if (!res.ok || json.status !== 'success') {
      throw new Error((json && json.message) || 'Không thể tải dữ liệu.');
    }
    return json.data;
  }

  async function apiPost(url, payload) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload || {})
    });
    if (res.status === 401) {
      location.href = 'login.html';
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    const json = await res.json();
    if (!res.ok || json.status !== 'success') {
      throw new Error((json && json.message) || 'Thao tác không thành công.');
    }
    return json;
  }

  async function reloadState() {
    state = await apiGet('api/pms/state');
    renderKpiStrip();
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
      html += `<button type="button" class="pms-nav__btn ${activeTab === m.id ? 'is-active' : ''}" data-tab="${m.id}">
        ${ICONS[m.icon]}<span>${esc(m.title)}</span>
      </button>`;
    }
    nav.innerHTML = html;
    nav.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        $('pmsSidebar').classList.remove('is-open');
        renderNav();
        renderWorkspace();
      });
    });
  }

  function renderKpiStrip() {
    const k = state.kpi || {};
    const emps = state.employees || [];
    const admins = emps.filter(e => e.roleCode === 'ADMIN').length;
    const recs = emps.filter(e => e.roleCode === 'RECEPTIONIST').length;
    const fbs = state.feedbacks || [];
    const pendingFb = fbs.filter(f => f.status === 'PENDING').length;

    $('kpiStaff').textContent = String(emps.length);
    $('kpiStaffSub').textContent = `${admins} Quản trị · ${recs} Lễ tân`;
    $('kpiCustomers').textContent = String((state.customers || []).length);
    $('kpiCustomersSub').textContent = `${(state.reservations || []).length} đơn đặt phòng trong CSDL`;
    $('kpiOcc').textContent = (k.occupancyRatePct || 0) + '%';
    $('kpiOccSub').textContent = `${k.occupiedRooms || 0} / ${k.totalRooms || 0} phòng có khách`;
    $('kpiFeedbacks').textContent = String(fbs.length);
    $('kpiFeedbacksSub').textContent = pendingFb ? `${pendingFb} phản hồi chờ lễ tân xử lý` : 'Tất cả phản hồi đã xử lý';
    $('kpiAudits').textContent = String((state.auditLogs || []).length);
    $('kpiRev').textContent = vnd(k.totalRevenueVnd);
    $('kpiRevSub').textContent = `ADR ${vnd(k.adrVnd)} · RevPAR ${vnd(k.revparVnd)}`;
  }

  function renderWorkspace() {
    const mod = MODULES.find(m => m.id === activeTab) || MODULES[0];
    $('modTitle').textContent = mod.title;
    $('modSub').textContent = mod.sub;

    const ws = $('workspace');
    switch (activeTab) {
      case 'overview': ws.innerHTML = viewOverview(); break;
      case 'accounts': ws.innerHTML = viewAccounts(); break;
      case 'config': ws.innerHTML = viewConfig(); wireConfig(); break;
      case 'audit': ws.innerHTML = viewAudit(); wireAudit(); break;
    }
  }

  // =========================================================================
  // 1. TONG QUAN & MA TRAN PHAN QUYEN (TACH RIENG ADMIN / LE TAN / KHACH HANG)
  // =========================================================================
  function viewOverview() {
    const k = state.kpi || {};
    const rts = state.roomTypes || [];
    const invoices = state.invoices || [];
    const paidInv = invoices.filter(i => i.paymentStatus === 'PAID').length;

    return `
      <section class="p-card">
        <div class="p-card__head">
          <div>
            <h2>Phân tách cổng &amp; phân quyền hệ thống (3 nhóm vai trò)</h2>
            <p>Quản trị hệ thống và Lễ tân được tách riêng trang vận hành và chặn chéo quyền trực tiếp ở tầng máy chủ (AuthFilter + HotelPMSServlet).</p>
          </div>
        </div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Nhóm vai trò</th><th>Cổng truy cập riêng</th><th>Phạm vi chức năng được cấp</th><th>Giới hạn bảo mật</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>Quản trị hệ thống</strong><div style="font-size:12px;color:var(--muted);">Mã vai trò: ADMIN</div></td>
              <td><code>admin.html</code></td>
              <td>Tổng quan KPI, quản lý tài khoản &amp; nhân sự, cấu hình khách sạn, nhật ký hoạt động (Audit Logs) và sao lưu MySQL <code>.sql</code>.</td>
              <td><span class="p-badge p-badge--info">Không gộp thao tác quầy lễ tân</span></td>
            </tr>
            <tr>
              <td><strong>Lễ tân (Front Desk)</strong><div style="font-size:12px;color:var(--muted);">Mã vai trò: RECEPTIONIST</div></td>
              <td><code>reception.html</code></td>
              <td>Đặt phòng, Check-in / Check-out, Sơ đồ phòng 4 tầng, Khách hàng CRM &amp; xử lý đánh giá, Dịch vụ phát sinh, Hóa đơn VAT 8%.</td>
              <td><span class="p-badge p-badge--warn">Không truy cập cấu hình &amp; sao lưu</span></td>
            </tr>
            <tr>
              <td><strong>Khách hàng</strong><div style="font-size:12px;color:var(--muted);">Bảng: customer_accounts</div></td>
              <td><code>index.html</code> · <code>lookup.html</code></td>
              <td>Tìm phòng trống, đặt phòng trực tuyến có xem ảnh phòng, tra cứu &amp; tự hủy đơn trước 48h, gửi đánh giá &amp; phản hồi.</td>
              <td><span class="p-badge p-badge--neutral">Chỉ xem dữ liệu đơn của bản thân</span></td>
            </tr>
          </tbody>
        </table></div>
      </section>

      <div class="p-grid-2">
        <section class="p-card">
          <div class="p-card__head">
            <div><h2>Tình trạng các hạng phòng (chế độ giám sát)</h2><p>Tổng cộng ${k.totalRooms || 0} phòng — ${k.availableRooms || 0} trống, ${k.occupiedRooms || 0} có khách, ${k.cleaningRooms || 0} cần dọn, ${k.maintenanceRooms || 0} bảo trì.</p></div>
          </div>
          <div class="p-table-wrap"><table class="p-table">
            <thead><tr><th>Mã</th><th>Hạng phòng</th><th class="num">Giá thường</th><th class="num">Cuối tuần</th><th class="num">Trống / Tổng</th></tr></thead>
            <tbody>${rts.map(rt => `
              <tr>
                <td><strong>${esc(rt.typeCode)}</strong></td>
                <td>${esc(rt.typeName)}<div style="font-size:12px;color:var(--muted);">${rt.areaM2} m² · ${esc(rt.bedConfig)}</div></td>
                <td class="num">${vnd(rt.basePrice)}</td>
                <td class="num">${vnd(rt.weekendPrice)}</td>
                <td class="num"><span class="p-badge ${rt.availableNow > 0 ? 'p-badge--ok' : 'p-badge--warn'}">${rt.availableNow} / ${rt.totalRooms}</span></td>
              </tr>
            `).join('')}</tbody>
          </table></div>
        </section>

        <section class="p-card">
          <div class="p-card__head">
            <div><h2>Tóm tắt tài chính &amp; vận hành</h2><p>Số liệu tổng hợp thời gian thực từ view <code>vw_hotel_kpi_summary</code>.</p></div>
          </div>
          <div class="p-table-wrap"><table class="p-table">
            <tbody>
              <tr><td>Giá phòng trung bình (ADR)</td><td class="num"><strong>${vnd(k.adrVnd)}</strong></td></tr>
              <tr><td>Doanh thu trên mỗi phòng khả dụng (RevPAR)</td><td class="num"><strong>${vnd(k.revparVnd)}</strong></td></tr>
              <tr><td>Hóa đơn GTGT đã thanh toán / Tổng hóa đơn</td><td class="num"><strong>${paidInv} / ${invoices.length}</strong></td></tr>
              <tr><td>Đơn đang lưu trú / Chờ nhận phòng</td><td class="num"><strong>${k.activeStays || 0} / ${k.upcomingBookings || 0}</strong></td></tr>
              <tr><td>Tổng doanh thu đã thu (gồm VAT 8%)</td><td class="num"><strong style="color:#b45309;font-size:16px;">${vnd(k.totalRevenueVnd)}</strong></td></tr>
            </tbody>
          </table></div>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // 2. TAI KHOAN & NHAN SU
  // =========================================================================
  function viewAccounts() {
    const emps = state.employees || [];
    const customers = state.customers || [];
    return `
      <section class="p-card">
        <div class="p-card__head">
          <div>
            <h2>Tài khoản nhân sự nội bộ (${emps.length})</h2>
            <p>Phân tách rõ giữa tài khoản Quản trị hệ thống (<code>admin.html</code>) và tài khoản Lễ tân (<code>reception.html</code>).</p>
          </div>
        </div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Mã NV</th><th>Họ tên &amp; Liên hệ</th><th>Tên đăng nhập</th><th>Vai trò</th><th>Bộ phận / Ca trực</th><th>Cổng truy cập</th><th>Trạng thái</th></tr></thead>
          <tbody>${emps.map(e => {
            const isAdm = e.roleCode === 'ADMIN';
            return `
              <tr>
                <td><strong>${esc(e.empCode)}</strong></td>
                <td>${esc(e.fullName)}<div style="font-size:12px;color:var(--muted);">${esc(e.phone || '—')} · ${esc(e.email || '—')}</div></td>
                <td><code>${esc(e.username)}</code></td>
                <td><span class="p-badge ${isAdm ? 'p-badge--info' : 'p-badge--warn'}">${esc(e.roleName)}</span></td>
                <td>${esc(e.department || '—')}<div style="font-size:12px;color:var(--muted);">${esc(e.shiftName || '—')}</div></td>
                <td><code>${isAdm ? 'admin.html' : 'reception.html'}</code></td>
                <td><span class="p-badge p-badge--ok">${esc(e.status)}</span></td>
              </tr>
            `;
          }).join('')}</tbody>
        </table></div>
      </section>

      <section class="p-card">
        <div class="p-card__head">
          <div>
            <h2>Tổng quan hồ sơ khách hàng hệ thống (${customers.length})</h2>
            <p>Chế độ giám sát dành cho Quản trị viên (nghiệp vụ tạo mới hồ sơ và xử lý phản hồi thuộc Cổng Lễ tân).</p>
          </div>
        </div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Mã KH</th><th>Họ tên</th><th>Liên hệ</th><th>Hạng thành viên</th><th class="num">Lần lưu trú</th><th class="num">Điểm</th><th class="num">Tổng chi tiêu</th></tr></thead>
          <tbody>${customers.map(c => `
            <tr>
              <td><strong>${esc(c.custCode)}</strong></td>
              <td>${esc(c.fullName)}</td>
              <td>${esc(c.phone)}<div style="font-size:12px;color:var(--muted);">${esc(c.email || '—')}</div></td>
              <td><span class="p-badge p-badge--neutral">${esc(c.tier)}</span></td>
              <td class="num">${c.stays}</td>
              <td class="num">${c.points}</td>
              <td class="num"><strong>${vnd(c.totalSpent)}</strong></td>
            </tr>
          `).join('')}</tbody>
        </table></div>
      </section>
    `;
  }

  // =========================================================================
  // 3. CAU HINH HE THONG & SAO LUU CSDL MYSQL 8.0
  // =========================================================================
  function viewConfig() {
    const cfgs = Object.entries(state.configs || {});
    return `
      <div class="p-grid-2">
        <section class="p-card">
          <div class="p-card__head">
            <div>
              <h2>Cấu hình thông số khách sạn</h2>
              <p>Thay đổi lưu trực tiếp vào bảng <code>system_configs</code> và đồng bộ lên cổng khách hàng.</p>
            </div>
          </div>
          <div style="display:grid;gap:12px;">
            ${cfgs.map(([k, v]) => `
              <form class="p-form" data-cfg-form="${esc(k)}" style="grid-template-columns:1fr auto;align-items:end;">
                <div class="p-field">
                  <label>${esc(CONFIG_LABELS[k] || k)} <span style="color:var(--muted);font-weight:400;">(${esc(k)})</span></label>
                  <input type="text" name="val" value="${esc(v)}" required>
                </div>
                <button class="p-btn p-btn--primary p-btn--sm" type="submit" style="height:42px;">Lưu</button>
              </form>
            `).join('')}
          </div>
        </section>

        <section class="p-card" style="align-content:start;">
          <div class="p-card__head">
            <div>
              <h2>Sao lưu cơ sở dữ liệu MySQL 8.0</h2>
              <p>Chỉ tài khoản Quản trị hệ thống (<code>ADMIN</code>) mới có quyền xuất tệp sao lưu toàn bộ CSDL.</p>
            </div>
          </div>
          <div style="display:grid;gap:12px;">
            <p style="font-size:13.5px;color:var(--muted);line-height:1.6;">
              Bấm nút bên dưới để chạy <code>mysqldump</code> trực tiếp từ máy chủ Tomcat và tải xuống bản sao lưu đầy đủ gồm 14 bảng, view <code>vw_hotel_kpi_summary</code>, trigger và dữ liệu hiện tại của <code>hotel_pms_db</code>.
            </p>
            <a href="api/pms/backup" class="p-btn p-btn--primary">Tải bản sao lưu CSDL (.sql) ngay</a>
          </div>
        </section>
      </div>
    `;
  }

  function wireConfig() {
    document.querySelectorAll('[data-cfg-form]').forEach(f => f.addEventListener('submit', async e => {
      e.preventDefault();
      try {
        const res = await apiPost('api/pms/admin/config', {
          configKey: f.dataset.cfgForm,
          configValue: f.querySelector('input[name="val"]').value.trim()
        });
        toast(res.message);
        await reloadState();
      } catch (err) {
        toast(err.message, true);
      }
    }));
  }

  // =========================================================================
  // 4. NHAT KY HOAT DONG (AUDIT LOGS)
  // =========================================================================
  function viewAudit() {
    const allLogs = state.auditLogs || [];
    const mods = ['ALL', ...Array.from(new Set(allLogs.map(l => l.module).filter(Boolean)))];
    const filtered = allLogs.filter(l => auditModuleFilter === 'ALL' || l.module === auditModuleFilter);

    return `
      <section class="p-card">
        <div class="p-card__head">
          <div>
            <h2>Nhật ký hoạt động toàn hệ thống (${filtered.length} / ${allLogs.length})</h2>
            <p>Ghi vết thực tế từng thao tác đăng nhập, đặt phòng, nhận/trả phòng, đánh giá và thay đổi cấu hình.</p>
          </div>
          <div class="filter-row">
            ${mods.map(m => `<button type="button" class="chip-btn ${auditModuleFilter === m ? 'is-active' : ''}" data-audit-mod="${esc(m)}">${m === 'ALL' ? 'Tất cả phân hệ' : esc(m)}</button>`).join('')}
          </div>
        </div>
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Phân hệ</th><th>Hành động</th><th>Chi tiết thao tác</th></tr></thead>
          <tbody>${filtered.map(l => `
            <tr>
              <td style="font-size:12px;color:var(--muted);white-space:nowrap;">${esc(l.createdAt)}</td>
              <td><strong>${esc(l.actor)}</strong></td>
              <td><span class="p-badge p-badge--neutral">${esc(l.module)}</span></td>
              <td><code>${esc(l.action || '—')}</code></td>
              <td>${esc(l.description)}</td>
            </tr>
          `).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--muted);">Chưa có nhật ký nào trong phân hệ này.</td></tr>'}</tbody>
        </table></div>
      </section>
    `;
  }

  function wireAudit() {
    document.querySelectorAll('[data-audit-mod]').forEach(btn => btn.addEventListener('click', () => {
      auditModuleFilter = btn.dataset.auditMod;
      renderWorkspace();
    }));
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  async function boot() {
    try {
      currentUser = await apiGet('api/pms/auth/me');
      if (String(currentUser.roleCode || '').toUpperCase() !== 'ADMIN') {
        location.href = 'reception.html';
        return;
      }
      $('userFullName').textContent = currentUser.fullName;
      $('userRoleLabel').textContent = `${currentUser.roleName} (${currentUser.username})`;
      await reloadState();
    } catch (err) {
      toast(err.message, true);
    }
  }

  $('modalCloseBtn').addEventListener('click', closeModal);
  $('pmsModal').addEventListener('click', e => { if (e.target === $('pmsModal')) closeModal(); });
  $('mobileMenuBtn').addEventListener('click', () => $('pmsSidebar').classList.toggle('is-open'));
  $('refreshStateBtn').addEventListener('click', () => reloadState().then(() => toast('Đã làm mới dữ liệu quản trị từ MySQL 8.0.')));
  $('logoutBtn').addEventListener('click', async () => {
    await fetch('api/pms/auth/logout', { method: 'POST' });
    location.href = 'login.html';
  });

  boot();
})();
