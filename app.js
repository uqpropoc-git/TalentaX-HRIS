/**
 * ============================================================================
 * TALENTAX HRIS (V2.0 - FULL COMPLIANCE) - FRONTEND APPLICATION (GitHub Pages)
 * ============================================================================
 * Konfigurasi 1 Variabel URL Web App Google Apps Script di bawah ini:
 */
var DEFAULT_GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzKv4rnCFOlY4DVn52513SPboRRBvGzhyr7eRzRCokgouWjs6vV3y7a40YgjUigQnxK/exec';

// ============================================================================
// STATE & KONSTANTA
// ============================================================================

var STATE = {
  user: null,
  dashboard: null,
  activeView: 'login', // 'login' | 'employee' | 'admin'
  activeEmpTab: 'Home',
  activeAdminSection: 'Overview',
  timerInterval: null,
  attMap: null,
  attLat: null,
  attLng: null,
  attDistance: null,
  adminMap: null,
  adminMarker: null,
  adminCircle: null
};

var DIVISI_LIST = ['Produksi dan K3LH', 'Pengolahan dan Pengapalan'];
var KATEGORI_JADWAL_LIST = ['Office', 'CHF dan Pengapalan', 'Pengawasan Simpang KTA', 'OB', 'Driver'];

var CUTI_KHUSUS_UU27 = [
  'Cuti Haid (Maks. 2 Hari)',
  'Cuti Melahirkan (3 Bulan Pertama - Upah 100%)',
  'Perpanjangan Cuti Melahirkan (Maks. 3 Bulan - Surat Dokter)',
  'Cuti Keguguran (1,5 Bulan)',
  'Cuti Pendampingan Istri Melahirkan/Keguguran (2 Hari + Opsi 3 Hari)',
  'Cuti Menikah (3 Hari)',
  'Cuti Menikahkan / Khitan / Baptis Anak (2 Hari)',
  'Cuti Anggota Keluarga Inti/Serumah Meninggal (2 Hari / 1 Hari)'
];

// ============================================================================
// API & KONFIGURASI URL GAS
// ============================================================================

function getGasUrl() {
  var saved = localStorage.getItem('talentax_gas_url');
  return (saved && saved.trim()) ? saved.trim() : DEFAULT_GAS_WEBAPP_URL;
}

function isGasUrlConfigured(url) {
  return url && url.indexOf('https://script.google.com/macros/s/') === 0 && url.indexOf('PASTE_YOUR_GAS_WEB_APP_ID_HERE') === -1;
}

async function apiCall(action, payload, loadingMsg) {
  var url = getGasUrl();
  if (!isGasUrlConfigured(url)) {
    throw new Error('URL Web App Google Apps Script belum dikonfigurasi. Klik "Konfigurasi Endpoint GAS Web App" di halaman Login.');
  }

  if (loadingMsg !== false) {
    showLoading(loadingMsg || 'Menghubungkan ke server TalentaX...');
  }

  try {
    var body = Object.assign({ action: action }, payload || {});
    var response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error('HTTP Error ' + response.status + ' dari server GAS.');
    }
    var json = await response.json();
    if (!json.success) {
      throw new Error(json.message || 'Terjadi kesalahan pada server.');
    }
    return json;
  } finally {
    if (loadingMsg !== false) {
      hideLoading();
    }
  }
}

// ============================================================================
// UTILITAS UI, FORMATTER, GAMBAR & GEOFENCING
// ============================================================================

function showLoading(text) {
  var el = document.getElementById('loadingOverlay');
  var txt = document.getElementById('loadingText');
  if (txt) txt.textContent = text || 'Memproses data...';
  if (el) {
    el.classList.remove('hidden');
    el.classList.add('flex');
  }
}

function hideLoading() {
  var el = document.getElementById('loadingOverlay');
  if (el) {
    el.classList.add('hidden');
    el.classList.remove('flex');
  }
}

function showToast(message, type) {
  var container = document.getElementById('toastContainer');
  if (!container) return;
  var colors = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    error: 'border-red-200 bg-red-50 text-red-900',
    info: 'border-slate-200 bg-white text-slate-800'
  };
  var cls = colors[type || 'info'] || colors.info;

  var toast = document.createElement('div');
  toast.className = 'toast-enter rounded-2xl border px-4 py-3 text-xs font-semibold shadow-lg ' + cls;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(function () {
    toast.remove();
  }, 4200);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRupiah(num) {
  var n = Math.round(Number(num || 0));
  return 'Rp ' + n.toLocaleString('id-ID');
}

function formatDateID(ymd) {
  if (!ymd) return '-';
  var parts = String(ymd).split('-');
  if (parts.length !== 3) return ymd;
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var mIdx = Number(parts[1]) - 1;
  return parts[2] + ' ' + (months[mIdx] || parts[1]) + ' ' + parts[0];
}

function getAvatarUrl(url, nama) {
  if (url && String(url).trim() !== '') return url;
  var initial = encodeURIComponent((nama || 'TX').substring(0, 2).toUpperCase());
  return 'https://ui-avatars.com/api/?name=' + initial + '&background=C82333&color=FFFFFF&bold=true';
}

function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  var R = 6371000;
  var toRad = function (deg) { return deg * Math.PI / 180; };
  var dLat = toRad(Number(lat2) - Number(lat1));
  var dLon = toRad(Number(lon2) - Number(lon1));
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(Number(lat1))) * Math.cos(toRad(Number(lat2))) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function compressImageToBase64(file, maxWidth, quality) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onerror = function () { reject(new Error('Gagal membaca file gambar.')); };
    reader.onload = function (ev) {
      var img = new Image();
      img.onerror = function () { reject(new Error('Format gambar tidak valid.')); };
      img.onload = function () {
        var canvas = document.createElement('canvas');
        var w = img.width;
        var h = img.height;
        var limit = maxWidth || 720;
        if (w > limit) {
          h = Math.round(h * (limit / w));
          w = limit;
        }
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality || 0.72));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsBase64(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onerror = function () { reject(new Error('Gagal membaca file lampiran.')); };
    reader.onload = function (ev) { resolve(ev.target.result); };
    reader.readAsDataURL(file);
  });
}

function openModal(title, bodyHtml, wide) {
  var backdrop = document.getElementById('modalBackdrop');
  var card = document.getElementById('modalCard');
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHtml;
  card.classList.remove('max-w-lg', 'max-w-2xl', 'max-w-4xl');
  card.classList.add(wide === 'xl' ? 'max-w-4xl' : (wide ? 'max-w-2xl' : 'max-w-lg'));
  backdrop.classList.remove('hidden');
  backdrop.classList.add('flex');
}

function closeModal() {
  if (STATE.attMap) {
    STATE.attMap.remove();
    STATE.attMap = null;
  }
  var backdrop = document.getElementById('modalBackdrop');
  backdrop.classList.add('hidden');
  backdrop.classList.remove('flex');
  document.getElementById('modalBody').innerHTML = '';
}

function openImageModal(title, url) {
  openModal(title,
    '<div class="space-y-3 text-center">' +
      '<img src="' + escapeHtml(url) + '" alt="Foto" class="mx-auto max-h-[70vh] rounded-2xl border border-slate-200 object-contain" />' +
      '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener" class="inline-block text-xs font-bold text-brand underline">Buka Gambar Asli di Tab Baru</a>' +
    '</div>'
  );
}

// ============================================================================
// INISIALISASI APLIKASI & AUTHENTICATION
// ============================================================================

document.addEventListener('DOMContentLoaded', function () {
  initEventListeners();
  updateGasStatusBadge();

  var savedUserId = localStorage.getItem('talentax_user_id');
  if (savedUserId && isGasUrlConfigured(getGasUrl())) {
    refreshDashboard(savedUserId, true).catch(function () {
      localStorage.removeItem('talentax_user_id');
      switchView('login');
    });
  } else {
    switchView('login');
  }
});

function updateGasStatusBadge() {
  var url = getGasUrl();
  var badge = document.getElementById('gasStatusBadge');
  var input = document.getElementById('gasUrlInput');
  if (input && isGasUrlConfigured(url)) input.value = url;
  if (!badge) return;
  if (isGasUrlConfigured(url)) {
    badge.textContent = 'Terhubung';
    badge.className = 'rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700';
  } else {
    badge.textContent = 'Belum Diisi';
    badge.className = 'rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800';
  }
}

function initEventListeners() {
  // Login & GAS Config
  document.getElementById('toggleGasConfigBtn').addEventListener('click', function () {
    document.getElementById('gasConfigBox').classList.toggle('hidden');
  });

  document.getElementById('saveGasUrlBtn').addEventListener('click', function () {
    var val = document.getElementById('gasUrlInput').value.trim();
    if (!val) {
      localStorage.removeItem('talentax_gas_url');
      updateGasStatusBadge();
      showToast('URL kustom dihapus. Menggunakan URL default di app.js.', 'info');
      return;
    }
    localStorage.setItem('talentax_gas_url', val);
    updateGasStatusBadge();
    showToast('URL Web App GAS berhasil disimpan.', 'success');
  });

  document.getElementById('testGasUrlBtn').addEventListener('click', async function () {
    var val = document.getElementById('gasUrlInput').value.trim();
    if (val) localStorage.setItem('talentax_gas_url', val);
    updateGasStatusBadge();
    try {
      var res = await apiCall('ping', {}, 'Menguji koneksi GAS...');
      showToast('Koneksi sukses: ' + (res.data && res.data.app ? res.data.app : 'OK'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var userId = document.getElementById('loginUserId').value.trim();
    var password = document.getElementById('loginPassword').value;
    try {
      var res = await apiCall('login', { user_id: userId, password: password }, 'Memverifikasi akun...');
      localStorage.setItem('talentax_user_id', res.data.user.user_id);
      await refreshDashboard(res.data.user.user_id, true);
      showToast('Selamat datang, ' + res.data.user.nama_lengkap + '!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Modal Close
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', function (e) {
    if (e.target.id === 'modalBackdrop') closeModal();
  });

  // Employee View Actions
  document.getElementById('empRefreshBtn').addEventListener('click', function () {
    if (STATE.user) refreshDashboard(STATE.user.user_id);
  });

  document.getElementById('switchToAdminBtn').addEventListener('click', function () {
    switchView('admin');
    renderAdminSection(STATE.activeAdminSection || 'Overview');
  });

  document.getElementById('switchToEmployeeBtn').addEventListener('click', function () {
    switchView('employee');
    renderEmployeeView();
  });

  document.getElementById('empLogoutBtn').addEventListener('click', logoutUser);
  document.getElementById('adminLogoutBtn').addEventListener('click', logoutUser);

  document.getElementById('headerMidBtn').addEventListener('click', function () {
    openAttendanceModal('mid');
  });

  document.getElementById('quickClockInBtn').addEventListener('click', function () {
    var act = STATE.dashboard && STATE.dashboard.active_attendance;
    if (!act || !act.jam_masuk) openAttendanceModal('in');
    else if (!act.jam_pulang) openAttendanceModal('out');
    else openAttendanceModal('in');
  });

  document.querySelectorAll('[data-emp-action]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var act = btn.getAttribute('data-emp-action');
      if (act === 'openAttendanceModal') openAttendanceModal();
      else if (act === 'openTimeOffModal') openTimeOffModal();
      else if (act === 'openOvertimeModal') openOvertimeModal();
      else if (act === 'openSubPageHistory') renderEmpDynamicHistory();
      else if (act === 'openSubPagePayslip') renderEmpDynamicPayslip();
      else if (act === 'switchTabEmployee') switchEmpTab('Employee');
      else if (act === 'scrollToAnnouncement') {
        switchEmpTab('Home');
        document.getElementById('empAnnouncementSection').scrollIntoView({ behavior: 'smooth' });
      } else if (act === 'openHolidayCalendarModal') openHolidayCalendarModal();
    });
  });

  document.querySelectorAll('.emp-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchEmpTab(btn.getAttribute('data-emp-tab'));
    });
  });

  document.getElementById('empDirectorySearch').addEventListener('input', renderEmpDirectory);

  document.getElementById('empProfilePhotoInput').addEventListener('change', async function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file || !STATE.user) return;
    try {
      var b64 = await compressImageToBase64(file, 500, 0.78);
      await apiCall('updateProfilePhoto', { user_id: STATE.user.user_id, foto_base64: b64 }, 'Mengunggah foto profil...');
      showToast('Foto profil berhasil diperbarui.', 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('empChangePasswordBtn').addEventListener('click', openChangePasswordModal);

  // Admin Sidebar & Refresh
  document.getElementById('openAdminSidebarBtn').addEventListener('click', function () {
    document.getElementById('adminSidebar').classList.remove('-translate-x-full');
  });
  document.getElementById('closeAdminSidebarBtn').addEventListener('click', function () {
    document.getElementById('adminSidebar').classList.add('-translate-x-full');
  });
  document.getElementById('adminRefreshBtn').addEventListener('click', function () {
    if (STATE.user) refreshDashboard(STATE.user.user_id);
  });

  document.querySelectorAll('.admin-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var sec = btn.getAttribute('data-admin-section');
      document.getElementById('adminSidebar').classList.add('-translate-x-full');
      renderAdminSection(sec);
    });
  });
}

function logoutUser() {
  localStorage.removeItem('talentax_user_id');
  STATE.user = null;
  STATE.dashboard = null;
  if (STATE.timerInterval) clearInterval(STATE.timerInterval);
  switchView('login');
  showToast('Anda telah keluar dari aplikasi.', 'info');
}

function switchView(viewName) {
  STATE.activeView = viewName;
  document.getElementById('loginView').classList.toggle('hidden', viewName !== 'login');
  document.getElementById('employeeView').classList.toggle('hidden', viewName !== 'employee');
  document.getElementById('adminView').classList.toggle('hidden', viewName !== 'admin');
}

async function refreshDashboard(userId, initialRoute) {
  var res = await apiCall('getDashboardData', { user_id: userId }, 'Menyinkronkan data...');
  STATE.dashboard = res.data;
  STATE.user = res.data.user;

  var isAdmin = String(STATE.user.role).toLowerCase() === 'admin';
  if (initialRoute) {
    switchView(isAdmin ? 'admin' : 'employee');
  }

  if (STATE.activeView === 'admin' && isAdmin) {
    renderAdminChrome();
    renderAdminSection(STATE.activeAdminSection || 'Overview');
  } else {
    renderEmployeeView();
  }
}

// ============================================================================
// EMPLOYEE MOBILE-FIRST VIEW (GAYA MEKARI TALENTA)
// ============================================================================

function switchEmpTab(tabName) {
  STATE.activeEmpTab = tabName;
  document.querySelectorAll('.emp-tab-panel').forEach(function (p) { p.classList.add('hidden'); });
  var target = document.getElementById('empTab' + tabName);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.emp-nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-emp-tab') === tabName);
  });
}

function renderEmployeeView() {
  var d = STATE.dashboard;
  if (!d) return;
  var u = d.user;
  var isAdmin = String(u.role).toLowerCase() === 'admin';

  document.getElementById('switchToAdminBtn').classList.toggle('hidden', !isAdmin);
  document.getElementById('empCompanyName').textContent = (d.office && d.office.nama_perusahaan) || 'TalentaX HRIS';
  document.getElementById('empTodayDate').textContent =
    (d.today ? d.today.hari + ', ' + formatDateID(d.today.tanggal) + ' (' + d.today.status_hari + ')' : '-');

  document.getElementById('empName').textContent = u.nama_lengkap;
  document.getElementById('empRoleMeta').textContent = u.divisi + ' • ' + u.jabatan;
  document.getElementById('empScheduleBadge').textContent = u.kategori_jadwal;
  document.getElementById('empTenureBadge').textContent = 'Masa Kerja: ' + (u.masa_kerja_realtime || '-');
  document.getElementById('empAvatar').src = getAvatarUrl(u.foto_profil, u.nama_lengkap);

  // Kuota Cuti & Overtime Office
  document.getElementById('empSisaCutiCard').innerHTML =
    escapeHtml(u.sisa_cuti_tahunan || 0) + ' <span class="text-xs font-medium text-slate-500">hr</span>';
  document.getElementById('empIstirahatPanjangCard').innerHTML =
    escapeHtml(u.hak_istirahat_panjang || 0) + ' <span class="text-xs font-medium text-slate-500">hr</span>';

  if (u.kategori_jadwal === 'Office') {
    document.getElementById('empThirdStatLabel').textContent = 'OT Office';
    document.getElementById('empThirdStatValue').innerHTML =
      escapeHtml(u.saldo_menit_overtime_office || 0) + ' <span class="text-xs font-medium text-slate-500">mnt</span>';
  } else {
    document.getElementById('empThirdStatLabel').textContent = 'Shift Aktif';
    document.getElementById('empThirdStatValue').innerHTML =
      '<span class="text-sm">' + escapeHtml((d.active_attendance && d.active_attendance.shift) || 'Siap') + '</span>';
  }

  // Indikator Absen Tengah khusus CHF dan Pengapalan
  var midWrap = document.getElementById('midAttendanceIndicatorWrap');
  var headerMidBtn = document.getElementById('headerMidBtn');
  var headerMidWin = document.getElementById('headerMidWindowText');
  var act = d.active_attendance;
  var spec = d.shift_spec;

  if (u.kategori_jadwal === 'CHF dan Pengapalan') {
    midWrap.classList.remove('hidden');
    var winText = spec && spec.midStartTime ? (spec.midStartTime + ' - ' + spec.midEndTime) : '12:00 - 13:00';
    if (act && act.jam_absen_tengah) {
      headerMidBtn.textContent = 'Tengah ✓ ' + act.jam_absen_tengah;
      headerMidBtn.className = 'rounded-xl bg-emerald-400 px-3 py-2 text-xs font-extrabold text-slate-900 shadow';
      headerMidWin.textContent = act.status_absen_tengah || 'Tercatat';
    } else if (act && act.jam_masuk && !act.jam_pulang) {
      headerMidBtn.textContent = 'Absen Tengah';
      headerMidBtn.className = 'rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-900 shadow hover:bg-amber-300 animate-pulse';
      headerMidWin.textContent = 'Jendela: ' + winText;
    } else {
      headerMidBtn.textContent = 'Absen Tengah';
      headerMidBtn.className = 'rounded-xl bg-white/25 px-3 py-2 text-xs font-bold text-white';
      headerMidWin.textContent = 'Masuk dulu (' + winText + ')';
    }
  } else {
    midWrap.classList.add('hidden');
  }

  // Quick Action Card Title
  var quickTitle = document.getElementById('quickClockTitle');
  var quickSub = document.getElementById('quickClockSub');
  if (!act || !act.jam_masuk) {
    quickTitle.textContent = 'Absen Masuk';
    quickSub.textContent = 'Selfie & GPS Wajib';
  } else if (!act.jam_pulang) {
    quickTitle.textContent = 'Absen Pulang';
    quickSub.textContent = 'Masuk pukul ' + act.jam_masuk + ' (' + act.shift + ')';
  } else {
    quickTitle.textContent = 'Shift Selesai';
    quickSub.textContent = 'Masuk ' + act.jam_masuk + ' • Pulang ' + act.jam_pulang;
  }

  // Badge Inbox
  var badge = document.getElementById('empInboxBadge');
  if (d.inbox_badge > 0) {
    badge.textContent = d.inbox_badge;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  startLiveWorkingTimer();
  renderEmpAnnouncements();
  renderEmpDirectory();
  renderEmpInbox();
  renderEmpAccount();
}

function startLiveWorkingTimer() {
  if (STATE.timerInterval) {
    clearInterval(STATE.timerInterval);
    STATE.timerInterval = null;
  }

  var display = document.getElementById('liveTimerDisplay');
  var sub = document.getElementById('liveTimerSub');
  var act = STATE.dashboard && STATE.dashboard.active_attendance;

  if (!act || !act.jam_masuk) {
    display.textContent = '00:00:00';
    sub.textContent = 'Belum melakukan Absen Masuk';
    return;
  }

  if (act.jam_pulang) {
    var mins = Number(act.total_durasi_kerja || 0);
    var hh = Math.floor(mins / 60);
    var mm = mins % 60;
    display.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':00';
    sub.textContent = 'Selesai bekerja (' + act.jam_masuk + ' - ' + act.jam_pulang + ')';
    return;
  }

  // Hitung waktu masuk (mendukung Shift III lewat tengah malam)
  var tglParts = String(act.tanggal).split('-').map(Number);
  var jamParts = String(act.jam_masuk).split(':').map(Number);
  var startDT = new Date(tglParts[0], tglParts[1] - 1, tglParts[2], jamParts[0] || 0, jamParts[1] || 0, 0);
  if (act.shift === 'Shift III' && (jamParts[0] || 0) < 6) {
    startDT.setDate(startDT.getDate() + 1);
  }

  function tick() {
    var diffSec = Math.max(0, Math.floor((Date.now() - startDT.getTime()) / 1000));
    var h = Math.floor(diffSec / 3600);
    var m = Math.floor((diffSec % 3600) / 60);
    var s = diffSec % 60;
    display.textContent =
      String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    sub.textContent = 'Sedang bertugas (' + act.shift + ' sejak ' + act.jam_masuk + ')';
  }

  tick();
  STATE.timerInterval = setInterval(tick, 1000);
}

function renderEmpAnnouncements() {
  var list = (STATE.dashboard && STATE.dashboard.announcements) || [];
  document.getElementById('empAnnouncementCount').textContent = list.length + ' Info';
  var el = document.getElementById('empAnnouncementList');

  if (list.length === 0) {
    el.innerHTML = '<div class="rounded-2xl bg-white p-4 text-center text-xs text-slate-400">Belum ada pengumuman.</div>';
    return;
  }

  el.innerHTML = list.map(function (a) {
    return (
      '<article class="rounded-2xl bg-white p-4 shadow-xs">' +
        '<div class="flex items-start justify-between gap-2">' +
          '<h4 class="text-sm font-extrabold text-slate-800">' + escapeHtml(a.judul) + '</h4>' +
          '<span class="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-brand">' + escapeHtml(formatDateID(a.tanggal)) + '</span>' +
        '</div>' +
        '<p class="mt-1.5 text-xs leading-relaxed text-slate-600">' + escapeHtml(a.isi) + '</p>' +
        '<p class="mt-2 text-[10px] font-semibold text-slate-400">Oleh: ' + escapeHtml(a.pembuat || 'HRD') + '</p>' +
      '</article>'
    );
  }).join('');
}

function renderEmpDirectory() {
  var employees = (STATE.dashboard && STATE.dashboard.employees) || [];
  var q = (document.getElementById('empDirectorySearch').value || '').toLowerCase().trim();
  var filtered = employees.filter(function (e) {
    return !q ||
      String(e.nama_lengkap).toLowerCase().indexOf(q) !== -1 ||
      String(e.divisi).toLowerCase().indexOf(q) !== -1 ||
      String(e.jabatan).toLowerCase().indexOf(q) !== -1;
  });

  var el = document.getElementById('empDirectoryList');
  if (filtered.length === 0) {
    el.innerHTML = '<div class="rounded-2xl bg-white p-4 text-center text-xs text-slate-400">Karyawan tidak ditemukan.</div>';
    return;
  }

  el.innerHTML = filtered.map(function (emp) {
    var badgeCls = emp.status_hadir_hari_ini === 'Hadir'
      ? 'badge-approved'
      : (emp.status_hadir_hari_ini === 'Selesai Kerja' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500');
    return (
      '<div class="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-xs">' +
        '<div class="flex min-w-0 items-center gap-3">' +
          '<img src="' + escapeHtml(getAvatarUrl(emp.foto_profil, emp.nama_lengkap)) + '" class="h-11 w-11 shrink-0 rounded-full object-cover" />' +
          '<div class="min-w-0">' +
            '<p class="truncate text-sm font-bold text-slate-800">' + escapeHtml(emp.nama_lengkap) + '</p>' +
            '<p class="truncate text-[11px] text-slate-500">' + escapeHtml(emp.jabatan) + ' • ' + escapeHtml(emp.divisi) + '</p>' +
            '<p class="text-[10px] font-semibold text-slate-400">' + escapeHtml(emp.kategori_jadwal) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="text-right">' +
          '<span class="badge-pill ' + badgeCls + '">' + escapeHtml(emp.status_hadir_hari_ini) + '</span>' +
          (emp.jam_masuk_hari_ini ? '<p class="mt-1 text-[10px] text-slate-400">In: ' + escapeHtml(emp.jam_masuk_hari_ini) + '</p>' : '') +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function renderEmpInbox() {
  var leaves = (STATE.dashboard && STATE.dashboard.my_leaves) || [];
  var overtimes = (STATE.dashboard && STATE.dashboard.my_overtimes) || [];
  var items = [];

  leaves.forEach(function (l) {
    items.push({
      type: 'Cuti / Izin',
      title: l.jenis_pengajuan + (l.kategori_cuti_uu ? ' (' + l.kategori_cuti_uu + ')' : ''),
      date: formatDateID(l.tanggal_mulai) + ' s.d. ' + formatDateID(l.tanggal_selesai) + ' (' + l.jumlah_hari_kerja + ' hari kerja)',
      detail: l.keterangan || '-',
      status: l.status_approval
    });
  });

  overtimes.forEach(function (o) {
    var compText = o.kategori_jadwal === 'Office'
      ? ('Konversi cuti: ' + (o.konversi_cuti_office || 0) + ' hari')
      : ('Upah: ' + formatRupiah(o.upah_lembur_rp));
    items.push({
      type: 'Lembur',
      title: 'Lembur ' + o.total_jam_lembur + ' jam (' + o.jenis_hari + ')',
      date: formatDateID(o.tanggal) + ' • ' + o.jam_mulai + ' - ' + o.jam_selesai,
      detail: 'Perintah: ' + o.perintah_lembur + ' • ' + compText,
      status: o.status_approval
    });
  });

  var el = document.getElementById('empInboxList');
  if (items.length === 0) {
    el.innerHTML = '<div class="rounded-2xl bg-white p-5 text-center text-xs text-slate-400">Belum ada pengajuan Cuti atau Lembur.</div>';
    return;
  }

  el.innerHTML = items.map(function (it) {
    var bCls = it.status === 'Approved' ? 'badge-approved' : (it.status === 'Rejected' ? 'badge-rejected' : 'badge-pending');
    return (
      '<div class="rounded-2xl bg-white p-4 shadow-xs">' +
        '<div class="flex items-start justify-between gap-2">' +
          '<span class="text-[10px] font-extrabold uppercase tracking-wider text-brand">' + escapeHtml(it.type) + '</span>' +
          '<span class="badge-pill ' + bCls + '">' + escapeHtml(it.status) + '</span>' +
        '</div>' +
        '<p class="mt-1 text-sm font-bold text-slate-800">' + escapeHtml(it.title) + '</p>' +
        '<p class="text-[11px] font-medium text-slate-500">' + escapeHtml(it.date) + '</p>' +
        '<p class="mt-1.5 text-xs text-slate-600">' + escapeHtml(it.detail) + '</p>' +
      '</div>'
    );
  }).join('');
}

function renderEmpAccount() {
  var u = STATE.user;
  if (!u) return;
  var rows = [
    ['User ID', u.user_id],
    ['Nama Lengkap', u.nama_lengkap],
    ['Divisi', u.divisi],
    ['Kategori Jadwal', u.kategori_jadwal],
    ['Jabatan', u.jabatan],
    ['Mulai Kerja', formatDateID(u.tanggal_mulai_kerja)],
    ['Masa Kerja Real-time', u.masa_kerja_realtime],
    ['Sisa Cuti Tahunan', (u.sisa_cuti_tahunan || 0) + ' hari'],
    ['Hak Istirahat Panjang', (u.hak_istirahat_panjang || 0) + ' hari'],
    ['Gaji Pokok', formatRupiah(u.gaji_pokok)],
    ['Tunjangan Tetap', formatRupiah(u.tunjangan_tetap)],
    ['Uang Makan / Hari', formatRupiah(u.uang_makan_harian)]
  ];

  document.getElementById('empAccountDetails').innerHTML = rows.map(function (r) {
    return (
      '<div class="flex items-center justify-between border-b border-slate-50 py-1.5">' +
        '<span class="text-slate-400">' + escapeHtml(r[0]) + '</span>' +
        '<span class="font-bold text-slate-800 text-right">' + escapeHtml(r[1]) + '</span>' +
      '</div>'
    );
  }).join('');
}

function renderEmpDynamicHistory() {
  switchEmpTab('Home');
  var box = document.getElementById('empHomeDynamicArea');
  var rows = (STATE.dashboard && STATE.dashboard.my_attendance) || [];
  box.classList.remove('hidden');

  var listHtml = rows.length === 0
    ? '<p class="py-4 text-center text-xs text-slate-400">Belum ada riwayat absensi.</p>'
    : rows.slice(0, 20).map(function (r) {
        var totalDenda = Number(r.denda_telat || 0) + Number(r.denda_tidak_absen_masuk || 0) + Number(r.denda_tidak_absen_pulang || 0);
        return (
          '<div class="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">' +
            '<div class="flex items-center justify-between">' +
              '<span class="font-bold text-slate-800">' + escapeHtml(r.hari + ', ' + formatDateID(r.tanggal)) + '</span>' +
              '<span class="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-brand">' + escapeHtml(r.shift) + '</span>' +
            '</div>' +
            '<div class="mt-2 grid grid-cols-3 gap-2 text-[11px]">' +
              '<div><span class="text-slate-400 block">Masuk</span><strong>' + escapeHtml(r.jam_masuk || '-') + '</strong></div>' +
              '<div><span class="text-slate-400 block">Tengah</span><strong>' + escapeHtml(r.jam_absen_tengah || '-') + '</strong></div>' +
              '<div><span class="text-slate-400 block">Pulang</span><strong>' + escapeHtml(r.jam_pulang || '-') + '</strong></div>' +
            '</div>' +
            (totalDenda > 0 ? '<p class="mt-1.5 text-[11px] font-bold text-red-600">Denda Absensi: ' + formatRupiah(totalDenda) + '</p>' : '') +
            (Number(r.potong_cuti_absen_tengah) === 1 ? '<p class="mt-1 text-[11px] font-bold text-amber-700">Pelanggaran Absen Tengah: Potong 1 Hari Cuti</p>' : '') +
          '</div>'
        );
      }).join('');

  box.innerHTML =
    '<div class="rounded-2xl bg-white p-4 shadow-xs">' +
      '<div class="mb-3 flex items-center justify-between">' +
        '<h3 class="text-sm font-extrabold text-slate-800">Riwayat Kehadiran (20 Terakhir)</h3>' +
        '<button type="button" onclick="document.getElementById(\'empHomeDynamicArea\').classList.add(\'hidden\')" class="text-xs font-bold text-slate-400 hover:text-brand">Tutup</button>' +
      '</div>' +
      '<div class="space-y-2">' + listHtml + '</div>' +
    '</div>';
  box.scrollIntoView({ behavior: 'smooth' });
}

function renderEmpDynamicPayslip() {
  switchEmpTab('Home');
  var box = document.getElementById('empHomeDynamicArea');
  var rows = (STATE.dashboard && STATE.dashboard.my_payrolls) || [];
  box.classList.remove('hidden');

  var listHtml = rows.length === 0
    ? '<p class="py-4 text-center text-xs text-slate-400">Belum ada slip gaji yang diterbitkan oleh HRD.</p>'
    : rows.map(function (p, idx) {
        return (
          '<div class="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">' +
            '<div>' +
              '<p class="text-xs font-extrabold text-slate-800">Periode ' + escapeHtml(p.periode) + '</p>' +
              '<p class="text-[11px] text-slate-500">Take Home Pay: <strong class="text-emerald-700">' + formatRupiah(p.total_gaji_bersih) + '</strong></p>' +
              '<p class="text-[10px] text-slate-400">Hadir Efektif: ' + escapeHtml(p.hari_kerja_efektif) + ' hr | Sakit: ' + escapeHtml(p.hari_sakit_potong_makan) + ' hr</p>' +
            '</div>' +
            '<button type="button" data-dl-my-payslip="' + idx + '" class="rounded-xl bg-brand px-3 py-2 text-[11px] font-bold text-white hover:bg-brand-dark">PDF Kop</button>' +
          '</div>'
        );
      }).join('');

  box.innerHTML =
    '<div class="rounded-2xl bg-white p-4 shadow-xs">' +
      '<div class="mb-3 flex items-center justify-between">' +
        '<h3 class="text-sm font-extrabold text-slate-800">Slip Gaji Saya (My Payslip)</h3>' +
        '<button type="button" onclick="document.getElementById(\'empHomeDynamicArea\').classList.add(\'hidden\')" class="text-xs font-bold text-slate-400 hover:text-brand">Tutup</button>' +
      '</div>' +
      '<div class="space-y-2">' + listHtml + '</div>' +
    '</div>';

  box.querySelectorAll('[data-dl-my-payslip]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var p = rows[Number(btn.getAttribute('data-dl-my-payslip'))];
      exportPayslipPDF(p, STATE.dashboard.office);
    });
  });
  box.scrollIntoView({ behavior: 'smooth' });
}

function openHolidayCalendarModal() {
  var holidays = (STATE.dashboard && STATE.dashboard.holidays) || [];
  var html =
    '<div class="space-y-3">' +
      '<div class="rounded-xl bg-blue-50 p-3 text-xs text-blue-900">' +
        'Setiap <strong>Hari Minggu</strong> &amp; tanggal di bawah ini berstatus Libur. Sesuai UU No. 27 Tahun 2026 Pasal 118 ayat 6, <strong>Cuti Bersama TIDAK memotong Cuti Tahunan</strong>.' +
      '</div>' +
      (holidays.length === 0
        ? '<p class="py-4 text-center text-xs text-slate-400">Belum ada tanggal libur nasional/cuti bersama terdaftar.</p>'
        : '<div class="space-y-2">' + holidays.map(function (h) {
            return (
              '<div class="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs">' +
                '<div><p class="font-bold text-slate-800">' + escapeHtml(h.keterangan_libur) + '</p><p class="text-slate-500">' + escapeHtml(formatDateID(h.tanggal)) + '</p></div>' +
                '<span class="badge-pill ' + (h.jenis_libur === 'Cuti Bersama' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-brand') + '">' + escapeHtml(h.jenis_libur) + '</span>' +
              '</div>'
            );
          }).join('') + '</div>') +
    '</div>';
  openModal('Kalender Hari Libur & Cuti Bersama', html);
}

function openChangePasswordModal() {
  openModal('Ganti Password',
    '<form id="changePassForm" class="space-y-3">' +
      '<div><label class="mb-1 block text-xs font-bold text-slate-500">Password Lama</label>' +
      '<input id="cpOld" type="password" required class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></div>' +
      '<div><label class="mb-1 block text-xs font-bold text-slate-500">Password Baru</label>' +
      '<input id="cpNew" type="password" required minlength="4" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></div>' +
      '<button type="submit" class="w-full rounded-xl bg-brand py-3 text-sm font-bold text-white hover:bg-brand-dark">Simpan Password Baru</button>' +
    '</form>'
  );

  document.getElementById('changePassForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      await apiCall('changePassword', {
        user_id: STATE.user.user_id,
        old_password: document.getElementById('cpOld').value,
        new_password: document.getElementById('cpNew').value
      }, 'Menyimpan password...');
      closeModal();
      showToast('Password berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ============================================================================
// MODAL LIVE ATTENDANCE (SELFIE KAMERA NATIVE + GPS LEAFLET + ABSEN TENGAH)
// ============================================================================

function openAttendanceModal(preferredMode) {
  var d = STATE.dashboard;
  var u = d.user;
  var act = d.active_attendance;
  var office = d.office || { latitude: 0, longitude: 0, radius_meter: 150 };
  var isShiftCategory = (u.kategori_jadwal === 'CHF dan Pengapalan' || u.kategori_jadwal === 'Pengawasan Simpang KTA');
  var isCHF = (u.kategori_jadwal === 'CHF dan Pengapalan');

  var mode = preferredMode;
  if (!mode) {
    if (!act || !act.jam_masuk) mode = 'in';
    else if (isCHF && !act.jam_absen_tengah && !act.jam_pulang) mode = 'mid';
    else mode = 'out';
  }

  var html =
    '<div class="space-y-4">' +
      '<div class="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1">' +
        '<button type="button" data-att-mode="in" class="att-mode-tab rounded-xl py-2 text-xs font-bold ' + (mode === 'in' ? 'bg-white text-brand shadow-xs' : 'text-slate-500') + '">Masuk</button>' +
        '<button type="button" data-att-mode="mid" class="att-mode-tab rounded-xl py-2 text-xs font-bold ' + (mode === 'mid' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-500') + ' ' + (!isCHF ? 'opacity-40' : '') + '">Tengah</button>' +
        '<button type="button" data-att-mode="out" class="att-mode-tab rounded-xl py-2 text-xs font-bold ' + (mode === 'out' ? 'bg-white text-brand shadow-xs' : 'text-slate-500') + '">Pulang</button>' +
      '</div>' +

      '<div id="attShiftWrap" class="' + (mode === 'in' && isShiftCategory ? '' : 'hidden') + '">' +
        '<label class="mb-1 block text-xs font-bold text-slate-600">Pilih Shift Tugas</label>' +
        '<select id="attShiftSelect" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold">' +
          '<option value="Shift I">Shift I (08:00 - 16:00 / Sab 14:00)</option>' +
          '<option value="Shift II">Shift II (16:00 - 00:00 / Sab 22:00)</option>' +
          '<option value="Shift III">Shift III (23:30 - 08:00 / Sab 06:00)</option>' +
        '</select>' +
      '</div>' +

      '<div id="attMidNotice" class="' + (mode === 'mid' ? '' : 'hidden') + ' rounded-xl bg-amber-50 p-3 text-xs text-amber-900">' +
        '<strong>Aturan Absen Tengah CHF &amp; Pengapalan:</strong><br/>' +
        'Shift I: 12:00–13:00 (Jumat 11:30–13:00) • Shift II: 20:00–21:00 • Shift III: 04:00–05:00. Melewati/tidak absen tengah memotong 1 hari Cuti Tahunan.' +
      '</div>' +

      '<div id="attGpsSection" class="' + (mode === 'mid' ? 'hidden' : '') + ' space-y-2">' +
        '<div class="flex items-center justify-between text-xs">' +
          '<span class="font-bold text-slate-700">Lokasi GPS (Radius Kantor: ' + escapeHtml(office.radius_meter) + ' m)</span>' +
          '<button type="button" id="attRefreshGpsBtn" class="font-bold text-brand hover:underline">↻ Perbarui GPS</button>' +
        '</div>' +
        '<div id="attMiniMap" class="h-44 w-full rounded-2xl border border-slate-200 bg-slate-100"></div>' +
        '<div id="attGpsStatus" class="rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">Mendeteksi koordinat GPS...</div>' +
      '</div>' +

      '<div id="attReasonWrap" class="hidden">' +
        '<label class="mb-1 block text-xs font-bold text-red-600">Alasan Berada di Luar Radius (Wajib)</label>' +
        '<textarea id="attReasonInput" rows="2" placeholder="Jelaskan alasan tugas/lokasi di luar radius kantor..." class="w-full rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-xs focus:border-brand focus:outline-none"></textarea>' +
      '</div>' +

      '<div>' +
        '<label class="mb-1.5 block text-xs font-bold text-slate-700">Foto Selfie Kamera (Wajib)</label>' +
        '<label class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-brand">' +
          '<span class="text-xs font-bold text-brand">📷 Buka Kamera Depan</span>' +
          '<span class="mt-0.5 text-[11px] text-slate-400">Otomatis dikompresi sebelum dikirim ke Google Drive</span>' +
          '<input id="attPhotoInput" type="file" accept="image/*" capture="user" class="hidden" />' +
        '</label>' +
        '<img id="attPhotoPreview" class="mt-2 hidden h-44 w-full rounded-2xl border border-slate-200 object-cover" />' +
      '</div>' +

      '<button type="button" id="attSubmitBtn" class="w-full rounded-xl bg-brand py-3.5 text-sm font-extrabold text-white shadow-lg shadow-brand/25 hover:bg-brand-dark">' +
        'Kirim Absensi' +
      '</button>' +
    '</div>';

  openModal('Live Attendance', html);

  var currentMode = mode;
  var capturedBase64 = '';
  STATE.attLat = null;
  STATE.attLng = null;
  STATE.attDistance = null;

  function syncModeUI() {
    document.querySelectorAll('.att-mode-tab').forEach(function (t) {
      var m = t.getAttribute('data-att-mode');
      t.className = 'att-mode-tab rounded-xl py-2 text-xs font-bold ' +
        (m === currentMode ? 'bg-white text-brand shadow-xs' : 'text-slate-500') +
        (m === 'mid' && !isCHF ? ' opacity-40' : '');
    });
    document.getElementById('attShiftWrap').classList.toggle('hidden', !(currentMode === 'in' && isShiftCategory));
    document.getElementById('attMidNotice').classList.toggle('hidden', currentMode !== 'mid');
    document.getElementById('attGpsSection').classList.toggle('hidden', currentMode === 'mid');

    if (currentMode === 'mid') {
      document.getElementById('attReasonWrap').classList.add('hidden');
    } else {
      setTimeout(function () {
        initAttMap(office);
        locateUserForAttendance(office);
      }, 150);
    }
  }

  document.querySelectorAll('.att-mode-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var m = tab.getAttribute('data-att-mode');
      if (m === 'mid' && !isCHF) {
        showToast('Absen Tengah hanya khusus petugas CHF dan Pengapalan.', 'info');
        return;
      }
      currentMode = m;
      syncModeUI();
    });
  });

  document.getElementById('attRefreshGpsBtn').addEventListener('click', function () {
    locateUserForAttendance(office);
  });

  document.getElementById('attPhotoInput').addEventListener('change', async function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      capturedBase64 = await compressImageToBase64(file, 720, 0.72);
      var prev = document.getElementById('attPhotoPreview');
      prev.src = capturedBase64;
      prev.classList.remove('hidden');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('attSubmitBtn').addEventListener('click', async function () {
    if (!capturedBase64) {
      showToast('Ambil foto selfie terlebih dahulu.', 'error');
      return;
    }

    try {
      if (currentMode === 'mid') {
        var resMid = await apiCall('midAttendance', {
          user_id: u.user_id,
          absen_id: act ? act.absen_id : '',
          foto_base64: capturedBase64
        }, 'Mengirim Absen Tengah...');
        showToast(resMid.message, 'success');
      } else {
        if (STATE.attLat === null || STATE.attLng === null) {
          showToast('GPS belum terkunci. Aktifkan lokasi & klik Perbarui GPS.', 'error');
          return;
        }
        var reason = document.getElementById('attReasonInput').value.trim();
        var radius = Number(office.radius_meter || 150);
        if (STATE.attDistance > radius && !reason) {
          showToast('Anda berada di luar radius kantor. Wajib isi alasan.', 'error');
          return;
        }

        if (currentMode === 'in') {
          var resIn = await apiCall('clockIn', {
            user_id: u.user_id,
            shift: isShiftCategory ? document.getElementById('attShiftSelect').value : u.kategori_jadwal,
            latitude: STATE.attLat,
            longitude: STATE.attLng,
            alasan_masuk: reason,
            foto_base64: capturedBase64
          }, 'Mengirim Absen Masuk...');
          showToast(resIn.message, 'success');
        } else {
          var resOut = await apiCall('clockOut', {
            user_id: u.user_id,
            absen_id: act ? act.absen_id : '',
            latitude: STATE.attLat,
            longitude: STATE.attLng,
            alasan_pulang: reason,
            foto_base64: capturedBase64
          }, 'Mengirim Absen Pulang...');
          showToast(resOut.message, 'success');
        }
      }
      closeModal();
      await refreshDashboard(u.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  syncModeUI();
}

function initAttMap(office) {
  var container = document.getElementById('attMiniMap');
  if (!container) return;
  if (STATE.attMap) {
    STATE.attMap.remove();
    STATE.attMap = null;
  }
  var lat = Number(office.latitude || -2.2099);
  var lng = Number(office.longitude || 113.9191);
  var rad = Number(office.radius_meter || 150);

  STATE.attMap = L.map('attMiniMap', { zoomControl: false }).setView([lat, lng], 16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(STATE.attMap);

  L.marker([lat, lng]).addTo(STATE.attMap).bindPopup('Titik Kantor');
  L.circle([lat, lng], { radius: rad, color: '#C82333', fillColor: '#C82333', fillOpacity: 0.12 }).addTo(STATE.attMap);
}

function locateUserForAttendance(office) {
  var statusEl = document.getElementById('attGpsStatus');
  var reasonWrap = document.getElementById('attReasonWrap');
  if (!navigator.geolocation) {
    statusEl.textContent = 'Browser tidak mendukung GPS.';
    return;
  }

  statusEl.textContent = 'Mengambil lokasi GPS akurat...';
  navigator.geolocation.getCurrentPosition(
    function (pos) {
      STATE.attLat = pos.coords.latitude;
      STATE.attLng = pos.coords.longitude;
      var dist = calculateDistanceMeters_(office.latitude, office.longitude, STATE.attLat, STATE.attLng);
      STATE.attDistance = dist;
      var rad = Number(office.radius_meter || 150);
      var inRadius = dist <= rad;

      if (STATE.attMap) {
        L.circleMarker([STATE.attLat, STATE.attLng], {
          radius: 8,
          color: '#0f172a',
          fillColor: inRadius ? '#10b981' : '#ef4444',
          fillOpacity: 1
        }).addTo(STATE.attMap).bindPopup('Posisi Anda (' + dist + ' m)');
        STATE.attMap.setView([STATE.attLat, STATE.attLng], 16);
      }

      if (inRadius) {
        statusEl.className = 'rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800';
        statusEl.textContent = '✓ Dalam Radius Kantor (' + dist + ' m / batas ' + rad + ' m)';
        reasonWrap.classList.add('hidden');
      } else {
        statusEl.className = 'rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700';
        statusEl.textContent = '⚠ Di Luar Radius Kantor (' + dist + ' m > ' + rad + ' m) — Alasan wajib diisi';
        reasonWrap.classList.remove('hidden');
      }
    },
    function (err) {
      statusEl.className = 'rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700';
      statusEl.textContent = 'Gagal membaca GPS: ' + err.message;
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

function calculateDistanceMeters_(a, b, c, d) {
  return calculateDistanceMeters(a, b, c, d);
}

// ============================================================================
// MODAL TIME OFF (CUTI / IZIN / SAKIT UU NO. 27 TAHUN 2026) & OVERTIME
// ============================================================================

function openTimeOffModal() {
  var u = STATE.user;
  var today = (STATE.dashboard && STATE.dashboard.today && STATE.dashboard.today.tanggal) || new Date().toISOString().slice(0, 10);

  var html =
    '<form id="timeOffForm" class="space-y-3.5">' +
      '<div class="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">' +
        'Sisa Cuti Tahunan: <strong class="text-brand">' + escapeHtml(u.sisa_cuti_tahunan || 0) + ' hari</strong> • ' +
        'Istirahat Panjang: <strong>' + escapeHtml(u.hak_istirahat_panjang || 0) + ' hari</strong>' +
      '</div>' +

      '<div>' +
        '<label class="mb-1 block text-xs font-bold text-slate-600">Jenis Pengajuan</label>' +
        '<select id="toJenis" required class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold">' +
          '<option value="Cuti Tahunan">Cuti Tahunan (Potong Jatah Cuti)</option>' +
          '<option value="Istirahat Panjang">Istirahat Panjang (Kelipatan 5 Thn - 30 Hari)</option>' +
          '<option value="Cuti Khusus UU 27/2026">Cuti Khusus UU No. 27 Tahun 2026 (Tanpa Potong Cuti)</option>' +
          '<option value="Izin Tidak Masuk">Izin Tidak Masuk Kerja (Otomatis Potong Cuti Tahunan)</option>' +
          '<option value="Izin Sakit">Izin Sakit (Potong Uang Makan, >2 Hari Wajib Surat Dokter)</option>' +
        '</select>' +
      '</div>' +

      '<div id="toKategoriUUWrap" class="hidden">' +
        '<label class="mb-1 block text-xs font-bold text-slate-600">Kategori Cuti Khusus (UU No. 27 Tahun 2026)</label>' +
        '<select id="toKategoriUU" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold">' +
          CUTI_KHUSUS_UU27.map(function (k) { return '<option value="' + escapeHtml(k) + '">' + escapeHtml(k) + '</option>'; }).join('') +
        '</select>' +
      '</div>' +

      '<div class="grid grid-cols-2 gap-3">' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Tanggal Mulai</label>' +
        '<input id="toStart" type="date" value="' + today + '" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Tanggal Selesai</label>' +
        '<input id="toEnd" type="date" value="' + today + '" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /></div>' +
      '</div>' +

      '<div id="toDoctorAlert" class="hidden rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">' +
        '⚠ Pengajuan Izin Sakit lebih dari 2 hari (> 2 hari) WAJIB mengunggah Surat Keterangan Dokter (PDF/JPG).' +
      '</div>' +

      '<div>' +
        '<label class="mb-1 block text-xs font-bold text-slate-600">Keterangan / Alasan</label>' +
        '<textarea id="toKet" rows="2" required placeholder="Tuliskan detail keperluan cuti/izin..." class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"></textarea>' +
      '</div>' +

      '<div>' +
        '<label class="mb-1 block text-xs font-bold text-slate-600">Lampiran Dokumen / Surat Dokter (PDF / JPG / PNG)</label>' +
        '<input id="toFile" type="file" accept="application/pdf,image/*" class="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs" />' +
        '<p id="toFileStatus" class="mt-1 text-[11px] text-slate-400">Opsional (Wajib jika Izin Sakit &gt; 2 hari)</p>' +
      '</div>' +

      '<button type="submit" class="w-full rounded-xl bg-brand py-3 text-sm font-extrabold text-white hover:bg-brand-dark">Kirim Pengajuan</button>' +
    '</form>';

  openModal('Pengajuan Time Off (Cuti / Izin / Sakit)', html);

  var jenisEl = document.getElementById('toJenis');
  var startEl = document.getElementById('toStart');
  var endEl = document.getElementById('toEnd');
  var uuWrap = document.getElementById('toKategoriUUWrap');
  var docAlert = document.getElementById('toDoctorAlert');
  var fileInput = document.getElementById('toFile');
  var attachmentBase64 = '';
  var attachmentMime = '';

  function checkLeaveRules() {
    uuWrap.classList.toggle('hidden', jenisEl.value !== 'Cuti Khusus UU 27/2026');
    var s = new Date(startEl.value);
    var e = new Date(endEl.value);
    var days = (!isNaN(s) && !isNaN(e) && e >= s) ? Math.floor((e - s) / 86400000) + 1 : 0;
    var needDoc = (jenisEl.value === 'Izin Sakit' && days > 2);
    docAlert.classList.toggle('hidden', !needDoc);
  }

  jenisEl.addEventListener('change', checkLeaveRules);
  startEl.addEventListener('change', checkLeaveRules);
  endEl.addEventListener('change', checkLeaveRules);

  fileInput.addEventListener('change', async function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) {
      attachmentBase64 = '';
      attachmentMime = '';
      return;
    }
    try {
      if (f.type.indexOf('image/') === 0) {
        attachmentBase64 = await compressImageToBase64(f, 1080, 0.8);
        attachmentMime = 'image/jpeg';
      } else {
        attachmentBase64 = await readFileAsBase64(f);
        attachmentMime = f.type || 'application/pdf';
      }
      document.getElementById('toFileStatus').textContent = '✓ Siap diunggah: ' + f.name;
      document.getElementById('toFileStatus').className = 'mt-1 text-[11px] font-bold text-emerald-700';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('timeOffForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var s = new Date(startEl.value);
    var end = new Date(endEl.value);
    var days = Math.floor((end - s) / 86400000) + 1;
    if (jenisEl.value === 'Izin Sakit' && days > 2 && !attachmentBase64) {
      showToast('Izin Sakit > 2 hari wajib melampirkan Surat Keterangan Dokter.', 'error');
      return;
    }

    try {
      var res = await apiCall('submitLeave', {
        user_id: u.user_id,
        jenis_pengajuan: jenisEl.value,
        kategori_cuti_uu: jenisEl.value === 'Cuti Khusus UU 27/2026' ? document.getElementById('toKategoriUU').value : '',
        tanggal_mulai: startEl.value,
        tanggal_selesai: endEl.value,
        keterangan: document.getElementById('toKet').value.trim(),
        lampiran_base64: attachmentBase64,
        lampiran_mime: attachmentMime
      }, 'Mengirim pengajuan...');
      closeModal();
      showToast(res.message, 'success');
      await refreshDashboard(u.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function openOvertimeModal() {
  var u = STATE.user;
  var today = (STATE.dashboard && STATE.dashboard.today && STATE.dashboard.today.tanggal) || new Date().toISOString().slice(0, 10);
  var infoText = u.kategori_jadwal === 'Office'
    ? 'Kategori <strong>Office</strong>: Akumulasi lembur disetujui > 7 jam otomatis dikonversi menjadi <strong>+1 hari Cuti Tahunan</strong> (tidak dibayar uang lembur).'
    : 'Kategori <strong>' + escapeHtml(u.kategori_jadwal) + '</strong>: Upah lembur dihitung sesuai UU No. 27/2026 ((Gaji Pokok + Tunjangan Tetap) / 173). Batas maks 4 jam/hari &amp; 18 jam/minggu.';

  openModal('Pengajuan Lembur (Overtime)',
    '<form id="overtimeForm" class="space-y-3.5">' +
      '<div class="rounded-xl bg-blue-50 p-3 text-xs text-blue-900">' + infoText + '</div>' +
      '<div><label class="mb-1 block text-xs font-bold text-slate-600">Tanggal Lembur</label>' +
      '<input id="otDate" type="date" value="' + today + '" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /></div>' +
      '<div class="grid grid-cols-2 gap-3">' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Jam Mulai</label>' +
        '<input id="otStart" type="time" value="16:00" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Jam Selesai</label>' +
        '<input id="otEnd" type="time" value="18:00" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /></div>' +
      '</div>' +
      '<div><label class="mb-1 block text-xs font-bold text-slate-600">Perintah Lembur Digital / Nomor SPL (Wajib)</label>' +
      '<input id="otOrder" type="text" required placeholder="Contoh: SPL-012 / Instruksi Supervisor Produksi" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></div>' +
      '<button type="submit" class="w-full rounded-xl bg-brand py-3 text-sm font-extrabold text-white hover:bg-brand-dark">Kirim Pengajuan Lembur</button>' +
    '</form>'
  );

  document.getElementById('overtimeForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var res = await apiCall('submitOvertime', {
        user_id: u.user_id,
        tanggal: document.getElementById('otDate').value,
        jam_mulai: document.getElementById('otStart').value,
        jam_selesai: document.getElementById('otEnd').value,
        perintah_lembur: document.getElementById('otOrder').value.trim()
      }, 'Mengirim pengajuan lembur...');
      closeModal();
      showToast(res.message, 'success');
      await refreshDashboard(u.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ============================================================================
// ADMIN DESKTOP DASHBOARD
// ============================================================================

function renderAdminChrome() {
  var d = STATE.dashboard;
  var u = STATE.user;
  document.getElementById('adminSidebarCompany').textContent = (d.office && d.office.nama_perusahaan) || 'TalentaX HRIS';
  document.getElementById('adminTopName').textContent = u.nama_lengkap;
  document.getElementById('adminTopAvatar').src = getAvatarUrl(u.foto_profil, u.nama_lengkap);

  var pendingTotal = d.admin ? (d.admin.pending_leaves_count + d.admin.pending_overtimes_count) : 0;
  var badge = document.getElementById('adminApprovalBadge');
  if (pendingTotal > 0) {
    badge.textContent = pendingTotal;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function renderAdminSection(section) {
  STATE.activeAdminSection = section;
  document.querySelectorAll('.admin-nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-admin-section') === section);
  });

  var titles = {
    Overview: ['Monitoring Real-time', 'Pantau kehadiran harian, pelanggaran absen tengah & status operasional'],
    Approvals: ['Approval Cuti, Izin & Lembur', 'Persetujuan digital sesuai UU No. 27 Tahun 2026'],
    Attendance: ['Rekap Absensi & Ekspor PDF Kop Surat', 'Log kehadiran 3 titik (Masuk, Tengah, Pulang) & denda'],
    Users: ['Manajemen Karyawan & Masa Kerja', 'Data pegawai, masa kerja real-time, kuota cuti & komponen gaji'],
    Holidays: ['Kalender Libur & Cuti Bersama', 'Atur Libur Nasional & Cuti Bersama (Minggu otomatis libur)'],
    OfficeMap: ['Pengaturan Kantor & Geofencing Leaflet.js', 'Atur titik GPS kantor, radius absensi & identitas kop surat'],
    Payroll: ['Payroll Kalkulator & Potongan BPJS', 'Perhitungan otomatis Gaji, Uang Makan, Lembur UU 27/2026, Denda & BPJS'],
    Announcements: ['Pengumuman Perusahaan', 'Publikasikan informasi penting ke beranda karyawan']
  };
  var meta = titles[section] || titles.Overview;
  document.getElementById('adminPageTitle').textContent = meta[0];
  document.getElementById('adminPageSub').textContent = meta[1];

  if (section === 'Overview') renderAdminOverview();
  else if (section === 'Approvals') renderAdminApprovals();
  else if (section === 'Attendance') renderAdminAttendance();
  else if (section === 'Users') renderAdminUsers();
  else if (section === 'Holidays') renderAdminHolidays();
  else if (section === 'OfficeMap') renderAdminOfficeMap();
  else if (section === 'Payroll') renderAdminPayroll();
  else if (section === 'Announcements') renderAdminAnnouncements();
}

function renderAdminOverview() {
  var adm = STATE.dashboard.admin;
  var todayYMD = STATE.dashboard.today.tanggal;
  var activeUsers = adm.users.filter(function (u) { return String(u.status_akun).toLowerCase() === 'aktif'; });
  var todayAtt = adm.all_attendance.filter(function (a) { return a.tanggal === todayYMD; });
  var presentToday = todayAtt.filter(function (a) { return Boolean(a.jam_masuk); }).length;
  var lateToday = todayAtt.filter(function (a) { return Number(a.menit_terlambat || 0) > 10; }).length;
  var pendingTotal = adm.pending_leaves_count + adm.pending_overtimes_count;

  var html =
    '<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">' +
      kpiCard('Karyawan Aktif', activeUsers.length, 'Total seluruh divisi', 'text-slate-800') +
      kpiCard('Hadir Hari Ini', presentToday, formatDateID(todayYMD), 'text-emerald-600') +
      kpiCard('Terlambat > 10 Mnt', lateToday, 'Denda Rp 10.000 / kejadian', 'text-red-600') +
      kpiCard('Menunggu Approval', pendingTotal, adm.pending_leaves_count + ' Cuti/Izin • ' + adm.pending_overtimes_count + ' Lembur', 'text-amber-600') +
    '</div>' +

    '<div class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-xs">' +
      '<div>' +
        '<h3 class="text-sm font-extrabold text-slate-800">Tindakan Kepatuhan Otomatis</h3>' +
        '<p class="text-xs text-slate-500">Jalankan audit absensi harian (denda tidak absen masuk/pulang &amp; potong cuti absen tengah CHF) atau sinkronkan kuota cuti tahunan/istirahat panjang.</p>' +
      '</div>' +
      '<div class="flex flex-wrap gap-2">' +
        '<input id="auditDateInput" type="date" value="' + todayYMD + '" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />' +
        '<button id="runAuditBtn" type="button" class="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-slate-900">Audit Absensi Tanggal Ini</button>' +
        '<button id="syncLeaveQuotaBtn" type="button" class="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark">Sinkron Kuota Cuti UU 27/2026</button>' +
      '</div>' +
    '</div>' +

    '<div class="mt-6 rounded-2xl bg-white p-5 shadow-xs">' +
      '<h3 class="mb-3 text-sm font-extrabold text-slate-800">Kehadiran Real-time Hari Ini (' + formatDateID(todayYMD) + ')</h3>' +
      '<div class="overflow-x-auto">' +
        '<table class="tx-table"><thead><tr><th>Karyawan</th><th>Divisi / Kategori</th><th>Shift</th><th>Masuk</th><th>Absen Tengah</th><th>Pulang</th><th>Status</th></tr></thead><tbody>' +
        (todayAtt.length === 0
          ? '<tr><td colspan="7" class="text-center text-slate-400">Belum ada karyawan yang absen hari ini.</td></tr>'
          : todayAtt.map(function (r) {
              return (
                '<tr>' +
                  '<td><div class="font-bold text-slate-800">' + escapeHtml(r.nama_lengkap) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(r.user_id) + '</div></td>' +
                  '<td><div>' + escapeHtml(r.divisi) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(r.kategori_jadwal) + '</div></td>' +
                  '<td><span class="badge-pill bg-slate-100 text-slate-700">' + escapeHtml(r.shift) + '</span></td>' +
                  '<td><strong>' + escapeHtml(r.jam_masuk || '-') + '</strong>' + (Number(r.menit_terlambat) > 0 ? '<div class="text-[10px] text-red-600">Telat ' + r.menit_terlambat + ' mnt</div>' : '') + '</td>' +
                  '<td><strong>' + escapeHtml(r.jam_absen_tengah || '-') + '</strong><div class="text-[10px] text-slate-400">' + escapeHtml(r.status_absen_tengah) + '</div></td>' +
                  '<td><strong>' + escapeHtml(r.jam_pulang || '-') + '</strong></td>' +
                  '<td>' + (r.jam_pulang ? '<span class="badge-pill badge-approved">Selesai</span>' : '<span class="badge-pill badge-pending">Bertugas</span>') + '</td>' +
                '</tr>'
              );
            }).join('')) +
        '</tbody></table>' +
      '</div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  document.getElementById('runAuditBtn').addEventListener('click', async function () {
    var tgl = document.getElementById('auditDateInput').value;
    try {
      var res = await apiCall('auditDailyAttendance', { admin_id: STATE.user.user_id, tanggal: tgl }, 'Menjalankan audit harian...');
      showToast(res.message, 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('syncLeaveQuotaBtn').addEventListener('click', async function () {
    if (!confirm('Sinkronkan jatah Cuti Tahunan (12 hari bagi masa kerja > 12 bln) dan Istirahat Panjang (30 hari kelipatan 5 thn)?')) return;
    try {
      var res = await apiCall('syncAnnualLeaveQuota', { admin_id: STATE.user.user_id, tahun: new Date().getFullYear() }, 'Menyinkronkan kuota cuti...');
      showToast(res.message, 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function kpiCard(title, value, sub, valueColor) {
  return (
    '<div class="rounded-2xl bg-white p-5 shadow-xs">' +
      '<p class="text-xs font-bold uppercase tracking-wider text-slate-400">' + escapeHtml(title) + '</p>' +
      '<p class="mt-2 text-3xl font-extrabold ' + (valueColor || 'text-slate-800') + '">' + escapeHtml(value) + '</p>' +
      '<p class="mt-1 text-xs text-slate-500">' + escapeHtml(sub) + '</p>' +
    '</div>'
  );
}

function renderAdminApprovals() {
  var adm = STATE.dashboard.admin;
  var leaves = adm.all_leaves;
  var overtimes = adm.all_overtimes;

  var html =
    '<div class="space-y-6">' +
      '<div class="rounded-2xl bg-white p-5 shadow-xs">' +
        '<h3 class="mb-3 text-sm font-extrabold text-slate-800">Pengajuan Cuti, Izin Tidak Masuk &amp; Izin Sakit</h3>' +
        '<div class="overflow-x-auto"><table class="tx-table"><thead><tr><th>Karyawan</th><th>Jenis</th><th>Tanggal</th><th>Hari Kerja</th><th>Keterangan &amp; Lampiran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        (leaves.length === 0
          ? '<tr><td colspan="7" class="text-center text-slate-400">Belum ada data pengajuan cuti/izin.</td></tr>'
          : leaves.map(function (l) {
              var bCls = l.status_approval === 'Approved' ? 'badge-approved' : (l.status_approval === 'Rejected' ? 'badge-rejected' : 'badge-pending');
              return (
                '<tr>' +
                  '<td><div class="font-bold text-slate-800">' + escapeHtml(l.nama_lengkap) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(l.user_id) + '</div></td>' +
                  '<td><div class="font-semibold">' + escapeHtml(l.jenis_pengajuan) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(l.kategori_cuti_uu || '-') + '</div></td>' +
                  '<td>' + escapeHtml(formatDateID(l.tanggal_mulai)) + ' – ' + escapeHtml(formatDateID(l.tanggal_selesai)) + '</td>' +
                  '<td>' + escapeHtml(l.jumlah_hari_kerja) + ' hr' + (Number(l.potong_jatah_cuti) > 0 ? '<div class="text-[10px] text-red-600">Potong cuti: ' + l.potong_jatah_cuti + '</div>' : '') + '</td>' +
                  '<td><div>' + escapeHtml(l.keterangan) + '</div>' + (l.lampiran_url ? '<a href="' + escapeHtml(l.lampiran_url) + '" target="_blank" rel="noopener" class="text-[11px] font-bold text-brand underline">Lihat Lampiran</a>' : '') + '</td>' +
                  '<td><span class="badge-pill ' + bCls + '">' + escapeHtml(l.status_approval) + '</span></td>' +
                  '<td>' + (l.status_approval === 'Pending'
                    ? '<div class="flex gap-1.5"><button data-app-leave="' + escapeHtml(l.pengajuan_id) + '" data-dec="Approved" class="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700">Approve</button><button data-app-leave="' + escapeHtml(l.pengajuan_id) + '" data-dec="Rejected" class="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700">Reject</button></div>'
                    : '<span class="text-slate-400">Selesai</span>') + '</td>' +
                '</tr>'
              );
            }).join('')) +
        '</tbody></table></div>' +
      '</div>' +

      '<div class="rounded-2xl bg-white p-5 shadow-xs">' +
        '<h3 class="mb-3 text-sm font-extrabold text-slate-800">Pengajuan Lembur (UU No. 27 Tahun 2026)</h3>' +
        '<div class="overflow-x-auto"><table class="tx-table"><thead><tr><th>Karyawan</th><th>Kategori</th><th>Tanggal &amp; Jam</th><th>Total</th><th>Perintah Lembur</th><th>Kompensasi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        (overtimes.length === 0
          ? '<tr><td colspan="8" class="text-center text-slate-400">Belum ada pengajuan lembur.</td></tr>'
          : overtimes.map(function (o) {
              var bCls = o.status_approval === 'Approved' ? 'badge-approved' : (o.status_approval === 'Rejected' ? 'badge-rejected' : 'badge-pending');
              var comp = o.kategori_jadwal === 'Office'
                ? 'Konversi Cuti (' + (o.konversi_cuti_office || 0) + ' hr)'
                : formatRupiah(o.upah_lembur_rp);
              return (
                '<tr>' +
                  '<td><div class="font-bold text-slate-800">' + escapeHtml(o.nama_lengkap) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(o.user_id) + '</div></td>' +
                  '<td>' + escapeHtml(o.kategori_jadwal) + '</td>' +
                  '<td><div>' + escapeHtml(formatDateID(o.tanggal)) + ' (' + escapeHtml(o.jenis_hari) + ')</div><div class="text-[10px] text-slate-400">' + escapeHtml(o.jam_mulai + ' - ' + o.jam_selesai) + '</div></td>' +
                  '<td class="font-bold">' + escapeHtml(o.total_jam_lembur) + ' jam</td>' +
                  '<td>' + escapeHtml(o.perintah_lembur) + '</td>' +
                  '<td class="font-bold text-emerald-700">' + escapeHtml(comp) + '</td>' +
                  '<td><span class="badge-pill ' + bCls + '">' + escapeHtml(o.status_approval) + '</span></td>' +
                  '<td>' + (o.status_approval === 'Pending'
                    ? '<div class="flex gap-1.5"><button data-app-ot="' + escapeHtml(o.lembur_id) + '" data-dec="Approved" class="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700">Approve</button><button data-app-ot="' + escapeHtml(o.lembur_id) + '" data-dec="Rejected" class="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700">Reject</button></div>'
                    : '<span class="text-slate-400">Selesai</span>') + '</td>' +
                '</tr>'
              );
            }).join('')) +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  document.querySelectorAll('[data-app-leave]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      try {
        var res = await apiCall('approveLeave', {
          admin_id: STATE.user.user_id,
          pengajuan_id: btn.getAttribute('data-app-leave'),
          status_approval: btn.getAttribute('data-dec')
        }, 'Memproses approval cuti...');
        showToast(res.message, 'success');
        await refreshDashboard(STATE.user.user_id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-app-ot]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      try {
        var res = await apiCall('approveOvertime', {
          admin_id: STATE.user.user_id,
          lembur_id: btn.getAttribute('data-app-ot'),
          status_approval: btn.getAttribute('data-dec')
        }, 'Memproses approval lembur...');
        showToast(res.message, 'success');
        await refreshDashboard(STATE.user.user_id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function renderAdminAttendance() {
  var adm = STATE.dashboard.admin;
  var today = STATE.dashboard.today.tanggal;
  var monthStart = today.slice(0, 8) + '01';

  var html =
    '<div class="space-y-4">' +
      '<div class="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-white p-5 shadow-xs">' +
        '<div class="flex flex-wrap items-end gap-3">' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-500">Dari Tanggal</label><input id="fltStart" type="date" value="' + monthStart + '" class="rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-500">Sampai Tanggal</label><input id="fltEnd" type="date" value="' + today + '" class="rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-500">Divisi</label><select id="fltDivisi" class="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="">Semua Divisi</option>' + DIVISI_LIST.map(function (d) { return '<option value="' + escapeHtml(d) + '">' + escapeHtml(d) + '</option>'; }).join('') + '</select></div>' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-500">Kategori</label><select id="fltKat" class="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="">Semua Kategori</option>' + KATEGORI_JADWAL_LIST.map(function (k) { return '<option value="' + escapeHtml(k) + '">' + escapeHtml(k) + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<button id="exportAttPdfBtn" type="button" class="rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-dark">📄 Ekspor Rekap Absensi &amp; Lembur PDF</button>' +
      '</div>' +
      '<div class="rounded-2xl bg-white p-5 shadow-xs overflow-x-auto" id="adminAttTableWrap"></div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  function getFilteredRows() {
    var s = document.getElementById('fltStart').value;
    var e = document.getElementById('fltEnd').value;
    var dv = document.getElementById('fltDivisi').value;
    var kt = document.getElementById('fltKat').value;
    return adm.all_attendance.filter(function (r) {
      if (s && r.tanggal < s) return false;
      if (e && r.tanggal > e) return false;
      if (dv && r.divisi !== dv) return false;
      if (kt && r.kategori_jadwal !== kt) return false;
      return true;
    });
  }

  function renderTable() {
    var rows = getFilteredRows();
    var wrap = document.getElementById('adminAttTableWrap');
    if (rows.length === 0) {
      wrap.innerHTML = '<p class="py-6 text-center text-xs text-slate-400">Tidak ada log absensi pada filter yang dipilih.</p>';
      return;
    }

    wrap.innerHTML =
      '<table class="tx-table"><thead><tr><th>Tanggal</th><th>Karyawan</th><th>Shift</th><th>Masuk &amp; Foto</th><th>Tengah &amp; Foto</th><th>Pulang &amp; Foto</th><th>Radius</th><th>Denda &amp; Potong Cuti</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var denda = Number(r.denda_telat || 0) + Number(r.denda_tidak_absen_masuk || 0) + Number(r.denda_tidak_absen_pulang || 0);
        return (
          '<tr>' +
            '<td><div class="font-bold">' + escapeHtml(formatDateID(r.tanggal)) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(r.hari + ' • ' + r.status_hari) + '</div></td>' +
            '<td><div class="font-bold text-slate-800">' + escapeHtml(r.nama_lengkap) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(r.kategori_jadwal) + '</div></td>' +
            '<td>' + escapeHtml(r.shift) + '</td>' +
            '<td><strong>' + escapeHtml(r.jam_masuk || '-') + '</strong>' + (r.foto_masuk ? ' <button data-view-img="' + escapeHtml(r.foto_masuk) + '" class="text-[10px] font-bold text-brand underline">Foto</button>' : '') + (Number(r.menit_terlambat) > 0 ? '<div class="text-[10px] text-red-600">Telat ' + r.menit_terlambat + ' mnt</div>' : '') + '</td>' +
            '<td><strong>' + escapeHtml(r.jam_absen_tengah || '-') + '</strong>' + (r.foto_tengah ? ' <button data-view-img="' + escapeHtml(r.foto_tengah) + '" class="text-[10px] font-bold text-brand underline">Foto</button>' : '') + '<div class="text-[10px] text-slate-400">' + escapeHtml(r.status_absen_tengah) + '</div></td>' +
            '<td><strong>' + escapeHtml(r.jam_pulang || '-') + '</strong>' + (r.foto_pulang ? ' <button data-view-img="' + escapeHtml(r.foto_pulang) + '" class="text-[10px] font-bold text-brand underline">Foto</button>' : '') + '<div class="text-[10px] text-slate-400">' + escapeHtml(r.total_durasi_kerja || 0) + ' mnt</div></td>' +
            '<td><div class="text-[11px] font-semibold">' + escapeHtml(r.status_radius_masuk) + '</div>' + (r.alasan_masuk ? '<div class="text-[10px] text-amber-700">' + escapeHtml(r.alasan_masuk) + '</div>' : '') + '</td>' +
            '<td>' + (denda > 0 ? '<div class="font-bold text-red-600">' + formatRupiah(denda) + '</div>' : '<span class="text-slate-400">Rp 0</span>') + (Number(r.potong_cuti_absen_tengah) === 1 ? '<div class="text-[10px] font-bold text-amber-700">Potong 1 Cuti</div>' : '') + '</td>' +
          '</tr>'
        );
      }).join('') +
      '</tbody></table>';

    wrap.querySelectorAll('[data-view-img]').forEach(function (b) {
      b.addEventListener('click', function () {
        openImageModal('Bukti Foto Absensi', b.getAttribute('data-view-img'));
      });
    });
  }

  ['fltStart', 'fltEnd', 'fltDivisi', 'fltKat'].forEach(function (id) {
    document.getElementById(id).addEventListener('change', renderTable);
  });

  document.getElementById('exportAttPdfBtn').addEventListener('click', function () {
    var rows = getFilteredRows();
    var s = document.getElementById('fltStart').value;
    var e = document.getElementById('fltEnd').value;
    var ots = adm.all_overtimes.filter(function (o) {
      return o.status_approval === 'Approved' && (!s || o.tanggal >= s) && (!e || o.tanggal <= e);
    });
    exportAttendanceRecapPDF(rows, ots, formatDateID(s) + ' s.d. ' + formatDateID(e), STATE.dashboard.office);
  });

  renderTable();
}

function renderAdminUsers() {
  var users = STATE.dashboard.admin.users;

  var html =
    '<div class="space-y-4">' +
      '<div class="flex items-center justify-between rounded-2xl bg-white p-5 shadow-xs">' +
        '<div><h3 class="text-sm font-extrabold text-slate-800">Daftar Karyawan (' + users.length + ')</h3><p class="text-xs text-slate-500">Masa kerja real-time dihitung otomatis dari tanggal mulai kerja.</p></div>' +
        '<button id="addUserBtn" type="button" class="rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-dark">+ Tambah Karyawan</button>' +
      '</div>' +
      '<div class="rounded-2xl bg-white p-5 shadow-xs overflow-x-auto">' +
        '<table class="tx-table"><thead><tr><th>Karyawan</th><th>Divisi &amp; Kategori</th><th>Masa Kerja Real-time</th><th>Cuti / Istirahat Pjg</th><th>Gaji Pokok + Tetap</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        users.map(function (u, idx) {
          return (
            '<tr>' +
              '<td><div class="flex items-center gap-2.5"><img src="' + escapeHtml(getAvatarUrl(u.foto_profil, u.nama_lengkap)) + '" class="h-8 w-8 rounded-full object-cover" /><div><div class="font-bold text-slate-800">' + escapeHtml(u.nama_lengkap) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(u.user_id + ' • ' + u.jabatan) + '</div></div></div></td>' +
              '<td><div>' + escapeHtml(u.divisi) + '</div><div class="text-[10px] font-semibold text-brand">' + escapeHtml(u.kategori_jadwal) + '</div></td>' +
              '<td><div class="font-semibold">' + escapeHtml(u.masa_kerja_realtime) + '</div><div class="text-[10px] text-slate-400">Mulai: ' + escapeHtml(formatDateID(u.tanggal_mulai_kerja)) + '</div></td>' +
              '<td><div>Tahunan: <strong>' + escapeHtml(u.sisa_cuti_tahunan) + ' hr</strong></div><div class="text-[10px] text-slate-500">Istirahat Pjg: ' + escapeHtml(u.hak_istirahat_panjang) + ' hr | OT Office: ' + escapeHtml(u.saldo_menit_overtime_office || 0) + ' mnt</div></td>' +
              '<td><div class="font-bold">' + formatRupiah(Number(u.gaji_pokok || 0) + Number(u.tunjangan_tetap || 0)) + '</div><div class="text-[10px] text-slate-400">Makan: ' + formatRupiah(u.uang_makan_harian) + '/hr</div></td>' +
              '<td><span class="badge-pill ' + (u.status_akun === 'Aktif' ? 'badge-approved' : 'badge-rejected') + '">' + escapeHtml(u.status_akun) + '</span></td>' +
              '<td><div class="flex gap-1.5"><button data-edit-user="' + idx + '" class="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold hover:bg-slate-50">Edit</button><button data-del-user="' + escapeHtml(u.user_id) + '" class="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100">Nonaktif</button></div></td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody></table>' +
      '</div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  document.getElementById('addUserBtn').addEventListener('click', function () {
    openUserFormModal(null);
  });
  document.querySelectorAll('[data-edit-user]').forEach(function (b) {
    b.addEventListener('click', function () {
      openUserFormModal(users[Number(b.getAttribute('data-edit-user'))]);
    });
  });
  document.querySelectorAll('[data-del-user]').forEach(function (b) {
    b.addEventListener('click', async function () {
      var uid = b.getAttribute('data-del-user');
      if (!confirm('Nonaktifkan akun karyawan ' + uid + '?')) return;
      try {
        var res = await apiCall('deleteUser', { admin_id: STATE.user.user_id, user_id: uid }, 'Menonaktifkan akun...');
        showToast(res.message, 'success');
        await refreshDashboard(STATE.user.user_id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function openUserFormModal(u) {
  var isEdit = Boolean(u);
  var today = new Date().toISOString().slice(0, 10);
  var html =
    '<form id="userForm" class="space-y-3">' +
      '<div class="grid grid-cols-2 gap-3">' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">User ID / NIP</label><input id="ufId" type="text" required value="' + escapeHtml(isEdit ? u.user_id : '') + '" ' + (isEdit ? 'readonly class="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs"' : 'class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"') + ' /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Password ' + (isEdit ? '(Kosongkan jika tetap)' : '') + '</label><input id="ufPass" type="text" placeholder="' + (isEdit ? 'Biarkan kosong' : 'Default: 123456') + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
      '</div>' +
      '<div><label class="mb-1 block text-xs font-bold text-slate-600">Nama Lengkap</label><input id="ufName" type="text" required value="' + escapeHtml(isEdit ? u.nama_lengkap : '') + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
      '<div class="grid grid-cols-2 gap-3">' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Divisi</label><select id="ufDivisi" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">' + DIVISI_LIST.map(function (d) { return '<option value="' + escapeHtml(d) + '" ' + (isEdit && u.divisi === d ? 'selected' : '') + '>' + escapeHtml(d) + '</option>'; }).join('') + '</select></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Kategori Jadwal</label><select id="ufKat" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">' + KATEGORI_JADWAL_LIST.map(function (k) { return '<option value="' + escapeHtml(k) + '" ' + (isEdit && u.kategori_jadwal === k ? 'selected' : '') + '>' + escapeHtml(k) + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      '<div class="grid grid-cols-3 gap-3">' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Jabatan</label><input id="ufJab" type="text" required value="' + escapeHtml(isEdit ? u.jabatan : 'Staff') + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Role</label><select id="ufRole" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="karyawan" ' + (!isEdit || u.role === 'karyawan' ? 'selected' : '') + '>Karyawan</option><option value="admin" ' + (isEdit && u.role === 'admin' ? 'selected' : '') + '>Admin</option></select></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Mulai Kerja</label><input id="ufStart" type="date" required value="' + escapeHtml(isEdit ? u.tanggal_mulai_kerja : today) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
      '</div>' +
      '<div class="grid grid-cols-3 gap-3">' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Gaji Pokok (Rp)</label><input id="ufGapok" type="number" value="' + escapeHtml(isEdit ? u.gaji_pokok : 4500000) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Tunj. Tetap (Rp)</label><input id="ufTunj" type="number" value="' + escapeHtml(isEdit ? u.tunjangan_tetap : 1000000) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Uang Makan/Hr</label><input id="ufMakan" type="number" value="' + escapeHtml(isEdit ? u.uang_makan_harian : 35000) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
      '</div>' +
      '<div class="grid grid-cols-3 gap-3">' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Sisa Cuti (Hr)</label><input id="ufCuti" type="number" value="' + escapeHtml(isEdit ? u.sisa_cuti_tahunan : 12) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Istirahat Pjg</label><input id="ufPjg" type="number" value="' + escapeHtml(isEdit ? u.hak_istirahat_panjang : 0) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Status Akun</label><select id="ufStatus" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="Aktif" ' + (!isEdit || u.status_akun === 'Aktif' ? 'selected' : '') + '>Aktif</option><option value="Nonaktif" ' + (isEdit && u.status_akun === 'Nonaktif' ? 'selected' : '') + '>Nonaktif</option></select></div>' +
      '</div>' +
      '<button type="submit" class="w-full rounded-xl bg-brand py-3 text-sm font-extrabold text-white hover:bg-brand-dark">' + (isEdit ? 'Simpan Perubahan' : 'Tambah Karyawan') + '</button>' +
    '</form>';

  openModal(isEdit ? 'Edit Data Karyawan' : 'Tambah Karyawan Baru', html, true);

  document.getElementById('userForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var res = await apiCall('saveUser', {
        admin_id: STATE.user.user_id,
        user_id: document.getElementById('ufId').value.trim(),
        password: document.getElementById('ufPass').value,
        nama_lengkap: document.getElementById('ufName').value.trim(),
        divisi: document.getElementById('ufDivisi').value,
        kategori_jadwal: document.getElementById('ufKat').value,
        jabatan: document.getElementById('ufJab').value.trim(),
        role: document.getElementById('ufRole').value,
        tanggal_mulai_kerja: document.getElementById('ufStart').value,
        gaji_pokok: document.getElementById('ufGapok').value,
        tunjangan_tetap: document.getElementById('ufTunj').value,
        uang_makan_harian: document.getElementById('ufMakan').value,
        sisa_cuti_tahunan: document.getElementById('ufCuti').value,
        hak_istirahat_panjang: document.getElementById('ufPjg').value,
        status_akun: document.getElementById('ufStatus').value
      }, 'Menyimpan data karyawan...');
      closeModal();
      showToast(res.message, 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderAdminHolidays() {
  var holidays = STATE.dashboard.holidays || [];
  var html =
    '<div class="grid grid-cols-1 gap-5 lg:grid-cols-3">' +
      '<form id="holidayForm" class="rounded-2xl bg-white p-5 shadow-xs space-y-3 h-fit">' +
        '<h3 class="text-sm font-extrabold text-slate-800">Tambah / Edit Hari Libur</h3>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Tanggal</label><input id="hlDate" type="date" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Jenis Libur</label><select id="hlType" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="Libur Nasional">Libur Nasional</option><option value="Cuti Bersama">Cuti Bersama (Tidak Potong Cuti)</option></select></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Keterangan</label><input id="hlDesc" type="text" required placeholder="Contoh: Hari Raya Idul Fitri" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<button type="submit" class="w-full rounded-xl bg-brand py-2.5 text-xs font-bold text-white hover:bg-brand-dark">Simpan Hari Libur</button>' +
      '</form>' +

      '<div class="lg:col-span-2 rounded-2xl bg-white p-5 shadow-xs">' +
        '<h3 class="mb-3 text-sm font-extrabold text-slate-800">Daftar Libur Nasional &amp; Cuti Bersama</h3>' +
        '<div class="overflow-x-auto"><table class="tx-table"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Jenis</th><th>Aksi</th></tr></thead><tbody>' +
        (holidays.length === 0
          ? '<tr><td colspan="4" class="text-center text-slate-400">Belum ada data libur.</td></tr>'
          : holidays.map(function (h) {
              return (
                '<tr>' +
                  '<td class="font-bold">' + escapeHtml(formatDateID(h.tanggal)) + '</td>' +
                  '<td>' + escapeHtml(h.keterangan_libur) + '</td>' +
                  '<td><span class="badge-pill ' + (h.jenis_libur === 'Cuti Bersama' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-brand') + '">' + escapeHtml(h.jenis_libur) + '</span></td>' +
                  '<td><button data-del-hl="' + escapeHtml(h.libur_id) + '" class="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100">Hapus</button></td>' +
                '</tr>'
              );
            }).join('')) +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  document.getElementById('holidayForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var res = await apiCall('saveHoliday', {
        admin_id: STATE.user.user_id,
        tanggal: document.getElementById('hlDate').value,
        jenis_libur: document.getElementById('hlType').value,
        keterangan_libur: document.getElementById('hlDesc').value.trim()
      }, 'Menyimpan hari libur...');
      showToast(res.message, 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-del-hl]').forEach(function (b) {
    b.addEventListener('click', async function () {
      try {
        var res = await apiCall('deleteHoliday', { admin_id: STATE.user.user_id, libur_id: b.getAttribute('data-del-hl') }, 'Menghapus...');
        showToast(res.message, 'success');
        await refreshDashboard(STATE.user.user_id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function renderAdminOfficeMap() {
  var off = STATE.dashboard.office || { nama_perusahaan: '', alamat_perusahaan: '', kontak_perusahaan: '', latitude: -2.2099, longitude: 113.9191, radius_meter: 150 };
  var html =
    '<div class="grid grid-cols-1 gap-5 lg:grid-cols-5">' +
      '<form id="officeForm" class="lg:col-span-2 rounded-2xl bg-white p-5 shadow-xs space-y-3 h-fit">' +
        '<h3 class="text-sm font-extrabold text-slate-800">Identitas Kop Surat &amp; Geofencing</h3>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Nama Perusahaan</label><input id="ofName" type="text" required value="' + escapeHtml(off.nama_perusahaan) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Alamat Perusahaan</label><textarea id="ofAddr" rows="2" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">' + escapeHtml(off.alamat_perusahaan) + '</textarea></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Kontak Perusahaan (Telp / Email)</label><input id="ofContact" type="text" required value="' + escapeHtml(off.kontak_perusahaan) + '" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div class="grid grid-cols-3 gap-2">' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-600">Latitude</label><input id="ofLat" type="number" step="any" required value="' + escapeHtml(off.latitude) + '" class="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-600">Longitude</label><input id="ofLng" type="number" step="any" required value="' + escapeHtml(off.longitude) + '" class="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-600">Radius (m)</label><input id="ofRad" type="number" min="10" required value="' + escapeHtml(off.radius_meter) + '" class="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>' +
        '</div>' +
        '<button type="submit" class="w-full rounded-xl bg-brand py-3 text-xs font-extrabold text-white hover:bg-brand-dark">Simpan Pengaturan Kantor</button>' +
      '</form>' +
      '<div class="lg:col-span-3 rounded-2xl bg-white p-5 shadow-xs">' +
        '<div class="mb-2 flex items-center justify-between">' +
          '<h3 class="text-sm font-extrabold text-slate-800">Peta Interaktif Titik Kantor (Klik / Geser Marker)</h3>' +
          '<button type="button" id="ofUseMyLocBtn" class="text-xs font-bold text-brand hover:underline">📍 Gunakan Lokasi Saya</button>' +
        '</div>' +
        '<div id="adminOfficeMap" class="h-[420px] w-full rounded-2xl border border-slate-200"></div>' +
      '</div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  setTimeout(function () {
    if (STATE.adminMap) {
      STATE.adminMap.remove();
      STATE.adminMap = null;
    }
    var lat = Number(off.latitude || -2.2099);
    var lng = Number(off.longitude || 113.9191);
    var rad = Number(off.radius_meter || 150);

    STATE.adminMap = L.map('adminOfficeMap').setView([lat, lng], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(STATE.adminMap);

    STATE.adminMarker = L.marker([lat, lng], { draggable: true }).addTo(STATE.adminMap);
    STATE.adminCircle = L.circle([lat, lng], { radius: rad, color: '#C82333', fillColor: '#C82333', fillOpacity: 0.14 }).addTo(STATE.adminMap);

    function updateCoords(newLat, newLng) {
      var r = Number(document.getElementById('ofRad').value || 150);
      document.getElementById('ofLat').value = Number(newLat).toFixed(6);
      document.getElementById('ofLng').value = Number(newLng).toFixed(6);
      STATE.adminMarker.setLatLng([newLat, newLng]);
      STATE.adminCircle.setLatLng([newLat, newLng]);
      STATE.adminCircle.setRadius(r);
    }

    STATE.adminMarker.on('dragend', function (e) {
      var pos = e.target.getLatLng();
      updateCoords(pos.lat, pos.lng);
    });

    STATE.adminMap.on('click', function (e) {
      updateCoords(e.latlng.lat, e.latlng.lng);
    });

    document.getElementById('ofRad').addEventListener('input', function () {
      var r = Number(this.value || 150);
      if (STATE.adminCircle) STATE.adminCircle.setRadius(r);
    });

    document.getElementById('ofUseMyLocBtn').addEventListener('click', function () {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(function (pos) {
        updateCoords(pos.coords.latitude, pos.coords.longitude);
        STATE.adminMap.setView([pos.coords.latitude, pos.coords.longitude], 16);
      });
    });
  }, 120);

  document.getElementById('officeForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var res = await apiCall('saveOfficeSettings', {
        admin_id: STATE.user.user_id,
        nama_perusahaan: document.getElementById('ofName').value.trim(),
        alamat_perusahaan: document.getElementById('ofAddr').value.trim(),
        kontak_perusahaan: document.getElementById('ofContact').value.trim(),
        latitude: Number(document.getElementById('ofLat').value),
        longitude: Number(document.getElementById('ofLng').value),
        radius_meter: Number(document.getElementById('ofRad').value)
      }, 'Menyimpan pengaturan kantor...');
      showToast(res.message, 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderAdminPayroll() {
  var adm = STATE.dashboard.admin;
  var currentPeriode = STATE.dashboard.today.tanggal.slice(0, 7);
  var payrolls = adm.all_payrolls || [];

  var html =
    '<div class="space-y-5">' +
      '<div class="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-white p-5 shadow-xs">' +
        '<div>' +
          '<h3 class="text-sm font-extrabold text-slate-800">Kalkulator Payroll Otomatis (UU No. 27/2026 &amp; BPJS)</h3>' +
          '<p class="text-xs text-slate-500">BPJS Kesehatan 1% (max Rp 12 jt) • JHT 2% (tanpa batas) • JP 1% (max Rp 11.086.300) • Potong uang makan hari sakit &amp; denda absensi.</p>' +
        '</div>' +
        '<div class="flex flex-wrap items-end gap-2">' +
          '<div><label class="mb-1 block text-[11px] font-bold text-slate-500">Periode</label><input id="payPeriodeInput" type="month" value="' + currentPeriode + '" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" /></div>' +
          '<button id="generatePayrollBtn" type="button" class="rounded-xl bg-brand px-4 py-2.5 text-xs font-extrabold text-white hover:bg-brand-dark">⚡ Hitung &amp; Generate Payroll</button>' +
        '</div>' +
      '</div>' +

      '<div class="rounded-2xl bg-white p-5 shadow-xs overflow-x-auto">' +
        '<table class="tx-table"><thead><tr><th>Periode</th><th>Karyawan</th><th>Efektif / Sakit</th><th>Gapok + Tetap</th><th>Uang Makan</th><th>Lembur</th><th>Denda</th><th>BPJS (Kes+JHT+JP)</th><th>Gaji Bersih</th><th>Slip</th></tr></thead><tbody>' +
        (payrolls.length === 0
          ? '<tr><td colspan="10" class="text-center text-slate-400">Belum ada data penggajian. Klik "Hitung &amp; Generate Payroll".</td></tr>'
          : payrolls.map(function (p, idx) {
              var totalBpjs = Number(p.pot_bpjs_kesehatan_1pct || 0) + Number(p.pot_bpjs_jht_2pct || 0) + Number(p.pot_bpjs_jp_1pct || 0);
              return (
                '<tr>' +
                  '<td class="font-bold">' + escapeHtml(p.periode) + '</td>' +
                  '<td><div class="font-bold text-slate-800">' + escapeHtml(p.nama_lengkap) + '</div><div class="text-[10px] text-slate-400">' + escapeHtml(p.divisi) + '</div></td>' +
                  '<td>' + escapeHtml(p.hari_kerja_efektif) + ' hr / <span class="text-red-600">' + escapeHtml(p.hari_sakit_potong_makan) + ' skt</span></td>' +
                  '<td>' + formatRupiah(Number(p.gaji_pokok) + Number(p.tunjangan_tetap)) + '</td>' +
                  '<td>' + formatRupiah(p.total_uang_makan) + '</td>' +
                  '<td class="text-emerald-700 font-semibold">' + formatRupiah(p.total_upah_lembur) + '</td>' +
                  '<td class="text-red-600">' + formatRupiah(p.denda_absensi_rp) + '</td>' +
                  '<td><div>' + formatRupiah(totalBpjs) + '</div><div class="text-[10px] text-slate-400">Kes ' + formatRupiah(p.pot_bpjs_kesehatan_1pct) + ' | JHT ' + formatRupiah(p.pot_bpjs_jht_2pct) + ' | JP ' + formatRupiah(p.pot_bpjs_jp_1pct) + '</div></td>' +
                  '<td class="font-extrabold text-emerald-700">' + formatRupiah(p.total_gaji_bersih) + '</td>' +
                  '<td><button data-admin-slip="' + idx + '" class="rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-900">PDF</button></td>' +
                '</tr>'
              );
            }).join('')) +
        '</tbody></table>' +
      '</div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  document.getElementById('generatePayrollBtn').addEventListener('click', async function () {
    var periode = document.getElementById('payPeriodeInput').value;
    if (!periode) return;
    try {
      var res = await apiCall('generatePayroll', {
        admin_id: STATE.user.user_id,
        periode: periode
      }, 'Menghitung payroll periode ' + periode + '...');
      showToast(res.message, 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-admin-slip]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = payrolls[Number(b.getAttribute('data-admin-slip'))];
      exportPayslipPDF(p, STATE.dashboard.office);
    });
  });
}

function renderAdminAnnouncements() {
  var list = STATE.dashboard.announcements || [];
  var html =
    '<div class="grid grid-cols-1 gap-5 lg:grid-cols-3">' +
      '<form id="annForm" class="rounded-2xl bg-white p-5 shadow-xs space-y-3 h-fit">' +
        '<h3 class="text-sm font-extrabold text-slate-800">Buat Pengumuman Baru</h3>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Judul</label><input id="annTitle" type="text" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>' +
        '<div><label class="mb-1 block text-xs font-bold text-slate-600">Isi Pengumuman</label><textarea id="annBody" rows="4" required class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"></textarea></div>' +
        '<button type="submit" class="w-full rounded-xl bg-brand py-2.5 text-xs font-bold text-white hover:bg-brand-dark">Publikasikan</button>' +
      '</form>' +
      '<div class="lg:col-span-2 space-y-3">' +
        (list.length === 0
          ? '<div class="rounded-2xl bg-white p-6 text-center text-xs text-slate-400">Belum ada pengumuman.</div>'
          : list.map(function (a) {
              return (
                '<div class="rounded-2xl bg-white p-4 shadow-xs flex items-start justify-between gap-4">' +
                  '<div>' +
                    '<h4 class="text-sm font-extrabold text-slate-800">' + escapeHtml(a.judul) + '</h4>' +
                    '<p class="mt-1 text-xs text-slate-600">' + escapeHtml(a.isi) + '</p>' +
                    '<p class="mt-2 text-[10px] text-slate-400">' + escapeHtml(formatDateID(a.tanggal)) + ' • ' + escapeHtml(a.pembuat) + '</p>' +
                  '</div>' +
                  '<button data-del-ann="' + escapeHtml(a.info_id) + '" class="shrink-0 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100">Hapus</button>' +
                '</div>'
              );
            }).join('')) +
      '</div>' +
    '</div>';

  document.getElementById('adminMainContent').innerHTML = html;

  document.getElementById('annForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var res = await apiCall('saveAnnouncement', {
        admin_id: STATE.user.user_id,
        judul: document.getElementById('annTitle').value.trim(),
        isi: document.getElementById('annBody').value.trim()
      }, 'Mempublikasikan pengumuman...');
      showToast(res.message, 'success');
      await refreshDashboard(STATE.user.user_id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-del-ann]').forEach(function (b) {
    b.addEventListener('click', async function () {
      try {
        var res = await apiCall('deleteAnnouncement', { admin_id: STATE.user.user_id, info_id: b.getAttribute('data-del-ann') }, 'Menghapus...');
        showToast(res.message, 'success');
        await refreshDashboard(STATE.user.user_id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

// ============================================================================
// CETAK PDF KOP SURAT RESMI (jsPDF): SLIP GAJI & REKAP ABSENSI/LEMBUR
// ============================================================================

function drawCompanyLetterhead(doc, office, pageWidth) {
  var nama = (office && office.nama_perusahaan) || 'PT TALENTAX NUSANTARA';
  var alamat = (office && office.alamat_perusahaan) || '-';
  var kontak = (office && office.kontak_perusahaan) || '-';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(200, 35, 51);
  doc.text(String(nama).toUpperCase(), pageWidth / 2, 16, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(String(alamat), pageWidth / 2, 22, { align: 'center' });
  doc.text(String(kontak), pageWidth / 2, 27, { align: 'center' });

  doc.setDrawColor(200, 35, 51);
  doc.setLineWidth(0.8);
  doc.line(14, 31, pageWidth - 14, 31);
  doc.setLineWidth(0.25);
  doc.line(14, 32.3, pageWidth - 14, 32.3);
}

function exportPayslipPDF(p, office) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('Library jsPDF gagal dimuat.', 'error');
    return;
  }
  var doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawCompanyLetterhead(doc, office, 210);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('SLIP GAJI KARYAWAN', 105, 41, { align: 'center' });
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Periode Penggajian: ' + p.periode + '  |  ID: ' + p.gaji_id, 105, 46.5, { align: 'center' });

  // Info Karyawan
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, 52, 182, 24);
  doc.setFontSize(9);
  doc.text('NIP / User ID : ' + p.user_id, 18, 58);
  doc.text('Nama Lengkap  : ' + p.nama_lengkap, 18, 64);
  doc.text('Divisi        : ' + p.divisi, 18, 70);
  doc.text('Jabatan       : ' + p.jabatan, 112, 58);
  doc.text('Hari Efektif  : ' + p.hari_kerja_efektif + ' hari', 112, 64);
  doc.text('Hari Sakit    : ' + p.hari_sakit_potong_makan + ' hari (potong uang makan)', 112, 70);

  // Rincian Penerimaan & Potongan
  var y = 86;
  doc.setFont('helvetica', 'bold');
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y - 5, 182, 7, 'F');
  doc.text('KOMPONEN PENERIMAAN', 18, y);
  doc.text('JUMLAH', 192, y, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  var earnings = [
    ['Gaji Pokok', formatRupiah(p.gaji_pokok)],
    ['Tunjangan Tetap', formatRupiah(p.tunjangan_tetap)],
    ['Uang Makan (Setelah Potong Hari Sakit)', formatRupiah(p.total_uang_makan)],
    ['Upah Lembur (UU No. 27 Tahun 2026)', formatRupiah(p.total_upah_lembur)]
  ];
  y += 7;
  earnings.forEach(function (row) {
    doc.text(row[0], 18, y);
    doc.text(row[1], 192, y, { align: 'right' });
    y += 6.5;
  });

  var totalBruto = Number(p.gaji_pokok) + Number(p.tunjangan_tetap) + Number(p.total_uang_makan) + Number(p.total_upah_lembur);
  doc.setFont('helvetica', 'bold');
  doc.line(14, y - 2, 196, y - 2);
  doc.text('Total Penerimaan Kotor', 18, y + 3);
  doc.text(formatRupiah(totalBruto), 192, y + 3, { align: 'right' });

  y += 14;
  doc.setFillColor(254, 242, 242);
  doc.rect(14, y - 5, 182, 7, 'F');
  doc.text('KOMPONEN POTONGAN', 18, y);
  doc.text('JUMLAH', 192, y, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  var deductions = [
    ['Denda Absensi (Telat / Tidak Absen Masuk & Pulang)', formatRupiah(p.denda_absensi_rp)],
    ['BPJS Kesehatan Karyawan (1% - Maks. Rp 12.000.000)', formatRupiah(p.pot_bpjs_kesehatan_1pct)],
    ['BPJS Ketenagakerjaan - JHT (2%)', formatRupiah(p.pot_bpjs_jht_2pct)],
    ['BPJS Ketenagakerjaan - JP (1% - Maks. Rp 11.086.300)', formatRupiah(p.pot_bpjs_jp_1pct)],
    ['Potongan Lainnya', formatRupiah(p.potongan_lain)]
  ];
  y += 7;
  deductions.forEach(function (row) {
    doc.text(row[0], 18, y);
    doc.text(row[1], 192, y, { align: 'right' });
    y += 6.5;
  });

  var totalPot = Number(p.denda_absensi_rp) + Number(p.pot_bpjs_kesehatan_1pct) + Number(p.pot_bpjs_jht_2pct) + Number(p.pot_bpjs_jp_1pct) + Number(p.potongan_lain);
  doc.setFont('helvetica', 'bold');
  doc.line(14, y - 2, 196, y - 2);
  doc.text('Total Potongan', 18, y + 3);
  doc.text(formatRupiah(totalPot), 192, y + 3, { align: 'right' });

  // Take Home Pay Box
  y += 12;
  doc.setFillColor(200, 35, 51);
  doc.rect(14, y, 182, 12, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text('TOTAL GAJI BERSIH (TAKE HOME PAY)', 18, y + 7.8);
  doc.text(formatRupiah(p.total_gaji_bersih), 192, y + 7.8, { align: 'right' });

  // Tanda Tangan
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Dokumen dicetak otomatis melalui TalentaX HRIS pada ' + new Date().toLocaleDateString('id-ID'), 14, y + 24);
  doc.text('Penerima,', 35, y + 34, { align: 'center' });
  doc.text('Disetujui HRD,', 165, y + 34, { align: 'center' });
  doc.text('( ' + p.nama_lengkap + ' )', 35, y + 54, { align: 'center' });
  doc.text('( Bagian HRD / Keuangan )', 165, y + 54, { align: 'center' });

  doc.save('SlipGaji_' + p.user_id + '_' + p.periode + '.pdf');
}

function exportAttendanceRecapPDF(rows, overtimes, periodLabel, office) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('Library jsPDF gagal dimuat.', 'error');
    return;
  }
  var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  drawCompanyLetterhead(doc, office, 297);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('REKAPITULASI ABSENSI & LEMBUR KARYAWAN', 148.5, 40, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Periode Laporan: ' + periodLabel, 148.5, 45.5, { align: 'center' });

  var y = 53;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y - 4.5, 269, 6.5, 'F');
  doc.text('Tanggal', 16, y);
  doc.text('Nama Karyawan', 42, y);
  doc.text('Kategori / Shift', 92, y);
  doc.text('Masuk', 138, y);
  doc.text('Tengah', 158, y);
  doc.text('Pulang', 196, y);
  doc.text('Telat', 216, y);
  doc.text('Denda (Rp)', 236, y);
  doc.text('Ket. Cuti', 262, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);

  rows.forEach(function (r) {
    if (y > 188) {
      doc.addPage();
      y = 20;
    }
    var denda = Number(r.denda_telat || 0) + Number(r.denda_tidak_absen_masuk || 0) + Number(r.denda_tidak_absen_pulang || 0);
    doc.text(String(r.tanggal || '-'), 16, y);
    doc.text(String(r.nama_lengkap || '-').slice(0, 26), 42, y);
    doc.text((String(r.kategori_jadwal || '') + ' / ' + String(r.shift || '')).slice(0, 25), 92, y);
    doc.text(String(r.jam_masuk || '-'), 138, y);
    doc.text((String(r.jam_absen_tengah || '-') + ' (' + String(r.status_absen_tengah || '').slice(0, 10) + ')').slice(0, 20), 158, y);
    doc.text(String(r.jam_pulang || '-'), 196, y);
    doc.text(String(r.menit_terlambat || 0) + 'm', 216, y);
    doc.text(formatRupiah(denda), 236, y);
    doc.text(Number(r.potong_cuti_absen_tengah) === 1 ? '-1 Hari' : '-', 262, y);
    y += 5.5;
  });

  if (overtimes && overtimes.length > 0) {
    y += 6;
    if (y > 175) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('RINGKASAN LEMBUR DISETUJUI (UU NO. 27 TAHUN 2026)', 14, y);
    y += 6;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    overtimes.forEach(function (o) {
      if (y > 190) {
        doc.addPage();
        y = 20;
      }
      var comp = o.kategori_jadwal === 'Office'
        ? ('Konversi Cuti: +' + (o.konversi_cuti_office || 0) + ' hr')
        : ('Upah: ' + formatRupiah(o.upah_lembur_rp));
      doc.text(
        o.tanggal + ' | ' + o.nama_lengkap + ' (' + o.kategori_jadwal + ') | ' +
        o.jam_mulai + '-' + o.jam_selesai + ' (' + o.total_jam_lembur + ' jam) | ' + comp,
        16, y
      );
      y += 5;
    });
  }

  doc.save('Rekap_Absensi_Lembur_TalentaX.pdf');
}
