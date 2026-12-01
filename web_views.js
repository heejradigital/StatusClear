'use strict';

const SHARED_THEME_CSS = `
  :root {
    --bg: #0A0B08;
    --surface: #141612;
    --surface-2: #0F110D;
    --border: rgba(198, 255, 0, 0.14);
    --border-strong: rgba(198, 255, 0, 0.32);
    --lime: #C6FF00;
    --lime-soft: rgba(198, 255, 0, 0.12);
    --text: #FFFFFF;
    --muted: #8E9387;
    --danger: #FF6B6B;
    --danger-soft: rgba(255, 107, 107, 0.12);
    --success: #4ADE80;
    --radius-lg: 22px;
    --radius-md: 16px;
    --radius-sm: 12px;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
  html, body {
    background-color: var(--bg);
    background-image: radial-gradient(circle at 50% -8%, rgba(198, 255, 0, 0.18), transparent 52%);
    background-attachment: fixed;
    color: var(--text);
    font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    min-height: 100vh;
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
  }
  a { color: inherit; text-decoration: none; }
  .shell {
    width: 100%;
    max-width: 960px;
    margin: 0 auto;
    padding: 20px 16px 64px;
  }
  .shell-narrow {
    max-width: 560px;
  }
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 24px;
    padding: 12px 16px;
    background: rgba(20, 22, 18, 0.85);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid var(--border);
    border-radius: 999px;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-weight: 800;
    font-size: 16px;
    letter-spacing: -0.02em;
  }
  .brand-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--lime);
    box-shadow: 0 0 12px var(--lime);
  }
  .pill-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    background: var(--lime-soft);
    color: var(--lime);
    border: 1px solid var(--border-strong);
  }
  .pill-badge.muted {
    background: rgba(255, 255, 255, 0.06);
    color: var(--muted);
    border-color: rgba(255, 255, 255, 0.1);
  }
  .pill-badge.danger {
    background: var(--danger-soft);
    color: var(--danger);
    border-color: rgba(255, 107, 107, 0.25);
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 22px;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.42);
  }
  .card + .card { margin-top: 16px; }
  .card-highlight {
    border-color: var(--border-strong);
    background: linear-gradient(180deg, rgba(198, 255, 0, 0.07) 0%, rgba(20, 22, 18, 0.98) 45%);
  }
  .section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--lime);
    margin-bottom: 8px;
  }
  h1 {
    font-size: clamp(26px, 5vw, 36px);
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.03em;
  }
  h2 {
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .sub {
    color: var(--muted);
    font-size: 14px;
    line-height: 1.55;
  }
  .field-label {
    display: block;
    font-size: 12px;
    font-weight: 700;
    color: #D5DAD0;
    margin-bottom: 8px;
  }
  .input {
    width: 100%;
    background: var(--surface-2);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius-sm);
    padding: 13px 15px;
    color: var(--text);
    font-family: inherit;
    font-size: 15px;
    font-weight: 600;
    outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .input:focus {
    border-color: var(--lime);
    box-shadow: 0 0 0 3px rgba(198, 255, 0, 0.14);
  }
  .input::placeholder { color: #64695F; font-weight: 500; }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: none;
    border-radius: 999px;
    padding: 13px 20px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    transition: transform 0.12s ease, filter 0.2s ease, opacity 0.2s ease;
  }
  .btn:active { transform: scale(0.98); }
  .btn:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn-primary {
    background: var(--lime);
    color: #0A0B08;
    box-shadow: 0 8px 24px rgba(198, 255, 0, 0.28);
  }
  .btn-primary:hover:not(:disabled) { filter: brightness(1.06); }
  .btn-secondary {
    background: rgba(255, 255, 255, 0.07);
    color: var(--text);
    border: 1px solid rgba(255, 255, 255, 0.12);
  }
  .btn-secondary:hover:not(:disabled) { background: rgba(255, 255, 255, 0.12); }
  .btn-danger {
    background: var(--danger-soft);
    color: var(--danger);
    border: 1px solid rgba(255, 107, 107, 0.25);
  }
  .btn-sm { padding: 8px 13px; font-size: 12px; }
  .btn-full { width: 100%; }
  .alert {
    padding: 12px 14px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    line-height: 1.45;
    margin-top: 12px;
    display: none;
  }
  .alert.show { display: block; }
  .alert.info { background: var(--lime-soft); border: 1px solid var(--border-strong); color: #E8FFC2; }
  .alert.error { background: var(--danger-soft); border: 1px solid rgba(255, 107, 107, 0.3); color: #FFD1D1; }
  .alert.success { background: rgba(74, 222, 128, 0.12); border: 1px solid rgba(74, 222, 128, 0.3); color: #C9FCD9; }
  .hidden { display: none !important; }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .grid-4 {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  @media (min-width: 720px) {
    .grid-2 { grid-template-columns: repeat(2, 1fr); }
    .grid-3 { grid-template-columns: repeat(3, 1fr); }
    .grid-4 { grid-template-columns: repeat(4, 1fr); }
  }
`;

const FRONT_WEB_HTML = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>Clear Status — Muat Naik HD Tanpa Pecah</title>
  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#0A0B08">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <style>
    ${SHARED_THEME_CSS}
    .hero { text-align: center; padding: 8px 0 22px; }
    .hero h1 { margin-top: 10px; }
    .hero .sub { max-width: 540px; margin: 10px auto 0; }
    .steps-grid { margin-top: 18px; }
    .step-card {
      background: var(--surface-2);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: var(--radius-md);
      padding: 16px;
    }
    .step-num {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--lime-soft);
      border: 1px solid var(--border-strong);
      color: var(--lime);
      font-size: 13px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 10px;
    }
    .step-title { font-size: 14px; font-weight: 700; margin-bottom: 4px; }
    .step-desc { font-size: 12px; color: var(--muted); line-height: 1.5; }
    .otp-input { letter-spacing: 0.35em; text-align: center; font-size: 22px; font-weight: 800; }
    .status-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 18px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      margin-bottom: 16px;
    }
    .status-meta { display: flex; flex-direction: column; gap: 6px; }
    .status-phone { font-size: 15px; font-weight: 800; }
    .status-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .dropzone {
      border: 1.5px dashed var(--border-strong);
      border-radius: var(--radius-md);
      background: var(--surface-2);
      padding: 28px 18px;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .dropzone.dragover {
      border-color: var(--lime);
      background: rgba(198, 255, 0, 0.08);
    }
    .dropzone-title { font-size: 15px; font-weight: 700; margin-bottom: 6px; }
    .dropzone-sub { font-size: 12px; color: var(--muted); }
    .file-pill {
      margin-top: 12px;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      background: rgba(198, 255, 0, 0.08);
      border: 1px solid var(--border-strong);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 13px;
    }
    .mode-picker {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
      margin-top: 14px;
    }
    .mode-option {
      background: var(--surface-2);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: var(--radius-sm);
      padding: 12px;
      text-align: left;
      cursor: pointer;
      color: var(--text);
      font-family: inherit;
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .mode-option.active {
      border-color: var(--lime);
      background: rgba(198, 255, 0, 0.1);
    }
    .mode-option strong { display: block; font-size: 13px; margin-bottom: 3px; }
    .mode-option span { font-size: 11px; color: var(--muted); line-height: 1.4; display: block; }
    .price-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin: 12px 0 8px;
    }
    .price-amount { font-size: 34px; font-weight: 800; color: var(--lime); letter-spacing: -0.03em; }
    .price-period { font-size: 14px; color: var(--muted); font-weight: 600; }
    .feature-list { list-style: none; margin: 14px 0 18px; display: grid; gap: 8px; font-size: 13px; color: #D7DCD1; }
    .feature-list li { display: flex; align-items: center; gap: 8px; }
    .feature-check { color: var(--lime); font-weight: 800; }
    .progress-wrap {
      margin-top: 12px;
      height: 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
      display: none;
    }
    .progress-wrap.show { display: block; }
    .progress-bar { height: 100%; width: 0%; background: var(--lime); transition: width 0.2s ease; }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <span class="brand-dot"></span>
        <span>Clear Status</span>
      </div>
      <span class="pill-badge">WhatsApp Status HD</span>
    </header>

    <div id="payment-banner" class="alert success" style="margin-bottom:16px;"></div>

    <!-- LOGGED-OUT VIEW -->
    <main id="logged-out-view">
      <section class="hero">
        <span class="pill-badge">60fps Lancar &bull; 2560px Tajam &bull; Tanpa Pecah</span>
        <h1>Clear Status — Muat Naik HD Tanpa Pecah</h1>
        <p class="sub">Muat naik video atau gambar asal anda di laman web ini, dan bot Clear Status akan memproses serta menghantar fail HD terus ke WhatsApp anda.</p>
      </section>

      <div class="grid-2">
        <!-- 2-Step WhatsApp OTP Login Card -->
        <section class="card" id="otp-login-card">
          <div class="section-label">Log Masuk WhatsApp</div>
          <h2>Sahkan Nombor WhatsApp Anda</h2>
          <p class="sub" style="margin-top:6px;">Kami akan menghantar kod pengesahan 6-digit terus ke WhatsApp anda.</p>

          <div id="otp-step-1" style="margin-top:16px;">
            <label class="field-label" for="phone-input">Nombor WhatsApp (Malaysia)</label>
            <input id="phone-input" class="input" type="tel" inputmode="numeric" autocomplete="tel" placeholder="Contoh: 0123456789 atau 60123456789">
            <button id="request-otp-btn" class="btn btn-primary btn-full" style="margin-top:12px;" type="button">Hantar Kod 6-Digit ke WhatsApp</button>
          </div>

          <div id="otp-step-2" class="hidden" style="margin-top:16px;">
            <label class="field-label" for="otp-input">Masukkan Kod 6-Digit dari WhatsApp</label>
            <input id="otp-input" class="input otp-input" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000">
            <button id="verify-otp-btn" class="btn btn-primary btn-full" style="margin-top:12px;" type="button">Sahkan &amp; Log Masuk</button>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; gap:8px;">
              <button id="change-phone-btn" class="btn btn-secondary btn-sm" type="button">Tukar Nombor</button>
              <button id="resend-otp-btn" class="btn btn-secondary btn-sm" type="button">Hantar Semula Kod</button>
            </div>
          </div>

          <div id="otp-alert" class="alert"></div>
        </section>

        <!-- Featured RM11.99 Pricing Card -->
        <section class="card card-highlight">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div class="section-label" style="margin:0;">Pelan Pilihan</div>
            <span class="pill-badge">PILIHAN TERBAIK</span>
          </div>
          <h2 style="margin-top:8px;">WHATSAPP STATUS HD</h2>
          <div class="price-row">
            <span class="price-amount">RM11.99</span>
            <span class="price-period">/ 30 Hari</span>
          </div>
          <p class="sub">Unlimited Video &amp; Photo HD (60fps lancar, 2560px tajam, auto-potong 60s, sokong .mov/.heic)</p>
          <ul class="feature-list">
            <li><span class="feature-check">&#10003;</span> Video 60fps lancar (1080p &amp; 4K CRF+VBV)</li>
            <li><span class="feature-check">&#10003;</span> Gambar 2560px QHD+ tajam anti-mampatan</li>
            <li><span class="feature-check">&#10003;</span> Auto-potong 60s HD (Part 1, 2, 3...)</li>
            <li><span class="feature-check">&#10003;</span> Sokong fail .mov iPhone HDR &amp; .heic</li>
          </ul>
          <button id="logged-out-subscribe-btn" class="btn btn-primary btn-full" type="button">Langgan Sekarang — RM11.99</button>
          <p class="sub" style="font-size:11px; margin-top:10px; text-align:center;">Percuma 1 video + 1 foto setiap hari selepas log masuk.</p>
        </section>
      </div>

      <!-- 3-Step Explanation -->
      <section class="card" style="margin-top:16px;">
        <div class="section-label">Cara Guna</div>
        <h2>3 Langkah Mudah</h2>
        <div class="grid-3 steps-grid">
          <div class="step-card">
            <div class="step-num">1</div>
            <div class="step-title">Log Masuk Guna Kod WhatsApp</div>
            <div class="step-desc">Masukkan nombor WhatsApp anda dan sahkan kod 6-digit yang dihantar oleh bot.</div>
          </div>
          <div class="step-card">
            <div class="step-num">2</div>
            <div class="step-title">Upload Fail Asal di Web</div>
            <div class="step-desc">Pilih video (.mp4/.mov) atau gambar (.jpg/.png/.heic) terus dari peranti anda tanpa dimampatkan.</div>
          </div>
          <div class="step-card">
            <div class="step-num">3</div>
            <div class="step-title">Bot Hantar Fail HD ke WhatsApp</div>
            <div class="step-desc">Sistem memproses fail secara beratur dan terus menghantar video/gambar HD ke WhatsApp anda.</div>
          </div>
        </div>
      </section>
    </main>

    <!-- LOGGED-IN VIEW -->
    <main id="logged-in-view" class="hidden">
      <div class="status-bar">
        <div class="status-meta">
          <div class="status-phone" id="user-phone-display"></div>
          <div id="user-badge-wrap"></div>
        </div>
        <div class="status-actions">
          <button id="topbar-upgrade-btn" class="btn btn-primary btn-sm hidden" type="button">Upgrade RM11.99</button>
          <button id="logout-btn" class="btn btn-secondary btn-sm" type="button">Log Keluar</button>
        </div>
      </div>

      <!-- Direct Upload Box -->
      <section class="card">
        <div class="section-label">Portal Muat Naik Terus</div>
        <h2>Muat Naik Video atau Gambar Asal</h2>
        <p class="sub" style="margin-top:4px;">Fail anda akan diproses mengikut giliran dan dihantar sebagai video/gambar HD terus ke WhatsApp anda.</p>

        <input id="media-file-input" type="file" accept="video/*,image/*,.mov,.mp4,.m4v,.mkv,.heic,.heif,.webp" class="hidden">
        <div id="dropzone" class="dropzone" style="margin-top:16px;">
          <div class="dropzone-title">Klik atau seret fail video / gambar di sini</div>
          <div class="dropzone-sub">Sokong MP4, MOV, MKV, JPG, PNG, WebP, HEIC &bull; Maksimum 250MB</div>
        </div>

        <div id="selected-file-pill" class="file-pill hidden">
          <span id="selected-file-name" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
          <button id="clear-file-btn" class="btn btn-secondary btn-sm" type="button">Batal</button>
        </div>

        <div id="video-mode-section" class="hidden" style="margin-top:14px;">
          <div class="field-label">Pilih Mod Pemprosesan Video</div>
          <div class="mode-picker">
            <button type="button" class="mode-option active" data-mode="WA">
              <strong>WA — Video Penuh</strong>
              <span>1 klip penuh 60fps HD untuk WhatsApp Status.</span>
            </button>
            <button type="button" class="mode-option" data-mode="WASPLIT">
              <strong>WASPLIT — Auto-Potong 60s HD</strong>
              <span>Potong automatik kepada Part 1, 2, 3... untuk video panjang.</span>
            </button>
          </div>
        </div>

        <div id="upload-progress-wrap" class="progress-wrap">
          <div id="upload-progress-bar" class="progress-bar"></div>
        </div>

        <button id="upload-submit-btn" class="btn btn-primary btn-full" style="margin-top:16px;" type="button" disabled>Proses &amp; Hantar ke WhatsApp Saya</button>
        <div id="upload-alert" class="alert"></div>
      </section>

      <!-- RM11.99 Pricing Card below Upload Box -->
      <section class="card card-highlight" id="logged-in-pricing-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div class="section-label" style="margin:0;">Langganan Unlimited</div>
          <span class="pill-badge">CHIP IN ASIA</span>
        </div>
        <h2 style="margin-top:8px;">WHATSAPP STATUS HD — RM11.99 / 30 Hari</h2>
        <p class="sub" style="margin-top:6px;">Unlimited Video &amp; Photo HD (60fps lancar, 2560px tajam, auto-potong 60s, sokong .mov/.heic). Pengaktifan automatik serta-merta selepas bayaran.</p>
        <button id="logged-in-subscribe-btn" class="btn btn-primary btn-full" style="margin-top:16px;" type="button">Langgan Sekarang — RM11.99</button>
        <div id="checkout-alert" class="alert"></div>
      </section>
    </main>
  </div>

  <script>
    (function () {
      let currentUser = null;
      let pendingPhone = '';
      let selectedFile = null;
      let selectedMode = 'WA';

      const $ = (id) => document.getElementById(id);

      function showAlert(el, msg, type) {
        if (!el) return;
        el.textContent = msg;
        el.className = 'alert show ' + (type || 'info');
      }
      function hideAlert(el) {
        if (!el) return;
        el.textContent = '';
        el.className = 'alert';
      }

      async function apiPost(url, body) {
        const res = await fetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: JSON.stringify(body || {})
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Permintaan gagal (' + res.status + ')');
        return data;
      }

      function renderAuthState() {
        const loggedOutEl = $('logged-out-view');
        const loggedInEl = $('logged-in-view');
        if (!currentUser) {
          loggedOutEl.classList.remove('hidden');
          loggedInEl.classList.add('hidden');
          return;
        }
        loggedOutEl.classList.add('hidden');
        loggedInEl.classList.remove('hidden');

        $('user-phone-display').textContent = '+' + currentUser.phone;
        const badgeWrap = $('user-badge-wrap');
        badgeWrap.textContent = '';
        const badge = document.createElement('span');
        if (currentUser.isSubscribed) {
          badge.className = 'pill-badge';
          const expText = currentUser.expiryDate ? ' (Tamat: ' + currentUser.expiryDate + ')' : '';
          badge.textContent = 'AKTIF UNLIMITED' + expText;
          $('topbar-upgrade-btn').classList.add('hidden');
        } else {
          badge.className = 'pill-badge muted';
          badge.textContent = 'AKAUN PERCUMA — Baki Hari Ini: ' + currentUser.freeRemaining.videos + ' Video, ' + currentUser.freeRemaining.photos + ' Photo';
          $('topbar-upgrade-btn').classList.remove('hidden');
        }
        badgeWrap.appendChild(badge);
      }

      async function loadSession() {
        try {
          const res = await fetch('/api/web/me', { credentials: 'same-origin' });
          if (res.ok) {
            const data = await res.json();
            currentUser = data.user || null;
          } else {
            currentUser = null;
          }
        } catch {
          currentUser = null;
        }
        renderAuthState();
      }

      async function handleRequestOtp() {
        const phoneVal = $('phone-input').value.trim();
        const btn = $('request-otp-btn');
        hideAlert($('otp-alert'));
        btn.disabled = true;
        try {
          const res = await apiPost('/api/web/request-otp', { phone: phoneVal });
          pendingPhone = res.phone;
          $('otp-step-1').classList.add('hidden');
          $('otp-step-2').classList.remove('hidden');
          $('otp-input').value = '';
          $('otp-input').focus();
          showAlert($('otp-alert'), 'Kod 6-digit telah dihantar ke WhatsApp +' + res.phone + '. Sah selama 5 minit.', 'success');
        } catch (err) {
          showAlert($('otp-alert'), err.message, 'error');
        } finally {
          btn.disabled = false;
        }
      }

      async function handleVerifyOtp() {
        const otpVal = $('otp-input').value.trim();
        const btn = $('verify-otp-btn');
        hideAlert($('otp-alert'));
        btn.disabled = true;
        try {
          const res = await apiPost('/api/web/verify-otp', { phone: pendingPhone || $('phone-input').value.trim(), otp: otpVal });
          currentUser = res.user;
          renderAuthState();
          hideAlert($('otp-alert'));
        } catch (err) {
          showAlert($('otp-alert'), err.message, 'error');
        } finally {
          btn.disabled = false;
        }
      }

      async function handleCheckout(btnEl, alertEl) {
        if (!currentUser) {
          $('phone-input').focus();
          showAlert($('otp-alert'), 'Sila log masuk dengan nombor WhatsApp anda dahulu untuk melanggan RM11.99 / 30 Hari.', 'info');
          $('otp-login-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        hideAlert(alertEl);
        if (btnEl) btnEl.disabled = true;
        try {
          const res = await apiPost('/api/web/checkout', {});
          if (res.checkoutUrl) {
            window.location.href = res.checkoutUrl;
          } else {
            throw new Error('Pautan bayaran tidak ditemui.');
          }
        } catch (err) {
          showAlert(alertEl || $('upload-alert'), err.message, 'error');
        } finally {
          if (btnEl) btnEl.disabled = false;
        }
      }

      function setSelectedFile(file) {
        selectedFile = file || null;
        hideAlert($('upload-alert'));
        if (!selectedFile) {
          $('selected-file-pill').classList.add('hidden');
          $('video-mode-section').classList.add('hidden');
          $('upload-submit-btn').disabled = true;
          $('media-file-input').value = '';
          return;
        }
        const sizeMB = (selectedFile.size / (1024 * 1024)).toFixed(1);
        $('selected-file-name').textContent = selectedFile.name + ' (' + sizeMB + ' MB)';
        $('selected-file-pill').classList.remove('hidden');
        const isVideo = (selectedFile.type && selectedFile.type.startsWith('video/')) || /\\.(mp4|mov|m4v|mkv|avi|webm|3gp)$/i.test(selectedFile.name);
        if (isVideo) {
          $('video-mode-section').classList.remove('hidden');
        } else {
          $('video-mode-section').classList.add('hidden');
        }
        $('upload-submit-btn').disabled = false;
      }

      async function handleUpload() {
        if (!selectedFile) return;
        const btn = $('upload-submit-btn');
        const progWrap = $('upload-progress-wrap');
        const progBar = $('upload-progress-bar');
        hideAlert($('upload-alert'));
        btn.disabled = true;
        progWrap.classList.add('show');
        progBar.style.width = '0%';

        try {
          const formData = new FormData();
          formData.append('media', selectedFile);
          formData.append('mode', selectedMode);

          const result = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', '/api/web/upload', true);
            xhr.withCredentials = true;
            xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
            xhr.upload.onprogress = (ev) => {
              if (ev.lengthComputable) {
                const pct = Math.min(99, Math.round((ev.loaded / ev.total) * 100));
                progBar.style.width = pct + '%';
              }
            };
            xhr.onload = () => {
              let data = {};
              try { data = JSON.parse(xhr.responseText || '{}'); } catch {}
              if (xhr.status >= 200 && xhr.status < 300) {
                progBar.style.width = '100%';
                resolve(data);
              } else {
                reject(new Error(data.error || 'Muat naik gagal (' + xhr.status + ')'));
              }
            };
            xhr.onerror = () => reject(new Error('Ralat rangkaian semasa memuat naik fail.'));
            xhr.send(formData);
          });

          showAlert($('upload-alert'), result.message || 'Fail diterima dan sedang diproses. Bot akan menghantar fail HD terus ke WhatsApp anda.', 'success');
          setSelectedFile(null);
          setTimeout(loadSession, 1500);
        } catch (err) {
          showAlert($('upload-alert'), err.message, 'error');
          btn.disabled = false;
        } finally {
          setTimeout(() => { progWrap.classList.remove('show'); progBar.style.width = '0%'; }, 1200);
        }
      }

      // Wire events
      $('request-otp-btn').addEventListener('click', handleRequestOtp);
      $('resend-otp-btn').addEventListener('click', handleRequestOtp);
      $('verify-otp-btn').addEventListener('click', handleVerifyOtp);
      $('change-phone-btn').addEventListener('click', () => {
        $('otp-step-2').classList.add('hidden');
        $('otp-step-1').classList.remove('hidden');
        hideAlert($('otp-alert'));
      });
      $('phone-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleRequestOtp(); });
      $('otp-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleVerifyOtp(); });

      $('logged-out-subscribe-btn').addEventListener('click', () => handleCheckout($('logged-out-subscribe-btn'), $('otp-alert')));
      $('topbar-upgrade-btn').addEventListener('click', () => handleCheckout($('topbar-upgrade-btn'), $('checkout-alert')));
      $('logged-in-subscribe-btn').addEventListener('click', () => handleCheckout($('logged-in-subscribe-btn'), $('checkout-alert')));

      $('logout-btn').addEventListener('click', async () => {
        try { await apiPost('/api/web/logout', {}); } catch {}
        currentUser = null;
        setSelectedFile(null);
        renderAuthState();
      });

      const dropzone = $('dropzone');
      const fileInput = $('media-file-input');
      dropzone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => setSelectedFile(fileInput.files && fileInput.files[0]));
      dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          setSelectedFile(e.dataTransfer.files[0]);
        }
      });
      $('clear-file-btn').addEventListener('click', () => setSelectedFile(null));
      $('upload-submit-btn').addEventListener('click', handleUpload);

      document.querySelectorAll('.mode-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedMode = btn.getAttribute('data-mode') || 'WA';
          document.querySelectorAll('.mode-option').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });

      const params = new URLSearchParams(window.location.search);
      if (params.get('payment') === 'success') {
        showAlert($('payment-banner'), 'Bayaran berjaya diterima! Langganan WhatsApp Status HD (RM11.99 / 30 Hari) anda sedang diaktifkan.', 'success');
      } else if (params.get('payment') === 'cancel') {
        showAlert($('payment-banner'), 'Bayaran dibatalkan. Anda boleh mencuba semula bila-bila masa.', 'error');
      }

      loadSession();
    })();
  </script>
</body>
</html>`;

const ADMIN_WEB_HTML = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Clear Status Admin</title>
  <link rel="manifest" href="/admin-manifest.json">
  <meta name="theme-color" content="#0A0B08">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="CS Admin">
  <link rel="apple-touch-icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' rx='128' fill='%230A0B08'/%3E%3Ccircle cx='256' cy='256' r='180' fill='none' stroke='%23C6FF00' stroke-width='36' stroke-dasharray='800' stroke-dashoffset='120'/%3E%3Cpath d='M190 260 L240 310 L330 200' fill='none' stroke='%23C6FF00' stroke-width='40' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <style>
    ${SHARED_THEME_CSS}
    html, body { overscroll-behavior-y: contain; }
    body { padding-top: env(safe-area-inset-top, 0px); padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 96px); }
    @media (min-width: 768px) { body { padding-bottom: 32px; } }
    .tab-pane { animation: fadeSlide 0.18s ease-out; }
    @keyframes fadeSlide {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .shell { max-width: 1120px; }
    .topbar {
      position: sticky;
      top: 10px;
      z-index: 90;
      margin-bottom: 20px;
    }
    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      background: rgba(74, 222, 128, 0.12);
      color: #4ADE80;
      border: 1px solid rgba(74, 222, 128, 0.3);
    }
    .live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #4ADE80;
      box-shadow: 0 0 8px #4ADE80;
      animation: pulseLive 1.8s infinite;
    }
    @keyframes pulseLive {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.82); }
    }
    .login-wrap {
      min-height: calc(100vh - 140px);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .login-card { width: 100%; max-width: 420px; }

    /* Desktop Top Tabs */
    .desktop-tabs {
      display: none;
      gap: 8px;
      padding: 6px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 999px;
      margin-bottom: 20px;
    }
    @media (min-width: 768px) {
      .desktop-tabs { display: flex; }
    }
    .tab-btn {
      flex: 1;
      white-space: nowrap;
      border: none;
      background: transparent;
      color: var(--muted);
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      padding: 11px 16px;
      border-radius: 999px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .tab-btn.active {
      background: var(--lime);
      color: #0A0B08;
      box-shadow: 0 4px 16px rgba(198, 255, 0, 0.3);
    }

    /* Mobile Floating Pill Bottom Nav */
    .mobile-nav {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 14px);
      left: 50%;
      transform: translateX(-50%);
      width: calc(100% - 24px);
      max-width: 440px;
      background: rgba(18, 20, 16, 0.92);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--border-strong);
      border-radius: 999px;
      padding: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 100;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.72);
    }
    @media (min-width: 768px) {
      .mobile-nav { display: none; }
    }
    .mnav-btn {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--muted);
      font-family: inherit;
      font-size: 11px;
      font-weight: 700;
      padding: 8px 6px;
      border-radius: 999px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .mnav-btn.active {
      background: var(--lime);
      color: #0A0B08;
      box-shadow: 0 0 18px rgba(198, 255, 0, 0.35);
    }
    .mnav-btn svg { width: 17px; height: 17px; }

    /* KPI Cards */
    .kpi-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .kpi-card.accent {
      border-color: var(--border-strong);
      background: linear-gradient(160deg, rgba(198, 255, 0, 0.1) 0%, rgba(20, 22, 18, 0.98) 65%);
    }
    .stat-label { font-size: 11px; color: var(--muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
    .stat-val { font-size: clamp(22px, 3vw, 28px); font-weight: 800; color: var(--text); letter-spacing: -0.02em; }
    .stat-sub { font-size: 12px; color: var(--muted); }

    /* 7-Day Spark Chart */
    .chart-bars {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 8px;
      align-items: end;
      height: 120px;
      margin-top: 16px;
      padding-top: 12px;
    }
    .chart-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      height: 100%;
      justify-content: flex-end;
    }
    .chart-bar-bg {
      width: 100%;
      max-width: 34px;
      height: 82px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      display: flex;
      align-items: flex-end;
      overflow: hidden;
    }
    .chart-bar-fill {
      width: 100%;
      background: linear-gradient(180deg, #C6FF00 0%, rgba(198, 255, 0, 0.45) 100%);
      border-radius: 8px;
      min-height: 4px;
      transition: height 0.3s ease;
    }
    .chart-lbl { font-size: 10px; color: var(--muted); font-weight: 600; }
    .chart-val { font-size: 10px; color: #D8DEC9; font-weight: 700; }

    /* Toolbar & Responsive List/Table */
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 14px;
    }
    .toolbar .input { flex: 1; min-width: 190px; padding: 10px 14px; font-size: 13px; }
    .select-input {
      background: var(--surface-2);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: var(--radius-sm);
      padding: 10px 12px;
      color: var(--text);
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      outline: none;
    }
    .desktop-table-wrap { display: none; overflow-x: auto; }
    .mobile-cards-wrap { display: grid; gap: 10px; }
    @media (min-width: 768px) {
      .desktop-table-wrap { display: block; }
      .mobile-cards-wrap { display: none; }
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 12px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.06); vertical-align: middle; }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); font-weight: 700; }
    .m-card {
      background: var(--surface-2);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: var(--radius-md);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .m-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
    .m-card-meta { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; color: var(--muted); }
    .action-group { display: flex; flex-wrap: wrap; gap: 6px; }
    .pager {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 14px;
      font-size: 12px;
      color: var(--muted);
    }

    /* Sub-tabs & KV & Modal */
    .subtabs { display: inline-flex; gap: 6px; background: var(--surface-2); padding: 4px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.08); }
    .subtab-btn {
      border: none; background: transparent; color: var(--muted); font-family: inherit; font-size: 12px; font-weight: 700;
      padding: 7px 14px; border-radius: 999px; cursor: pointer;
    }
    .subtab-btn.active { background: var(--lime); color: #0A0B08; }
    .kv-list { display: grid; gap: 10px; margin-top: 12px; }
    .kv-row {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 12px 14px; background: var(--surface-2); border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: var(--radius-sm); font-size: 13px;
    }
    .kv-row span:first-child { color: var(--muted); }
    .code-box {
      margin-top: 12px; padding: 14px; background: var(--surface-2); border: 1px solid var(--border-strong);
      border-radius: var(--radius-sm); font-family: monospace; font-size: 13px; word-break: break-all; color: var(--lime);
    }
    .ram-bar { height: 8px; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; margin-top: 10px; }
    .ram-fill { height: 100%; background: var(--lime); transition: width 0.3s ease; }
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0, 0, 0, 0.72); backdrop-filter: blur(8px);
      display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 200;
    }
    .modal-card { width: 100%; max-width: 420px; }
    .feed-row {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 13px;
    }
    .feed-row:last-child { border-bottom: none; }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <span class="brand-dot"></span>
        <span>Clear Status</span>
        <span id="live-indicator" class="live-pill hidden"><span class="live-dot"></span>LIVE</span>
      </div>
      <div style="display:flex; align-items:center; gap:6px;">
        <button id="install-pwa-btn" class="btn btn-primary btn-sm hidden" type="button">Install App</button>
        <button id="topbar-sync-chip-btn" class="btn btn-secondary btn-sm hidden" type="button">Sync</button>
        <a href="/" class="btn btn-secondary btn-sm">Portal</a>
        <button id="admin-logout-btn" class="btn btn-danger btn-sm hidden" type="button">Keluar</button>
      </div>
    </header>

    <!-- UNAUTHENTICATED ADMIN LOGIN -->
    <main id="admin-login-view" class="login-wrap">
      <section class="card login-card">
        <div class="section-label">Akses Terhad</div>
        <h2>Log Masuk Admin</h2>
        <p class="sub" style="margin-top:6px;">Masukkan Kod Akses Admin untuk mengurus ahli, jualan CHIP Asia dan bot WhatsApp secara real-time.</p>
        <div style="margin-top:16px;">
          <label class="field-label" for="admin-code-input">Kod Akses Admin</label>
          <input id="admin-code-input" class="input" type="password" autocomplete="current-password" placeholder="Masukkan kod akses...">
          <button id="admin-login-btn" class="btn btn-primary btn-full" style="margin-top:14px;" type="button">Log Masuk Panel Admin</button>
        </div>
        <div id="admin-login-alert" class="alert"></div>
      </section>
    </main>

    <!-- AUTHENTICATED SAAS ADMIN PANEL -->
    <main id="admin-panel-view" class="hidden">
      <nav class="desktop-tabs" role="tablist">
        <button class="tab-btn active" data-tab="overview" type="button">Ringkasan</button>
        <button class="tab-btn" data-tab="users" type="button">Ahli &amp; Web Login</button>
        <button class="tab-btn" data-tab="finance" type="button">Kewangan CHIP &amp; Log</button>
        <button class="tab-btn" data-tab="system" type="button">Bot &amp; Sistem</button>
      </nav>

      <!-- TAB 1: RINGKASAN -->
      <section id="tab-overview" class="tab-pane">
        <div class="grid-4">
          <div class="kpi-card accent">
            <div class="stat-label">Hasil Bersih CHIP</div>
            <div class="stat-val" id="ov-net-rev" style="color:var(--lime);">RM0.00</div>
            <div class="stat-sub" id="ov-gross-rev">Kasar: RM0.00 (0 order)</div>
          </div>
          <div class="kpi-card">
            <div class="stat-label">Hasil Hari Ini</div>
            <div class="stat-val" id="ov-today-rev">RM0.00</div>
            <div class="stat-sub" id="ov-chip-sync">CHIP Asia Live</div>
          </div>
          <div class="kpi-card">
            <div class="stat-label">Ahli Aktif</div>
            <div class="stat-val" id="ov-active-subs">0</div>
            <div class="stat-sub" id="ov-total-users">Daripada 0 pengguna (WA: 0 • Web: 0)</div>
          </div>
          <div class="kpi-card">
            <div class="stat-label">Muat Naik Hari Ini</div>
            <div class="stat-val" id="ov-today-uploads">0</div>
            <div class="stat-sub" id="ov-bot-inline">Bot: -</div>
          </div>
        </div>

        <div class="grid-2" style="margin-top:16px;">
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <div class="section-label" style="margin:0;">Prestasi 7 Hari</div>
                <h2>Trend Jualan CHIP (RM)</h2>
              </div>
              <span class="pill-badge">MYT</span>
            </div>
            <div id="rev-chart-bars" class="chart-bars"></div>
          </div>

          <div class="card">
            <div class="section-label">Suapan Real-Time</div>
            <h2>Bayaran &amp; Upload Terkini</h2>
            <div id="live-activity-feed" style="margin-top:10px;"></div>
          </div>
        </div>
      </section>

      <!-- TAB 2: AHLI & WEB LOGIN -->
      <section id="tab-users" class="tab-pane hidden">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
            <div>
              <div class="section-label" style="margin:0;">Skala 1M+ Pengguna (DATA_DIR)</div>
              <h2>Pengurusan Ahli &amp; Web Login</h2>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button id="open-add-member-btn" class="btn btn-primary btn-sm" type="button">+ Tambah Ahli</button>
              <button id="refresh-users-btn" class="btn btn-secondary btn-sm" type="button">Muat Semula</button>
            </div>
          </div>

          <div class="m-card" style="margin-bottom:14px; border-color:var(--border-strong);">
            <div style="font-size:12px; font-weight:800; color:var(--lime); text-transform:uppercase; letter-spacing:0.05em;">Pulihkan / Aktifkan Manual</div>
            <div class="toolbar" style="margin-bottom:0;">
              <input id="restore-phone-input" class="input" type="tel" placeholder="No. WhatsApp (cth: 0123456789)">
              <input id="restore-days-input" class="input" type="number" min="1" max="3650" value="30" style="max-width:110px;" title="Tempoh Hari">
              <button id="restore-submit-btn" class="btn btn-primary btn-sm" type="button">Pulihkan Akses</button>
            </div>
          </div>

          <div class="toolbar">
            <input id="user-search-input" class="input" type="search" placeholder="Cari nombor telefon atau nama...">
            <select id="user-source-filter" class="select-input">
              <option value="all">Semua Sumber</option>
              <option value="web">Web</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
            <select id="user-status-filter" class="select-input">
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="free">Percuma</option>
            </select>
          </div>

          <div id="users-alert" class="alert" style="margin-bottom:10px;"></div>

          <div id="users-mobile-cards" class="mobile-cards-wrap"></div>

          <div class="desktop-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Telefon / Nama</th>
                  <th>Sumber</th>
                  <th>Status</th>
                  <th>Tamat Tempoh</th>
                  <th>Kuota Percuma</th>
                  <th>Log Web</th>
                  <th>Tindakan</th>
                </tr>
              </thead>
              <tbody id="users-table-body"></tbody>
            </table>
          </div>

          <div class="pager">
            <span id="users-pager-info">Menunjukkan 0 ahli</span>
            <div style="display:flex; gap:8px;">
              <button id="users-prev-btn" class="btn btn-secondary btn-sm" type="button">Sebelum</button>
              <button id="users-next-btn" class="btn btn-secondary btn-sm" type="button">Seterusnya</button>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB 3: KEWANGAN CHIP & LOG -->
      <section id="tab-finance" class="tab-pane hidden">
        <div class="grid-3" style="margin-bottom:16px;">
          <div class="kpi-card accent">
            <div class="stat-label">Jumlah Kutipan Kasar</div>
            <div class="stat-val" id="fin-gross" style="color:var(--lime);">RM0.00</div>
            <div class="stat-sub" id="fin-orders">0 transaksi berjaya</div>
          </div>
          <div class="kpi-card">
            <div class="stat-label">Anggaran Caj CHIP</div>
            <div class="stat-val" id="fin-fees">RM0.00</div>
            <div class="stat-sub">FPX / Kad / eWallet</div>
          </div>
          <div class="kpi-card">
            <div class="stat-label">Hasil Bersih</div>
            <div class="stat-val" id="fin-net">RM0.00</div>
            <div class="stat-sub" id="fin-sync-time">Belum diselaraskan</div>
          </div>
        </div>

        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
            <div class="subtabs">
              <button type="button" class="subtab-btn active" data-subtab="tx">Transaksi CHIP Asia</button>
              <button type="button" class="subtab-btn" data-subtab="uploads">Log Upload Media</button>
            </div>
            <button id="btn-sync-chip" class="btn btn-primary btn-sm" type="button">Sync CHIP Sekarang</button>
          </div>
          <div id="finance-alert" class="alert" style="margin-bottom:10px;"></div>

          <div id="subtab-tx">
            <div id="tx-mobile-cards" class="mobile-cards-wrap"></div>
            <div class="desktop-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tarikh</th>
                    <th>Pelanggan</th>
                    <th>Kasar</th>
                    <th>Caj</th>
                    <th>Bersih</th>
                    <th>Kaedah</th>
                  </tr>
                </thead>
                <tbody id="tx-table-body"></tbody>
              </table>
            </div>
          </div>

          <div id="subtab-uploads" class="hidden">
            <div id="uploads-mobile-cards" class="mobile-cards-wrap"></div>
            <div class="desktop-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Masa</th>
                    <th>Telefon</th>
                    <th>Sumber</th>
                    <th>Jenis / Mod</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody id="uploads-table-body"></tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB 4: BOT & SISTEM -->
      <section id="tab-system" class="tab-pane hidden">
        <div class="card">
          <div class="section-label">Kawalan Bot &amp; Pelayan</div>
          <h2>Status WhatsApp &amp; Sistem</h2>
          <div class="kv-list">
            <div class="kv-row"><span>Status Sambungan Bot</span><strong id="sys-wa-status">-</strong></div>
            <div class="kv-row"><span>Nombor Bot</span><strong id="sys-wa-phone">-</strong></div>
            <div class="kv-row"><span>Memori Pelayan (RSS / Heap)</span><strong id="sys-ram">-</strong></div>
            <div class="kv-row"><span>Masa Operasi (Uptime)</span><strong id="sys-uptime">-</strong></div>
            <div class="kv-row"><span>CHIP In Asia API</span><strong id="sys-chip">-</strong></div>
            <div class="kv-row"><span>FFmpeg Lock / Giliran</span><strong id="sys-queue">-</strong></div>
          </div>
          <div class="ram-bar"><div id="sys-ram-fill" class="ram-fill" style="width:0%;"></div></div>
          <div id="sys-pairing-box" class="code-box hidden"></div>
          <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:16px;">
            <button id="btn-trigger-gc" class="btn btn-secondary btn-sm" type="button">Bersihkan Memori (GC)</button>
            <button id="btn-reset-wa" class="btn btn-danger btn-sm" type="button">Minta Kod Pairing Baru (Reset Auth)</button>
            <button id="btn-refresh-sys" class="btn btn-primary btn-sm" type="button">Segar Semula Status</button>
          </div>
          <div id="sys-alert" class="alert"></div>
        </div>
      </section>
    </main>
  </div>

  <!-- MOBILE BOTTOM FLOATING PILL NAV -->
  <nav id="mobile-bottom-nav" class="mobile-nav hidden">
    <button class="mnav-btn active" data-tab="overview" type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>
      <span>Ringkasan</span>
    </button>
    <button class="mnav-btn" data-tab="users" type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
      <span>Ahli</span>
    </button>
    <button class="mnav-btn" data-tab="finance" type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
      <span>Kewangan</span>
    </button>
    <button class="mnav-btn" data-tab="system" type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
      <span>Sistem</span>
    </button>
  </nav>

  <!-- ADD MEMBER MODAL -->
  <div id="add-member-modal" class="modal-backdrop hidden">
    <section class="card modal-card">
      <div class="section-label">Pengaktifan Manual</div>
      <h2>Tambah / Aktifkan Ahli</h2>
      <div style="margin-top:14px; display:grid; gap:12px;">
        <div>
          <label class="field-label" for="add-phone-input">Nombor WhatsApp</label>
          <input id="add-phone-input" class="input" type="tel" placeholder="Contoh: 0123456789">
        </div>
        <div>
          <label class="field-label" for="add-name-input">Nama (Pilihan)</label>
          <input id="add-name-input" class="input" type="text" placeholder="Contoh: Ali">
        </div>
        <div>
          <label class="field-label" for="add-days-input">Tempoh (Hari)</label>
          <input id="add-days-input" class="input" type="number" min="1" max="3650" value="30">
        </div>
      </div>
      <div id="add-member-alert" class="alert"></div>
      <div style="display:flex; gap:10px; margin-top:16px;">
        <button id="cancel-add-member-btn" class="btn btn-secondary btn-full" type="button">Batal</button>
        <button id="confirm-add-member-btn" class="btn btn-primary btn-full" type="button">Aktifkan</button>
      </div>
    </section>
  </div>

  <script>
    (function () {
      let cachedDashboard = null;
      let activeTab = 'overview';
      let currentPage = 1;
      const PAGE_SIZE = 25;
      let sseSource = null;

      const $ = (id) => document.getElementById(id);

      function showAlert(el, msg, type) {
        if (!el) return;
        el.textContent = msg;
        el.className = 'alert show ' + (type || 'info');
      }
      function hideAlert(el) {
        if (!el) return;
        el.textContent = '';
        el.className = 'alert';
      }

      async function apiPost(url, body) {
        const res = await fetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: JSON.stringify(body || {})
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Permintaan gagal (' + res.status + ')');
        return data;
      }

      function switchTab(tabName) {
        activeTab = tabName || 'overview';
        document.querySelectorAll('.tab-btn, .mnav-btn').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-tab') === activeTab);
        });
        document.querySelectorAll('.tab-pane').forEach((p) => {
          p.classList.toggle('hidden', p.id !== 'tab-' + activeTab);
        });
      }

      function connectAdminStream() {
        if (sseSource) return;
        try {
          sseSource = new EventSource('/api/admin/stream');
          sseSource.addEventListener('update', () => {
            loadAdminDashboard();
          });
          sseSource.onerror = () => {
            if (sseSource) {
              sseSource.close();
              sseSource = null;
            }
            setTimeout(() => {
              if (!$('admin-panel-view').classList.contains('hidden')) connectAdminStream();
            }, 5000);
          };
        } catch {}
      }

      function setLoggedIn(isAuth) {
        $('admin-login-view').classList.toggle('hidden', isAuth);
        $('admin-panel-view').classList.toggle('hidden', !isAuth);
        $('admin-logout-btn').classList.toggle('hidden', !isAuth);
        $('topbar-sync-chip-btn').classList.toggle('hidden', !isAuth);
        $('live-indicator').classList.toggle('hidden', !isAuth);
        $('mobile-bottom-nav').classList.toggle('hidden', !isAuth);
        if (isAuth) {
          connectAdminStream();
        } else if (sseSource) {
          sseSource.close();
          sseSource = null;
        }
      }

      function makeBadge(text, cls) {
        const sp = document.createElement('span');
        sp.className = 'pill-badge ' + (cls || '');
        sp.textContent = text;
        return sp;
      }

      function makeUserActionButtons(phone) {
        const grp = document.createElement('div');
        grp.className = 'action-group';

        const btnAct = document.createElement('button');
        btnAct.type = 'button';
        btnAct.className = 'btn btn-primary btn-sm';
        btnAct.textContent = '+30 Hari';
        btnAct.addEventListener('click', () => runUserAction('activate30', phone));

        const btnReset = document.createElement('button');
        btnReset.type = 'button';
        btnReset.className = 'btn btn-secondary btn-sm';
        btnReset.textContent = 'Reset Kuota';
        btnReset.addEventListener('click', () => runUserAction('resetQuota', phone));

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'btn btn-danger btn-sm';
        btnDel.textContent = 'Padam';
        btnDel.addEventListener('click', () => {
          if (confirm('Padam pengguna ' + phone + '?')) runUserAction('deleteUser', phone);
        });

        grp.appendChild(btnAct);
        grp.appendChild(btnReset);
        grp.appendChild(btnDel);
        return grp;
      }

      function renderUsersList() {
        if (!cachedDashboard) return;
        const tbody = $('users-table-body');
        const mWrap = $('users-mobile-cards');
        tbody.textContent = '';
        mWrap.textContent = '';

        const q = ($('user-search-input').value || '').trim().toLowerCase();
        const srcFilter = $('user-source-filter').value;
        const statusFilter = $('user-status-filter').value;

        const filtered = (cachedDashboard.users || []).filter((u) => {
          if (q && !(String(u.phone || '').toLowerCase().includes(q) || String(u.name || '').toLowerCase().includes(q))) return false;
          if (srcFilter !== 'all' && u.source !== srcFilter) return false;
          if (statusFilter === 'active' && !u.isActive) return false;
          if (statusFilter === 'free' && u.isActive) return false;
          return true;
        });

        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const startIdx = (currentPage - 1) * PAGE_SIZE;
        const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

        $('users-pager-info').textContent = total === 0
          ? 'Tiada ahli ditemui'
          : 'Menunjukkan ' + (startIdx + 1) + '–' + Math.min(startIdx + PAGE_SIZE, total) + ' daripada ' + total + ' ahli (Halaman ' + currentPage + '/' + totalPages + ')';
        $('users-prev-btn').disabled = currentPage <= 1;
        $('users-next-btn').disabled = currentPage >= totalPages;

        if (pageItems.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 7;
          td.style.color = '#8E9387';
          td.textContent = 'Tiada pengguna ditemui.';
          tr.appendChild(td);
          tbody.appendChild(tr);

          const emptyDiv = document.createElement('div');
          emptyDiv.className = 'm-card';
          emptyDiv.style.color = '#8E9387';
          emptyDiv.textContent = 'Tiada pengguna ditemui.';
          mWrap.appendChild(emptyDiv);
          return;
        }

        pageItems.forEach((u) => {
          // Desktop Row
          const tr = document.createElement('tr');
          const tdPhone = document.createElement('td');
          const strongPhone = document.createElement('strong');
          strongPhone.textContent = u.phone;
          const smallName = document.createElement('div');
          smallName.style.fontSize = '11px';
          smallName.style.color = '#8E9387';
          smallName.textContent = u.name || '-';
          tdPhone.appendChild(strongPhone);
          tdPhone.appendChild(smallName);

          const tdSource = document.createElement('td');
          tdSource.appendChild(makeBadge(u.source === 'web' ? 'Web' : 'WhatsApp', u.source === 'web' ? '' : 'muted'));

          const tdStatus = document.createElement('td');
          tdStatus.appendChild(makeBadge(u.isActive ? 'Aktif' : 'Percuma', u.isActive ? '' : 'muted'));

          const tdExp = document.createElement('td');
          tdExp.textContent = u.expiryDate || '-';

          const tdQuota = document.createElement('td');
          tdQuota.textContent = 'V:' + (u.dailyFreeUsage?.videos || 0) + '/1 • P:' + (u.dailyFreeUsage?.photos || 0) + '/1';

          const tdWebLogin = document.createElement('td');
          tdWebLogin.style.fontSize = '12px';
          tdWebLogin.style.color = '#8E9387';
          tdWebLogin.textContent = u.lastWebLoginAt ? new Date(u.lastWebLoginAt).toLocaleString('ms-MY') : '-';

          const tdActions = document.createElement('td');
          tdActions.appendChild(makeUserActionButtons(u.phone));

          tr.appendChild(tdPhone);
          tr.appendChild(tdSource);
          tr.appendChild(tdStatus);
          tr.appendChild(tdExp);
          tr.appendChild(tdQuota);
          tr.appendChild(tdWebLogin);
          tr.appendChild(tdActions);
          tbody.appendChild(tr);

          // Mobile Card
          const card = document.createElement('div');
          card.className = 'm-card';
          const top = document.createElement('div');
          top.className = 'm-card-top';
          const left = document.createElement('div');
          const mPhone = document.createElement('div');
          mPhone.style.fontWeight = '800';
          mPhone.style.fontSize = '14px';
          mPhone.textContent = u.phone;
          const mName = document.createElement('div');
          mName.style.fontSize = '12px';
          mName.style.color = '#8E9387';
          mName.textContent = u.name || '-';
          left.appendChild(mPhone);
          left.appendChild(mName);

          const right = document.createElement('div');
          right.style.display = 'flex';
          right.style.gap = '6px';
          right.appendChild(makeBadge(u.source === 'web' ? 'Web' : 'WA', u.source === 'web' ? '' : 'muted'));
          right.appendChild(makeBadge(u.isActive ? 'Aktif' : 'Percuma', u.isActive ? '' : 'muted'));

          top.appendChild(left);
          top.appendChild(right);

          const meta = document.createElement('div');
          meta.className = 'm-card-meta';
          meta.textContent = 'Tamat: ' + (u.expiryDate || '-') + ' • Kuota: V ' + (u.dailyFreeUsage?.videos || 0) + '/1, P ' + (u.dailyFreeUsage?.photos || 0) + '/1';

          card.appendChild(top);
          card.appendChild(meta);
          card.appendChild(makeUserActionButtons(u.phone));
          mWrap.appendChild(card);
        });
      }

      function renderDashboard(data) {
        cachedDashboard = data;
        const ov = data.overview || {};

        $('ov-net-rev').textContent = 'RM' + (ov.netRevenue || '0.00');
        $('ov-gross-rev').textContent = 'Kasar: RM' + (ov.grossRevenue || '0.00') + ' (' + (ov.paidOrders || 0) + ' order)';
        $('ov-today-rev').textContent = 'RM' + (ov.todayRevenue || '0.00');
        $('ov-chip-sync').textContent = ov.chipLastSyncedAt ? ('Sync: ' + new Date(ov.chipLastSyncedAt).toLocaleTimeString('ms-MY')) : 'CHIP Asia Live';
        $('ov-active-subs').textContent = String(ov.activeSubscribers || 0);
        $('ov-total-users').textContent = 'Daripada ' + (ov.totalUsers || 0) + ' ahli (WA: ' + (ov.whatsappUsers || 0) + ' • Web: ' + (ov.webUsers || 0) + ')';
        $('ov-today-uploads').textContent = String(ov.todayUploads || 0);
        $('ov-bot-inline').textContent = (ov.botConnected ? 'Bot Aktif' : 'Bot Terputus') + ' • Giliran: ' + (ov.queuedJobs || 0);

        // 7-Day Revenue Chart
        const chartEl = $('rev-chart-bars');
        chartEl.textContent = '';
        const days = data.last7Days || [];
        const maxRev = Math.max(12, ...days.map((d) => Number(d.revenue || 0)));
        days.forEach((d) => {
          const col = document.createElement('div');
          col.className = 'chart-col';
          const valEl = document.createElement('div');
          valEl.className = 'chart-val';
          valEl.textContent = d.revenue > 0 ? ('RM' + Math.round(d.revenue)) : '-';
          const bg = document.createElement('div');
          bg.className = 'chart-bar-bg';
          const fill = document.createElement('div');
          fill.className = 'chart-bar-fill';
          fill.style.height = Math.max(5, Math.round((Number(d.revenue || 0) / maxRev) * 100)) + '%';
          bg.appendChild(fill);
          const lbl = document.createElement('div');
          lbl.className = 'chart-lbl';
          lbl.textContent = d.label || '';
          col.appendChild(valEl);
          col.appendChild(bg);
          col.appendChild(lbl);
          chartEl.appendChild(col);
        });

        // Live Activity Feed
        const feedEl = $('live-activity-feed');
        feedEl.textContent = '';
        const feedItems = [];
        (data.transactions || []).slice(0, 4).forEach((t) => {
          feedItems.push({
            title: (t.buyerName || t.buyerPhone || 'Pelanggan') + ' — RM' + Number(t.amount || 0).toFixed(2),
            sub: (t.paymentType || 'CHIP Asia') + ' • ' + (t.timestamp ? new Date(t.timestamp).toLocaleString('ms-MY') : '-'),
            badge: 'BAYAR',
            cls: ''
          });
        });
        (data.recentUploads || []).slice(0, 4).forEach((u) => {
          feedItems.push({
            title: (u.phone || '-') + ' • ' + String(u.mediaType || '').toUpperCase(),
            sub: (u.source === 'web' ? 'Portal Web' : 'WhatsApp') + ' • ' + (u.timestamp ? new Date(u.timestamp).toLocaleString('ms-MY') : '-'),
            badge: String(u.mode || 'WA'),
            cls: 'muted'
          });
        });
        if (feedItems.length === 0) {
          const emptyF = document.createElement('div');
          emptyF.style.color = '#8E9387';
          emptyF.style.fontSize = '13px';
          emptyF.textContent = 'Belum ada aktiviti direkodkan.';
          feedEl.appendChild(emptyF);
        } else {
          feedItems.slice(0, 6).forEach((item) => {
            const row = document.createElement('div');
            row.className = 'feed-row';
            const left = document.createElement('div');
            const t = document.createElement('div');
            t.style.fontWeight = '700';
            t.textContent = item.title;
            const s = document.createElement('div');
            s.style.fontSize = '11px';
            s.style.color = '#8E9387';
            s.textContent = item.sub;
            left.appendChild(t);
            left.appendChild(s);
            row.appendChild(left);
            row.appendChild(makeBadge(item.badge, item.cls));
            feedEl.appendChild(row);
          });
        }

        renderUsersList();

        // Finance KPIs
        $('fin-gross').textContent = 'RM' + (ov.grossRevenue || '0.00');
        $('fin-orders').textContent = (ov.paidOrders || 0) + ' transaksi berjaya';
        $('fin-fees').textContent = 'RM' + (ov.totalFees || '0.00');
        $('fin-net').textContent = 'RM' + (ov.netRevenue || '0.00');
        $('fin-sync-time').textContent = ov.chipLastSyncedAt ? ('Sync: ' + new Date(ov.chipLastSyncedAt).toLocaleString('ms-MY')) : 'Rekod tempatan';

        // Transactions Table & Mobile Cards
        const txBody = $('tx-table-body');
        const txCards = $('tx-mobile-cards');
        txBody.textContent = '';
        txCards.textContent = '';
        const txs = data.transactions || [];
        if (txs.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 6;
          td.style.color = '#8E9387';
          td.textContent = 'Tiada rekod transaksi CHIP.';
          tr.appendChild(td);
          txBody.appendChild(tr);
        } else {
          txs.slice(0, 35).forEach((t) => {
            const tr = document.createElement('tr');
            [
              t.timestamp ? new Date(t.timestamp).toLocaleString('ms-MY') : '-',
              (t.buyerName || '-') + ' (' + (t.buyerPhone || '-') + ')',
              'RM' + Number(t.amount || 0).toFixed(2),
              'RM' + Number(t.feeAmount || 0).toFixed(2),
              'RM' + Number(t.netAmount || 0).toFixed(2),
              t.paymentType || 'CHIP Asia'
            ].forEach((val, idx) => {
              const td = document.createElement('td');
              td.textContent = val;
              if (idx === 4) { td.style.color = '#C6FF00'; td.style.fontWeight = '700'; }
              tr.appendChild(td);
            });
            txBody.appendChild(tr);

            const mc = document.createElement('div');
            mc.className = 'm-card';
            const top = document.createElement('div');
            top.className = 'm-card-top';
            const left = document.createElement('div');
            left.style.fontWeight = '700';
            left.textContent = (t.buyerName || '-') + ' (' + (t.buyerPhone || '-') + ')';
            const amt = document.createElement('strong');
            amt.style.color = '#C6FF00';
            amt.textContent = 'RM' + Number(t.netAmount || 0).toFixed(2);
            top.appendChild(left);
            top.appendChild(amt);
            const sub = document.createElement('div');
            sub.className = 'm-card-meta';
            sub.textContent = (t.paymentType || 'CHIP Asia') + ' • Kasar RM' + Number(t.amount || 0).toFixed(2) + ' • ' + (t.timestamp ? new Date(t.timestamp).toLocaleString('ms-MY') : '-');
            mc.appendChild(top);
            mc.appendChild(sub);
            txCards.appendChild(mc);
          });
        }

        // Uploads Table & Mobile Cards
        const upBody = $('uploads-table-body');
        const upCards = $('uploads-mobile-cards');
        upBody.textContent = '';
        upCards.textContent = '';
        const uploads = data.recentUploads || [];
        if (uploads.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 5;
          td.style.color = '#8E9387';
          td.textContent = 'Tiada rekod muat naik lagi.';
          tr.appendChild(td);
          upBody.appendChild(tr);
        } else {
          uploads.slice(0, 35).forEach((u) => {
            const tr = document.createElement('tr');
            [
              u.timestamp ? new Date(u.timestamp).toLocaleString('ms-MY') : '-',
              u.phone || '-',
              u.source === 'web' ? 'Web' : 'WhatsApp',
              (u.mediaType || '').toUpperCase() + ' (' + (u.mode || 'WA') + ')',
              u.status || '-'
            ].forEach((val) => {
              const td = document.createElement('td');
              td.textContent = val;
              tr.appendChild(td);
            });
            upBody.appendChild(tr);

            const mc = document.createElement('div');
            mc.className = 'm-card';
            const top = document.createElement('div');
            top.className = 'm-card-top';
            const left = document.createElement('strong');
            left.textContent = u.phone || '-';
            top.appendChild(left);
            top.appendChild(makeBadge((u.mediaType || '').toUpperCase() + ' • ' + (u.mode || 'WA'), u.source === 'web' ? '' : 'muted'));
            const sub = document.createElement('div');
            sub.className = 'm-card-meta';
            sub.textContent = (u.source === 'web' ? 'Web' : 'WhatsApp') + ' • ' + (u.status || '-') + ' • ' + (u.timestamp ? new Date(u.timestamp).toLocaleString('ms-MY') : '-');
            mc.appendChild(top);
            mc.appendChild(sub);
            upCards.appendChild(mc);
          });
        }

        // System Tab
        const sys = data.system || {};
        $('sys-wa-status').textContent = sys.botConnected ? 'Bersambung (Aktif)' : (sys.botStatus || 'Menyambung...');
        $('sys-wa-status').style.color = sys.botConnected ? '#C6FF00' : '#FF6B6B';
        $('sys-wa-phone').textContent = sys.botPhone ? '+' + sys.botPhone : '-';
        $('sys-ram').textContent = (sys.rssMB || '0') + ' MB / 384 MB (Heap ' + (sys.heapMB || '0') + ' MB)';
        $('sys-ram-fill').style.width = Math.min(100, Math.round(((parseFloat(sys.rssMB) || 0) / 384) * 100)) + '%';
        $('sys-uptime').textContent = sys.uptimeText || '-';
        $('sys-chip').textContent = sys.chipConfigured ? 'Dikonfigurasi (Aktif)' : 'Belum Dikonfigurasi';
        $('sys-queue').textContent = (sys.ffmpegBusy ? 'Sedang Memproses' : 'Sedia') + ' (' + (sys.queuedJobs || 0) + ' dalam giliran)';

        const pairBox = $('sys-pairing-box');
        if (!sys.botConnected && (sys.pairingCode || sys.qr)) {
          pairBox.classList.remove('hidden');
          pairBox.textContent = sys.pairingCode
            ? 'Kod Pautan WhatsApp (8-Digit): ' + sys.pairingCode
            : 'QR String Aktif: ' + sys.qr;
        } else {
          pairBox.classList.add('hidden');
        }
      }

      async function loadAdminDashboard() {
        try {
          const res = await fetch('/api/admin/dashboard', { credentials: 'same-origin' });
          if (res.status === 401) {
            setLoggedIn(false);
            return;
          }
          if (!res.ok) return;
          const data = await res.json();
          setLoggedIn(true);
          renderDashboard(data);
        } catch (err) {
          console.error(err);
        }
      }

      async function runUserAction(action, phone) {
        hideAlert($('users-alert'));
        try {
          const res = await apiPost('/api/admin/user-action', { action, phone });
          showAlert($('users-alert'), res.message || 'Tindakan berjaya.', 'success');
          await loadAdminDashboard();
        } catch (err) {
          showAlert($('users-alert'), err.message, 'error');
        }
      }

      async function syncChipNow() {
        hideAlert($('finance-alert'));
        $('btn-sync-chip').disabled = true;
        $('topbar-sync-chip-btn').disabled = true;
        try {
          const res = await apiPost('/api/admin/sync-chip', {});
          showAlert($('finance-alert'), res.message || 'Sync CHIP selesai.', 'success');
          await loadAdminDashboard();
        } catch (err) {
          showAlert($('finance-alert'), err.message, 'error');
        } finally {
          $('btn-sync-chip').disabled = false;
          $('topbar-sync-chip-btn').disabled = false;
        }
      }

      $('admin-login-btn').addEventListener('click', async () => {
        const code = $('admin-code-input').value;
        hideAlert($('admin-login-alert'));
        $('admin-login-btn').disabled = true;
        try {
          await apiPost('/api/admin/login', { code });
          $('admin-code-input').value = '';
          await loadAdminDashboard();
        } catch (err) {
          showAlert($('admin-login-alert'), err.message, 'error');
        } finally {
          $('admin-login-btn').disabled = false;
        }
      });
      $('admin-code-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('admin-login-btn').click(); });

      $('admin-logout-btn').addEventListener('click', async () => {
        try { await apiPost('/api/admin/logout', {}); } catch {}
        setLoggedIn(false);
      });

      document.querySelectorAll('.tab-btn, .mnav-btn').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
      });

      document.querySelectorAll('.subtab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sub = btn.getAttribute('data-subtab');
          document.querySelectorAll('.subtab-btn').forEach((b) => b.classList.toggle('active', b === btn));
          $('subtab-tx').classList.toggle('hidden', sub !== 'tx');
          $('subtab-uploads').classList.toggle('hidden', sub !== 'uploads');
        });
      });

      $('user-search-input').addEventListener('input', () => { currentPage = 1; renderUsersList(); });
      $('user-source-filter').addEventListener('change', () => { currentPage = 1; renderUsersList(); });
      $('user-status-filter').addEventListener('change', () => { currentPage = 1; renderUsersList(); });
      $('users-prev-btn').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderUsersList(); } });
      $('users-next-btn').addEventListener('click', () => { currentPage++; renderUsersList(); });
      $('refresh-users-btn').addEventListener('click', loadAdminDashboard);
      $('btn-refresh-sys').addEventListener('click', loadAdminDashboard);
      $('btn-sync-chip').addEventListener('click', syncChipNow);
      $('topbar-sync-chip-btn').addEventListener('click', syncChipNow);

      $('restore-submit-btn').addEventListener('click', async () => {
        hideAlert($('users-alert'));
        const phone = $('restore-phone-input').value.trim();
        const days = parseInt($('restore-days-input').value, 10) || 30;
        if (!phone) {
          showAlert($('users-alert'), 'Sila masukkan No. WhatsApp untuk dipulihkan.', 'error');
          return;
        }
        $('restore-submit-btn').disabled = true;
        try {
          const res = await apiPost('/api/admin/restore-subscriber', { phone, days });
          $('restore-phone-input').value = '';
          showAlert($('users-alert'), res.message || 'Akses dipulihkan.', 'success');
          await loadAdminDashboard();
        } catch (err) {
          showAlert($('users-alert'), err.message, 'error');
        } finally {
          $('restore-submit-btn').disabled = false;
        }
      });

      $('open-add-member-btn').addEventListener('click', () => {
        hideAlert($('add-member-alert'));
        $('add-member-modal').classList.remove('hidden');
      });
      $('cancel-add-member-btn').addEventListener('click', () => $('add-member-modal').classList.add('hidden'));
      $('confirm-add-member-btn').addEventListener('click', async () => {
        hideAlert($('add-member-alert'));
        const phone = $('add-phone-input').value.trim();
        const name = $('add-name-input').value.trim();
        const days = parseInt($('add-days-input').value, 10) || 30;
        try {
          const res = await apiPost('/api/admin/user-action', { action: 'addMember', phone, name, days });
          $('add-phone-input').value = '';
          $('add-name-input').value = '';
          $('add-member-modal').classList.add('hidden');
          showAlert($('users-alert'), res.message || 'Ahli berjaya diaktifkan.', 'success');
          await loadAdminDashboard();
        } catch (err) {
          showAlert($('add-member-alert'), err.message, 'error');
        }
      });

      $('btn-trigger-gc').addEventListener('click', async () => {
        hideAlert($('sys-alert'));
        try {
          const res = await apiPost('/api/admin/system-action', { action: 'triggerGC' });
          showAlert($('sys-alert'), res.message || 'GC selesai.', 'success');
          await loadAdminDashboard();
        } catch (err) {
          showAlert($('sys-alert'), err.message, 'error');
        }
      });

      $('btn-reset-wa').addEventListener('click', async () => {
        if (!confirm('Reset sesi WhatsApp dan jana kod pairing 8-digit baru?')) return;
        hideAlert($('sys-alert'));
        try {
          const res = await apiPost('/api/admin/system-action', { action: 'resetWaSession' });
          showAlert($('sys-alert'), res.message || 'Sesi direset.', 'success');
          setTimeout(loadAdminDashboard, 4500);
        } catch (err) {
          showAlert($('sys-alert'), err.message, 'error');
        }
      });

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }

      let deferredPrompt = null;
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        $('install-pwa-btn').classList.remove('hidden');
      });
      $('install-pwa-btn').addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice.catch(() => {});
        deferredPrompt = null;
        $('install-pwa-btn').classList.add('hidden');
      });
      window.addEventListener('appinstalled', () => {
        $('install-pwa-btn').classList.add('hidden');
      });

      loadAdminDashboard();
      setInterval(() => {
        if (!$('admin-panel-view').classList.contains('hidden')) loadAdminDashboard();
      }, 15000);
    })();
  </script>
</body>
</html>`;

module.exports = {
  FRONT_WEB_HTML,
  ADMIN_WEB_HTML
};
