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

const LEGAL_PRIVACY_HTML = `
  <div class="legal-section">
    <h3>1. Jaminan Zero-Retention Media (Tiada Simpanan Gambar &amp; Video)</h3>
    <p>Wasap Clear mengamalkan dasar <strong>Zero-Retention Media</strong> secara ketat. Semua fail gambar dan video asal yang dimuat naik melalui laman web atau bot WhatsApp diproses secara automatik di dalam storan sementara pelayan dan <strong>dipadam secara kekal serta-merta</strong> sebaik sahaja fail HD dihantar ke WhatsApp anda. Perbualan di pihak akaun bot juga dipadam secara automatik selepas penghantaran selesai.</p>
    <p>Fail media anda <strong>tidak pernah disimpan, diarkibkan, ditonton oleh manusia, digunakan untuk latihan AI, atau dikongsi</strong> kepada mana-mana pihak ketiga.</p>
  </div>
  <div class="legal-section">
    <h3>2. Data Peribadi yang Dikumpul &amp; Tujuan Penggunaan (PDPA 2010 / Akta 709)</h3>
    <p>Selaras dengan <strong>Akta Perlindungan Data Peribadi 2010 (Akta 709)</strong>, kami hanya mengumpul data minimum yang diperlukan semata-mata untuk mengoperasikan perkhidmatan:</p>
    <ul>
      <li><strong>Nombor Telefon WhatsApp:</strong> Untuk pengesahan log masuk kod OTP 6-digit dan penghantaran terus fail video/foto HD ke akaun WhatsApp anda.</li>
      <li><strong>Rekod Status Langganan &amp; Kuota Harian:</strong> Untuk mengurus tempoh akses tanpa had (RM11.99 / 30 hari) serta had percuma harian (1 video + 1 foto, tetapan semula 12:00 tengah malam waktu Malaysia).</li>
      <li><strong>ID Rujukan Transaksi Pembayaran:</strong> Untuk pengesahan automatik dan pengaktifan akaun selepas pembayaran berjaya.</li>
    </ul>
  </div>
  <div class="legal-section">
    <h3>3. Keselamatan Gerbang Pembayaran (CHIP In Asia)</h3>
    <p>Semua transaksi pembayaran langganan (<strong>RM11.99 / 30 Hari</strong>) diproses sepenuhnya melalui gerbang pembayaran berdaftar <strong>CHIP In Asia</strong> (Touch 'n Go eWallet / DuitNow QR / FPX). Wasap Clear <strong>tidak pernah mengumpul, melihat, mengakses, atau menyimpan</strong> kata laluan perbankan internet, nombor kad kredit/debit, kod CVV, atau PIN e-dompet anda.</p>
  </div>
  <div class="legal-section">
    <h3>4. Kawalan Keselamatan, Tempoh Simpanan &amp; Hak Pengguna</h3>
    <p>Semua sambungan dilindungi penyulitan HTTPS/TLS, sesi log masuk dikunci melalui kuki <code>HttpOnly</code> bertandatangan kriptografi, dan semakan fail dilakukan sebelum pemprosesan. Rekod nombor telefon dan status langganan hanya disimpan sepanjang tempoh penggunaan aktif perkhidmatan.</p>
    <p>Di bawah PDPA 2010, anda berhak untuk mengakses, membetulkan, atau memohon pemadaman rekod nombor telefon anda daripada pangkalan data kami dengan menghubungi saluran sokongan rasmi <strong>Wasap Clear</strong> melalui WhatsApp rasmi perkhidmatan.</p>
  </div>
`;
const LEGAL_TERMS_HTML = `
  <div class="legal-section">
    <h3>1. Skop Perkhidmatan</h3>
    <p><strong>Wasap Clear</strong> menyediakan perkhidmatan automasi pengoptimuman video dan foto berdefinisi tinggi (HD) bagi mengurangkan kemerosotan kualiti mampatan di WhatsApp Status. Dengan mengakses laman web atau bot WhatsApp ini, anda bersetuju mematuhi Terma &amp; Syarat ini di bawah <strong>Akta Perdagangan Elektronik 2006</strong> dan <strong>Akta Perlindungan Pengguna 1999</strong>.</p>
  </div>
  <div class="legal-section">
    <h3>2. Pelan Percuma Harian &amp; Langganan RM11.99 / 30 Hari</h3>
    <ul>
      <li><strong>Akses Percuma Harian:</strong> Pengguna berdaftar menerima kuota percuma <strong>1 video dan 1 foto setiap hari</strong> (ditetapkan semula pada jam 12:00 tengah malam waktu Malaysia).</li>
      <li><strong>Langganan Penuh (RM11.99 / 30 Hari):</strong> Memberikan akses tanpa had untuk pemprosesan video dan foto HD selama 30 hari dari tarikh pengaktifan. Pembayaran dibuat secara sekali bayar (tiada caj pembaharuan automatik tanpa persetujuan anda) melalui CHIP In Asia.</li>
    </ul>
  </div>
  <div class="legal-section">
    <h3>3. Polisi Perkhidmatan Digital &amp; Pemulangan Wang</h3>
    <p>Memandangkan perkhidmatan ini melibatkan akses digital segera dan kos sumber pemprosesan pelayan masa nyata, <strong>tiada pemulangan wang (non-refundable)</strong> diberikan setelah akses langganan 30 hari berjaya diaktifkan, kecuali jika berlaku ralat teknikal pelayan yang disahkan menghalang penggunaan perkhidmatan atau caj pembayaran berganda yang disahkan melalui resit CHIP In Asia.</p>
  </div>
  <div class="legal-section">
    <h3>4. Penggunaan Dibenarkan &amp; Larangan Kandungan</h3>
    <p>Anda bertanggungjawab sepenuhnya ke atas fail yang dimuat naik. Anda dilarang memuat naik sebarang kandungan yang menyalahi undang-undang Malaysia, termasuk bahan lucah, penipuan, fitnah, hasutan, pelanggaran hak cipta, atau fail berniat jahat (malware/skrip). Kami berhak menyekat akses mana-mana akaun yang menyalahgunakan sistem atau cuba mengganggu kestabilan pelayan.</p>
  </div>
  <div class="legal-section">
    <h3>5. Penafian Pihak Ketiga &amp; Bidang Kuasa</h3>
    <p>Wasap Clear beroperasi secara bebas dan tidak bergabung secara rasmi dengan WhatsApp LLC atau Meta Platforms, Inc. Ketersediaan penghantaran bergantung kepada kestabilan rangkaian internet dan perkhidmatan WhatsApp. Terma &amp; Syarat ini ditadbir dan ditafsirkan mengikut <strong>Undang-Undang Malaysia</strong>.</p>
  </div>
`;

const FRONT_WEB_HTML = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>Wasap Clear — Muat Naik WhatsApp Status HD Tanpa Pecah</title>
  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#080908">
  <meta name="description" content="Muat naik video &amp; foto berkualiti tinggi untuk WhatsApp Status tanpa pecah. Pemprosesan pantas &amp; penghantaran terus ke WhatsApp dengan jaminan zero-retention.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --canvas: #080908;
      --canvas-2: #0C0E0C;
      --surface: #121512;
      --surface-elev: #161A16;
      --surface-inset: #0B0D0B;
      --line: rgba(255, 255, 255, 0.07);
      --line-lime: rgba(196, 248, 42, 0.18);
      --line-lime-strong: rgba(196, 248, 42, 0.42);
      --ink: #F7F9F7;
      --ink-secondary: #9BA19B;
      --ink-muted: #6C736C;
      --lime: #C4F82A;
      --lime-ink: #080908;
      --lime-soft: rgba(196, 248, 42, 0.1);
      --danger: #FF6B6B;
      --danger-soft: rgba(255, 107, 107, 0.11);
      --ok: #4ADE80;
      --ok-soft: rgba(74, 222, 128, 0.11);
      --r-xl: 22px;
      --r-lg: 16px;
      --r-md: 12px;
      --r-sm: 10px;
      --ease: cubic-bezier(0.22, 1, 0.36, 1);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html { scroll-behavior: smooth; }
    body {
      background-color: var(--canvas);
      background-image: radial-gradient(ellipse 75% 42% at 50% -6%, rgba(196, 248, 42, 0.14), transparent 68%);
      background-attachment: fixed;
      color: var(--ink);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 15px;
      line-height: 1.55;
      min-height: 100vh;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      pointer-events: none;
      opacity: 0.032;
      background-image: radial-gradient(rgba(255,255,255,0.6) 0.5px, transparent 0.5px);
      background-size: 3px 3px;
      z-index: 0;
    }
    a { color: inherit; text-decoration: none; }
    button, input { font-family: inherit; }
    :focus-visible { outline: 2px solid var(--lime); outline-offset: 2px; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
    .tnum { font-variant-numeric: tabular-nums; }
    .hidden { display: none !important; }

    .page {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 1040px;
      margin: 0 auto;
      padding: calc(env(safe-area-inset-top, 0px) + 16px) 16px calc(env(safe-area-inset-bottom, 0px) + 48px);
    }
    @media (min-width: 720px) {
      .page { padding: 24px 28px 64px; }
    }

    /* Floating Capsule Navbar */
    .navbar {
      position: sticky;
      top: 10px;
      z-index: 60;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px 8px 14px;
      background: rgba(18, 21, 18, 0.88);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--line-lime);
      border-radius: 999px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
      margin-bottom: 22px;
    }
    @media (min-width: 640px) {
      .navbar { top: 12px; padding: 10px 14px 10px 18px; margin-bottom: 28px; }
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 700;
      font-size: 15px;
      letter-spacing: -0.02em;
      color: var(--ink);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .brand-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--lime);
      flex-shrink: 0;
    }
    .nav-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--lime);
      background: var(--lime-soft);
      border: 1px solid var(--line-lime);
      white-space: nowrap;
      max-width: 55vw;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .nav-pill.muted {
      color: var(--ink-secondary);
      background: rgba(255,255,255,0.05);
      border-color: var(--line);
    }

    /* Editorial Hero + Interactive Comparison Showcase */
    .hero {
      display: grid;
      grid-template-columns: 1fr;
      gap: 24px;
      align-items: center;
      margin-bottom: 28px;
    }
    @media (min-width: 860px) {
      .hero {
        grid-template-columns: 1.05fr 0.95fr;
        gap: 32px;
        margin-bottom: 36px;
      }
    }
    .hero-copy {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .telemetry-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      align-self: flex-start;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(18, 21, 18, 0.9);
      border: 1px solid var(--line-lime);
      color: var(--lime);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
    .hero h1 {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: clamp(30px, 5.4vw, 46px);
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.03em;
      color: var(--ink);
    }
    .hero h1 .accent { color: var(--lime); }
    .hero-sub {
      color: var(--ink-secondary);
      font-size: 15px;
      line-height: 1.6;
      max-width: 52ch;
    }
    .hero-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      margin-top: 4px;
    }
    .hero-link {
      font-size: 14px;
      font-weight: 500;
      color: var(--ink-secondary);
      padding: 10px 4px;
      transition: color 0.16s var(--ease);
    }
    .hero-link:hover { color: var(--lime); }

    /* Interactive Split-Screen Quality Comparison Slider */
    .compare-frame {
      position: relative;
      border-radius: var(--r-xl);
      background: var(--surface);
      border: 1px solid var(--line-lime);
      padding: 10px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      user-select: none;
      -webkit-user-select: none;
    }
    .compare-stage {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 11;
      border-radius: 14px;
      overflow: hidden;
      background: #060706;
      cursor: ew-resize;
      touch-action: none;
    }
    .compare-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .compare-clip {
      position: absolute;
      inset: 0;
      clip-path: inset(0 0 0 50%);
      will-change: clip-path;
    }
    .compare-divider {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 50%;
      width: 2px;
      background: var(--lime);
      transform: translateX(-1px);
      pointer-events: none;
      box-shadow: 0 0 12px rgba(196, 248, 42, 0.65);
    }
    .compare-handle {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--lime);
      color: var(--lime-ink);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
      pointer-events: none;
      border: 2px solid #080908;
    }
    .compare-tag {
      position: absolute;
      top: 10px;
      padding: 4px 8px;
      border-radius: 7px;
      font-size: 10.5px;
      font-weight: 600;
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      pointer-events: none;
      white-space: nowrap;
    }
    .compare-tag.left {
      left: 10px;
      background: rgba(12, 14, 12, 0.82);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: var(--ink-secondary);
    }
    .compare-tag.right {
      right: 10px;
      background: rgba(12, 14, 12, 0.86);
      border: 1px solid var(--line-lime-strong);
      color: var(--lime);
    }
    .compare-caption {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 10px 4px 2px;
      font-size: 11.5px;
      color: var(--ink-muted);
    }

    /* Cards & Surfaces */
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
    @media (min-width: 760px) {
      .grid-2 { grid-template-columns: repeat(2, 1fr); gap: 20px; }
      .grid-3 { grid-template-columns: repeat(3, 1fr); gap: 16px; }
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--r-xl);
      padding: 20px;
      transition: border-color 0.2s var(--ease), background-color 0.2s var(--ease);
    }
    @media (min-width: 640px) {
      .card { padding: 24px; }
    }
    .card:hover { border-color: rgba(255, 255, 255, 0.13); }
    .card-featured {
      background: linear-gradient(180deg, rgba(196, 248, 42, 0.055) 0%, var(--surface) 44%);
      border-color: var(--line-lime);
    }
    .card-featured:hover { border-color: var(--line-lime-strong); }
    .card + .card { margin-top: 16px; }
    .eyebrow {
      font-size: 12px;
      font-weight: 600;
      color: var(--lime);
      margin-bottom: 6px;
    }
    .card h2 {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--ink);
    }
    .muted { color: var(--ink-secondary); font-size: 14px; }

    /* Controls & 48px Touch Ergonomics */
    .field-label {
      display: block;
      font-size: 13px;
      font-weight: 500;
      color: #D7DDD7;
      margin-bottom: 8px;
    }
    .input {
      width: 100%;
      min-height: 48px;
      background: var(--surface-inset);
      border: 1px solid var(--line);
      border-radius: var(--r-md);
      padding: 12px 14px;
      color: var(--ink);
      font-size: 16px;
      font-weight: 500;
      outline: none;
      transition: border-color 0.18s var(--ease), box-shadow 0.18s var(--ease);
    }
    .input:focus {
      border-color: var(--lime);
      box-shadow: 0 0 0 3px rgba(196, 248, 42, 0.14);
    }
    .input::placeholder { color: var(--ink-muted); }

    /* 6-Box Individual OTP Input */
    .otp-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 6px;
      margin-top: 4px;
    }
    @media (min-width: 440px) {
      .otp-grid { gap: 8px; }
    }
    .otp-cell {
      width: 100%;
      min-width: 0;
      height: 48px;
      background: var(--surface-inset);
      border: 1px solid var(--line);
      border-radius: var(--r-sm);
      color: var(--ink);
      font-family: 'JetBrains Mono', monospace;
      font-size: 18px;
      font-weight: 700;
      text-align: center;
      outline: none;
      transition: border-color 0.16s var(--ease), box-shadow 0.16s var(--ease), background-color 0.16s var(--ease);
    }
    @media (min-width: 440px) {
      .otp-cell { height: 52px; font-size: 20px; border-radius: var(--r-md); }
    }
    .otp-cell:focus {
      border-color: var(--lime);
      background: var(--surface-elev);
      box-shadow: 0 0 0 3px rgba(196, 248, 42, 0.15);
    }

    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 48px;
      padding: 12px 20px;
      border-radius: var(--r-md);
      border: 1px solid transparent;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.12s var(--ease), background-color 0.18s var(--ease), border-color 0.18s var(--ease), opacity 0.18s var(--ease);
    }
    .btn:active:not(:disabled) { transform: scale(0.98); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary {
      background: var(--lime);
      color: var(--lime-ink);
      font-weight: 700;
    }
    .btn-primary:hover:not(:disabled) { background: #D1FF47; }
    .btn-secondary {
      background: rgba(255, 255, 255, 0.05);
      color: var(--ink);
      border-color: var(--line);
    }
    .btn-secondary:hover:not(:disabled) { background: rgba(255, 255, 255, 0.1); }
    .btn-sm { min-height: 40px; padding: 8px 14px; font-size: 13px; border-radius: var(--r-sm); }
    .btn-full { width: 100%; }

    /* Pricing */
    .price-block {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin: 14px 0 8px;
    }
    .price-amount {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 36px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: var(--lime);
    }
    .price-period { font-size: 14px; color: var(--ink-secondary); font-weight: 500; }
    .feature-list {
      list-style: none;
      display: grid;
      gap: 10px;
      margin: 16px 0 20px;
      font-size: 14px;
      color: #DCE2DC;
    }
    .feature-list li { display: flex; align-items: flex-start; gap: 10px; }
    .icon-sm { width: 17px; height: 17px; flex-shrink: 0; margin-top: 2px; color: var(--lime); }

    /* Steps */
    .step-item {
      background: var(--surface-inset);
      border: 1px solid var(--line);
      border-radius: var(--r-lg);
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .step-num {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      color: var(--lime);
    }
    .step-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 15px; font-weight: 700; color: var(--ink); }
    .step-desc { font-size: 13px; color: var(--ink-secondary); line-height: 1.5; }

    /* Logged-in Status Bar & Upload Zone */
    .status-bar {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
      padding: 16px 18px;
      background: var(--surface);
      border: 1px solid var(--line-lime);
      border-radius: var(--r-xl);
      margin-bottom: 16px;
    }
    @media (min-width: 560px) {
      .status-bar { flex-direction: row; align-items: center; justify-content: space-between; }
    }
    .dropzone {
      border: 1.5px dashed var(--line-lime-strong);
      border-radius: var(--r-lg);
      background: var(--surface-inset);
      padding: 32px 20px;
      text-align: center;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      transition: border-color 0.2s var(--ease), background-color 0.2s var(--ease), transform 0.2s var(--ease);
    }
    .dropzone:hover, .dropzone.dragover {
      border-color: var(--lime);
      background: rgba(196, 248, 42, 0.06);
    }
    .file-pill {
      margin-top: 12px;
      padding: 10px 14px;
      border-radius: var(--r-md);
      background: var(--surface-elev);
      border: 1px solid var(--line-lime);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
    }
    .mode-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
      margin-top: 8px;
    }
    @media (min-width: 520px) {
      .mode-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .mode-opt {
      background: var(--surface-inset);
      border: 1px solid var(--line);
      border-radius: var(--r-md);
      padding: 14px;
      text-align: left;
      color: var(--ink);
      cursor: pointer;
      transition: border-color 0.18s var(--ease), background-color 0.18s var(--ease);
    }
    .mode-opt.active {
      border-color: var(--lime);
      background: rgba(196, 248, 42, 0.08);
    }
    .mode-opt strong { display: block; font-size: 14px; margin-bottom: 4px; }
    .mode-opt span { display: block; font-size: 12px; color: var(--ink-secondary); }
    .progress-track {
      margin-top: 14px;
      height: 6px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
      display: none;
    }
    .progress-track.show { display: block; }
    .progress-fill { height: 100%; width: 0%; background: var(--lime); transition: width 0.18s linear; }

    /* Alerts & Toast */
    .alert {
      margin-top: 12px;
      padding: 12px 14px;
      border-radius: var(--r-md);
      font-size: 13px;
      line-height: 1.5;
      display: none;
    }
    .alert.show { display: block; }
    .alert.info { background: var(--lime-soft); border: 1px solid var(--line-lime-strong); color: #EAFFC0; }
    .alert.error { background: var(--danger-soft); border: 1px solid rgba(255, 107, 107, 0.3); color: #FFD6D6; }
    .alert.success { background: var(--ok-soft); border: 1px solid rgba(74, 222, 128, 0.3); color: #D3FDE0; }

    .toast {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 20px);
      left: 50%;
      transform: translate(-50%, 16px);
      background: var(--surface-elev);
      border: 1px solid var(--line-lime-strong);
      color: var(--ink);
      padding: 12px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 500;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.22s var(--ease), transform 0.22s var(--ease);
      z-index: 120;
      max-width: calc(100vw - 32px);
      text-align: center;
    }
    .toast.show { opacity: 1; transform: translate(-50%, 0); }

    /* Luxury Footer & Legal Modal Drawers */
    .footer {
      margin-top: 40px;
      padding-top: 24px;
      border-top: 1px solid var(--line);
      display: flex;
      flex-direction: column;
      gap: 12px;
      color: var(--ink-muted);
      font-size: 13px;
    }
    @media (min-width: 640px) {
      .footer { flex-direction: row; justify-content: space-between; align-items: center; }
    }
    .footer-links {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }
    .footer-link {
      background: none;
      border: none;
      color: var(--ink-secondary);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      padding: 4px 0;
      transition: color 0.16s var(--ease);
    }
    .footer-link:hover { color: var(--lime); }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(6, 7, 6, 0.78);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 12px;
      z-index: 150;
    }
    @media (min-width: 640px) {
      .modal-backdrop { align-items: center; padding: 24px; }
    }
    .modal-sheet {
      width: 100%;
      max-width: 680px;
      max-height: 86vh;
      overflow-y: auto;
      background: var(--surface);
      border: 1px solid var(--line-lime);
      border-radius: var(--r-xl);
      padding: 24px;
      box-shadow: 0 28px 72px rgba(0, 0, 0, 0.72);
    }
    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--line);
      margin-bottom: 16px;
    }
    .legal-section { margin-bottom: 16px; }
    .legal-section h3 {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 15px;
      font-weight: 700;
      color: var(--ink);
      margin-bottom: 6px;
    }
    .legal-section p, .legal-section li {
      font-size: 13.5px;
      color: var(--ink-secondary);
      line-height: 1.65;
    }
    .legal-section ul { padding-left: 18px; margin-top: 6px; display: grid; gap: 6px; }
    .legal-section code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: var(--lime);
      background: rgba(196, 248, 42, 0.08);
      padding: 2px 5px;
      border-radius: 5px;
    }

    /* Subtle Staggered Entrance (Reduced-Motion Safe) */
    .reveal { animation: enterUp 0.42s var(--ease) both; }
    .reveal-d1 { animation-delay: 0.06s; }
    .reveal-d2 { animation-delay: 0.12s; }
    @keyframes enterUp {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      .reveal, .reveal-d1, .reveal-d2 { animation: none !important; }
      html { scroll-behavior: auto; }
    }
  </style>
</head>
<body>
  <div class="page">
    <!-- Floating Capsule Navbar -->
    <header class="navbar">
      <a href="/" class="brand" aria-label="Wasap Clear Utama">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>Wasap Clear</span>
      </a>
      <span id="navbar-status-pill" class="nav-pill">WhatsApp Status HD</span>
    </header>

    <div id="payment-banner" class="alert success" style="margin-bottom:18px;" role="status"></div>

    <!-- LOGGED-OUT VIEW -->
    <main id="logged-out-view">
      <!-- Awwwards-Grade Editorial Hero + Interactive Before/After Comparison -->
      <section class="hero reveal">
        <div class="hero-copy">
          <div class="telemetry-pill mono">Video &amp; Foto HD &bull; Anti-Pecah &bull; Zero-Retention</div>
          <h1>Muat naik Status WhatsApp <span class="accent">kekal tajam</span> tanpa pecah</h1>
          <p class="hero-sub">Hantar fail video atau foto asal terus melalui web ini untuk memintas mampatan WhatsApp. Bot Wasap Clear memproses media anda kepada kualiti HD yang lancar dan menghantarnya terus ke WhatsApp anda.</p>
          <div class="hero-actions">
            <a href="#otp-login-card" class="btn btn-primary">Mula Percuma</a>
            <a href="#pricing-card" class="hero-link">Lihat pelan RM11.99 &rarr;</a>
          </div>
        </div>

        <!-- Interactive Split-Screen Quality Comparison Slider -->
        <div class="compare-frame reveal reveal-d1">
          <div id="compare-stage" class="compare-stage" role="slider" aria-label="Perbandingan kualiti WhatsApp Biasa vs Wasap Clear HD" aria-valuemin="5" aria-valuemax="95" aria-valuenow="52" tabindex="0">
            <canvas id="canvas-before" class="compare-canvas"></canvas>
            <div id="compare-clip" class="compare-clip">
              <canvas id="canvas-after" class="compare-canvas"></canvas>
            </div>
            <span class="compare-tag left">WhatsApp Biasa</span>
            <span class="compare-tag right">Wasap Clear HD</span>
            <div id="compare-divider" class="compare-divider"></div>
            <div id="compare-handle" class="compare-handle" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/></svg>
            </div>
          </div>
          <div class="compare-caption">
            <span>Seret pemisah untuk bandingkan ketajaman</span>
            <span class="mono">Wasap Clear HD Engine</span>
          </div>
        </div>
      </section>

      <!-- Verification + Pricing Grid -->
      <section class="grid-2 reveal reveal-d2">
        <!-- 2-Step WhatsApp OTP Verification Card -->
        <div class="card" id="otp-login-card">
          <div class="eyebrow">Log masuk WhatsApp</div>
          <h2>Sahkan nombor WhatsApp anda</h2>
          <p class="muted" style="margin-top:6px;">Kod pengesahan 6-digit dihantar terus ke WhatsApp anda. Tiada kata laluan diperlukan.</p>

          <div id="otp-step-1" style="margin-top:18px;">
            <label class="field-label" for="phone-input">Nombor WhatsApp (Malaysia)</label>
            <input id="phone-input" class="input mono" type="tel" inputmode="numeric" autocomplete="tel" placeholder="0123456789 atau 60123456789">
            <button id="request-otp-btn" class="btn btn-primary btn-full" style="margin-top:12px;" type="button">Hantar Kod 6-Digit ke WhatsApp</button>
          </div>

          <div id="otp-step-2" class="hidden" style="margin-top:18px;">
            <label class="field-label" for="otp-c0">Masukkan kod 6-digit daripada WhatsApp</label>
            <div class="otp-grid" id="otp-cells-wrap">
              <input id="otp-c0" class="otp-cell" type="text" inputmode="numeric" maxlength="1" autocomplete="one-time-code" aria-label="Digit 1">
              <input id="otp-c1" class="otp-cell" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 2">
              <input id="otp-c2" class="otp-cell" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 3">
              <input id="otp-c3" class="otp-cell" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 4">
              <input id="otp-c4" class="otp-cell" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 5">
              <input id="otp-c5" class="otp-cell" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 6">
            </div>
            <button id="verify-otp-btn" class="btn btn-primary btn-full" style="margin-top:14px;" type="button">Sahkan &amp; Log Masuk</button>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:10px;">
              <button id="change-phone-btn" class="btn btn-secondary btn-sm" type="button">Tukar Nombor</button>
              <button id="resend-otp-btn" class="btn btn-secondary btn-sm tnum" type="button">Hantar Semula</button>
            </div>
          </div>

          <div id="otp-alert" class="alert" role="alert"></div>
        </div>

        <!-- Featured RM11.99 Pricing Card -->
        <div class="card card-featured" id="pricing-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div class="eyebrow" style="margin:0;">Langganan penuh</div>
            <span class="nav-pill" style="padding:4px 10px; font-size:11px;">CHIP In Asia</span>
          </div>
          <h2 style="margin-top:6px;">WhatsApp Status HD</h2>
          <div class="price-block">
            <span class="price-amount tnum">RM11.99</span>
            <span class="price-period">/ 30 hari</span>
          </div>
          <p class="muted">Unlimited video dan foto HD selama 30 hari dengan pengaktifan automatik serta-merta.</p>
          <ul class="feature-list">
            <li>
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Video HD lancar &amp; jelas tanpa pecah di WhatsApp Status</span>
            </li>
            <li>
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Foto kekal tajam berdefinisi tinggi (anti-mampatan)</span>
            </li>
            <li>
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Sokong semua format video &amp; foto iPhone serta Android (.mov, .mp4, .heic)</span>
            </li>
            <li>
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Auto-potong 60s HD (Part 1, 2, 3...) &amp; Zero-Retention</span>
            </li>
          </ul>
          <button id="logged-out-subscribe-btn" class="btn btn-primary btn-full" type="button">Langgan Sekarang — RM11.99</button>
          <p class="muted" style="font-size:12px; margin-top:10px; text-align:center;">Disarankan bayar melalui <strong>Touch &#39;n Go eWallet</strong> atau <strong>DuitNow QR</strong> untuk pengesahan pantas &bull; Percuma 1 video &amp; 1 foto setiap hari selepas log masuk</p>
        </div>
      </section>

      <!-- 3-Step Flow -->
      <section class="card" style="margin-top:20px;">
        <div class="eyebrow">Aliran kerja</div>
        <h2>3 langkah mudah</h2>
        <div class="grid-3" style="margin-top:16px;">
          <div class="step-item">
            <span class="step-num">01</span>
            <div class="step-title">Sahkan nombor WhatsApp</div>
            <div class="step-desc">Masukkan nombor telefon Malaysia dan sahkan kod 6-digit daripada bot.</div>
          </div>
          <div class="step-item">
            <span class="step-num">02</span>
            <div class="step-title">Muat naik fail asal</div>
            <div class="step-desc">Pilih video (.mp4/.mov) atau gambar (.jpg/.png/.heic) terus daripada peranti anda.</div>
          </div>
          <div class="step-item">
            <span class="step-num">03</span>
            <div class="step-title">Terima HD di WhatsApp</div>
            <div class="step-desc">Fail HD dihantar terus ke WhatsApp anda dan dipadam kekal daripada pelayan.</div>
          </div>
        </div>
      </section>
    </main>

    <!-- LOGGED-IN VIEW -->
    <main id="logged-in-view" class="hidden">
      <div class="status-bar">
        <div style="display:flex; flex-direction:column; gap:6px;">
          <div id="user-phone-display" class="mono" style="font-size:16px; font-weight:700;"></div>
          <div id="user-badge-wrap"></div>
        </div>
        <div style="display:flex; gap:8px;">
          <button id="topbar-upgrade-btn" class="hidden" type="button" aria-hidden="true"></button>
          <button id="logout-btn" class="btn btn-secondary btn-sm" style="flex:1;" type="button">Log Keluar</button>
        </div>
      </div>

      <!-- Direct Upload Box -->
      <section class="card">
        <div class="eyebrow">Portal muat naik terus</div>
        <h2>Muat naik video atau gambar asal</h2>
        <p class="muted" style="margin-top:4px;">Fail anda dimasukkan ke giliran beratur dan dihantar terus ke WhatsApp anda tanpa simpanan di pelayan.</p>

        <input id="media-file-input" type="file" accept="video/*,image/*,.mov,.mp4,.m4v,.mkv,.heic,.heif,.webp" class="hidden">
        <div id="dropzone" class="dropzone" style="margin-top:16px;" role="button" tabindex="0" aria-label="Pilih atau seret fail media">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#C4F82A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          <div style="font-weight:600; font-size:15px;">Klik atau seret fail video / gambar di sini</div>
          <div class="muted" style="font-size:12px;">MP4, MOV, MKV, JPG, PNG, WebP, HEIC &bull; Had 250MB</div>
        </div>

        <div id="selected-file-pill" class="file-pill hidden">
          <span id="selected-file-name" class="tnum" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
          <button id="clear-file-btn" class="btn btn-secondary btn-sm" type="button">Batal</button>
        </div>

        <div id="video-mode-section" class="hidden" style="margin-top:16px;">
          <div class="field-label">Mod pemprosesan video</div>
          <div class="mode-grid">
            <button type="button" class="mode-opt active" data-mode="WA">
              <strong>WA — Video Penuh HD</strong>
              <span>1 klip penuh berkualiti HD lancar untuk WhatsApp Status.</span>
            </button>
            <button type="button" class="mode-opt" data-mode="WASPLIT">
              <strong>WASPLIT — Auto-Potong 60s HD</strong>
              <span>Potong automatik Part 1, 2, 3... untuk video melebihi 60 saat.</span>
            </button>
          </div>
        </div>

        <div id="upload-progress-wrap" class="progress-track">
          <div id="upload-progress-bar" class="progress-fill"></div>
        </div>

        <button id="upload-submit-btn" class="btn btn-primary btn-full" style="margin-top:16px;" type="button" disabled>Proses &amp; Hantar ke WhatsApp Saya</button>
        <div id="upload-alert" class="alert" role="status"></div>
      </section>

      <!-- Logged-in Pricing Card -->
      <section class="card card-featured" id="logged-in-pricing-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div class="eyebrow" style="margin:0;">Langganan unlimited</div>
          <span class="nav-pill" style="padding:4px 10px; font-size:11px;">CHIP In Asia</span>
        </div>
        <h2 style="margin-top:6px;">WhatsApp Status HD — RM11.99 / 30 Hari</h2>
        <p class="muted" style="margin-top:6px;">Unlimited video &amp; foto HD tanpa pecah, auto-potong 60s, dan sokongan penuh semua format iPhone &amp; Android. Pengaktifan automatik selepas bayaran.</p>
        <div style="margin-top:16px;">
          <label class="field-label" for="checkout-name-input">Nama Penuh Anda <span style="color:#C4F82A;">*</span></label>
          <input id="checkout-name-input" class="input" type="text" maxlength="80" autocomplete="name" placeholder="Contoh: Ahmad Bin Ali" required>
          <p class="muted" style="font-size:11px; margin-top:6px;">Wajib diisi sebelum ke gerbang pembayaran CHIP In Asia untuk rekod langganan.</p>
        </div>
        <button id="logged-in-subscribe-btn" class="btn btn-primary btn-full" style="margin-top:14px;" type="button">Langgan Sekarang — RM11.99</button>
        <p class="muted" style="font-size:12px; margin-top:10px; text-align:center;">Disarankan bayar melalui <strong>Touch &#39;n Go eWallet</strong> atau <strong>DuitNow QR</strong> untuk pengaktifan pantas.</p>
        <div id="checkout-alert" class="alert" role="alert"></div>
      </section>
    </main>

    <!-- Luxury Legal Footer -->
    <footer class="footer">
      <div>&copy; <span id="footer-year"></span> <strong>Wasap Clear</strong>. Hak cipta terpelihara.</div>
      <div class="footer-links">
        <button type="button" class="footer-link" id="open-privacy-modal">Dasar Privasi &amp; PDPA 2010</button>
        <button type="button" class="footer-link" id="open-terms-modal">Terma &amp; Syarat</button>
      </div>
    </footer>
  </div>

  <!-- Legal Modal Drawer -->
  <div id="legal-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="legal-modal-title">
    <div class="modal-sheet">
      <div class="modal-head">
        <div>
          <div class="eyebrow" style="margin:0;">Pematuhan Undang-Undang Malaysia</div>
          <h2 id="legal-modal-title" style="margin-top:2px;">Dasar Privasi</h2>
        </div>
        <button id="close-legal-modal" class="btn btn-secondary btn-sm" type="button" aria-label="Tutup">Tutup</button>
      </div>
      <div id="legal-modal-body-privacy" class="hidden">${LEGAL_PRIVACY_HTML}</div>
      <div id="legal-modal-body-terms" class="hidden">${LEGAL_TERMS_HTML}</div>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    (function () {
      let currentUser = null;
      let pendingPhone = '';
      let pendingAutoCheckout = false;
      let selectedFile = null;
      let selectedMode = 'WA';
      let resendTimer = null;
      let resendRemaining = 0;

      const $ = (id) => document.getElementById(id);
      const otpCells = [0, 1, 2, 3, 4, 5].map((i) => $('otp-c' + i));
      $('footer-year').textContent = String(new Date().getFullYear());

      function showToast(msg) {
        const t = $('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove('show'), 3200);
      }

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

      /* Interactive Split-Screen HD Quality Comparison Canvas */
      function drawComparisonScene(canvas, isHd) {
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(320, Math.round(rect.width * dpr));
        const h = Math.max(220, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d');
        ctx.save();

        // Rich night architectural / editorial studio skyline scene
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        if (isHd) {
          sky.addColorStop(0, '#0B1210');
          sky.addColorStop(0.52, '#13221A');
          sky.addColorStop(1, '#090B09');
        } else {
          sky.addColorStop(0, '#141715');
          sky.addColorStop(0.55, '#1D231F');
          sky.addColorStop(1, '#121412');
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Horizon light
        const glow = ctx.createRadialGradient(w * 0.62, h * 0.42, 4, w * 0.62, h * 0.42, w * 0.48);
        glow.addColorStop(0, isHd ? 'rgba(196, 248, 42, 0.28)' : 'rgba(160, 180, 120, 0.14)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // Architectural towers & crisp window grid
        const towers = [
          { x: 0.08, w: 0.14, h: 0.56 },
          { x: 0.24, w: 0.17, h: 0.72 },
          { x: 0.44, w: 0.19, h: 0.82 },
          { x: 0.66, w: 0.15, h: 0.64 },
          { x: 0.83, w: 0.12, h: 0.48 }
        ];
        towers.forEach((t, ti) => {
          const tx = Math.round(w * t.x);
          const tw = Math.round(w * t.w);
          const th = Math.round(h * t.h);
          const ty = h - th;
          ctx.fillStyle = isHd ? (ti % 2 === 0 ? '#111613' : '#161C18') : '#1B1F1C';
          ctx.fillRect(tx, ty, tw, th);

          if (isHd) {
            ctx.strokeStyle = 'rgba(196, 248, 42, 0.24)';
            ctx.lineWidth = Math.max(1, dpr);
            ctx.strokeRect(tx + 0.5, ty + 0.5, tw - 1, th - 1);
          }

          // Micro window highlights
          const cols = 4;
          const rows = 9;
          const padX = tw * 0.14;
          const padY = th * 0.08;
          const cellW = (tw - padX * 2) / cols;
          const cellH = (th - padY * 2) / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const lit = ((r * 7 + c * 3 + ti * 5) % 5) === 0;
              if (!lit) continue;
              ctx.fillStyle = isHd
                ? ((r + c) % 3 === 0 ? 'rgba(196, 248, 42, 0.88)' : 'rgba(247, 249, 247, 0.75)')
                : 'rgba(185, 195, 175, 0.34)';
              ctx.fillRect(tx + padX + c * cellW + 2, ty + padY + r * cellH + 2, Math.max(2, cellW - 5), Math.max(2, cellH - 6));
            }
          }
        });

        // Foreground reflection line
        ctx.fillStyle = isHd ? 'rgba(196, 248, 42, 0.55)' : 'rgba(170, 180, 160, 0.22)';
        ctx.fillRect(0, Math.round(h * 0.86), w, Math.max(1, Math.round(1.5 * dpr)));

        // Simulate heavy WhatsApp compression macroblocking & softness on the "Before" side
        if (!isHd) {
          const block = Math.max(8, Math.round(10 * dpr));
          const off = document.createElement('canvas');
          off.width = Math.max(1, Math.floor(w / block));
          off.height = Math.max(1, Math.floor(h / block));
          const octx = off.getContext('2d');
          octx.drawImage(canvas, 0, 0, off.width, off.height);
          ctx.imageSmoothingEnabled = false;
          ctx.globalAlpha = 0.72;
          ctx.drawImage(off, 0, 0, w, h);
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(8, 10, 8, 0.22)';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }

      function initComparisonSlider() {
        const stage = $('compare-stage');
        const clip = $('compare-clip');
        const divider = $('compare-divider');
        const handle = $('compare-handle');
        const cBefore = $('canvas-before');
        const cAfter = $('canvas-after');
        if (!stage) return;

        let pct = 52;
        function applySplit(nextPct) {
          pct = Math.max(6, Math.min(94, nextPct));
          clip.style.clipPath = 'inset(0 0 0 ' + pct + '%)';
          divider.style.left = pct + '%';
          handle.style.left = pct + '%';
          stage.setAttribute('aria-valuenow', String(Math.round(pct)));
        }
        function renderBoth() {
          drawComparisonScene(cBefore, false);
          drawComparisonScene(cAfter, true);
        }
        function updateFromClientX(clientX) {
          const r = stage.getBoundingClientRect();
          if (r.width <= 0) return;
          applySplit(((clientX - r.left) / r.width) * 100);
        }

        let dragging = false;
        stage.addEventListener('pointerdown', (e) => {
          dragging = true;
          stage.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        });
        stage.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          updateFromClientX(e.clientX);
        });
        stage.addEventListener('pointerup', () => { dragging = false; });
        stage.addEventListener('pointercancel', () => { dragging = false; });
        stage.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowLeft') { e.preventDefault(); applySplit(pct - 5); }
          if (e.key === 'ArrowRight') { e.preventDefault(); applySplit(pct + 5); }
        });

        applySplit(52);
        renderBoth();
        window.addEventListener('resize', renderBoth);
      }

      /* 6-Box OTP Helpers */
      function getOtpValue() {
        return otpCells.map((c) => c.value.replace(/\D/g, '')).join('');
      }
      function clearOtpCells() {
        otpCells.forEach((c) => { c.value = ''; });
      }
      otpCells.forEach((cell, idx) => {
        cell.addEventListener('input', () => {
          const clean = cell.value.replace(/\D/g, '');
          cell.value = clean.slice(-1);
          if (cell.value && idx < otpCells.length - 1) {
            otpCells[idx + 1].focus();
          }
          if (getOtpValue().length === 6) {
            handleVerifyOtp();
          }
        });
        cell.addEventListener('keydown', (e) => {
          if (e.key === 'Backspace' && !cell.value && idx > 0) {
            otpCells[idx - 1].focus();
          } else if (e.key === 'Enter') {
            handleVerifyOtp();
          }
        });
        cell.addEventListener('paste', (e) => {
          e.preventDefault();
          const pasted = ((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\D/g, '').slice(0, 6);
          if (!pasted) return;
          pasted.split('').forEach((ch, i) => { if (otpCells[i]) otpCells[i].value = ch; });
          const nextIdx = Math.min(pasted.length, otpCells.length - 1);
          otpCells[nextIdx].focus();
          if (pasted.length === 6) handleVerifyOtp();
        });
      });

      function startResendCountdown() {
        clearInterval(resendTimer);
        resendRemaining = 60;
        const btn = $('resend-otp-btn');
        btn.disabled = true;
        btn.textContent = 'Hantar Semula (' + resendRemaining + 's)';
        resendTimer = setInterval(() => {
          resendRemaining -= 1;
          if (resendRemaining <= 0) {
            clearInterval(resendTimer);
            btn.disabled = false;
            btn.textContent = 'Hantar Semula';
          } else {
            btn.textContent = 'Hantar Semula (' + resendRemaining + 's)';
          }
        }, 1000);
      }

      function renderAuthState() {
        const loggedOutEl = $('logged-out-view');
        const loggedInEl = $('logged-in-view');
        const navPill = $('navbar-status-pill');
        if (!currentUser) {
          loggedOutEl.classList.remove('hidden');
          loggedInEl.classList.add('hidden');
          navPill.textContent = 'WhatsApp Status HD';
          navPill.className = 'nav-pill';
          if ($('checkout-name-input')) $('checkout-name-input').value = '';
          return;
        }
        loggedOutEl.classList.add('hidden');
        loggedInEl.classList.remove('hidden');
        navPill.textContent = '+' + currentUser.phone;
        navPill.className = currentUser.isSubscribed ? 'nav-pill mono' : 'nav-pill muted mono';

        const nameInput = $('checkout-name-input');
        if (nameInput && !nameInput.value.trim() && currentUser.hasRealName && currentUser.realName) {
          nameInput.value = currentUser.realName;
        }

        $('user-phone-display').textContent = '+' + currentUser.phone;
        const badgeWrap = $('user-badge-wrap');
        badgeWrap.textContent = '';
        const badge = document.createElement('span');
        if (currentUser.isSubscribed) {
          badge.className = 'nav-pill';
          const expText = currentUser.expiryDate ? ' • Tamat ' + currentUser.expiryDate : '';
          badge.textContent = 'AKTIF UNLIMITED' + expText;
          $('topbar-upgrade-btn').classList.add('hidden');
        } else {
          badge.className = 'nav-pill muted tnum';
          badge.textContent = 'PERCUMA • Baki hari ini: ' + currentUser.freeRemaining.videos + ' Video, ' + currentUser.freeRemaining.photos + ' Foto';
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
          clearOtpCells();
          otpCells[0].focus();
          startResendCountdown();
          showAlert($('otp-alert'), 'Kod 6-digit telah dihantar ke WhatsApp +' + res.phone + ' (sah 5 minit).', 'success');
        } catch (err) {
          showAlert($('otp-alert'), err.message, 'error');
        } finally {
          btn.disabled = false;
        }
      }

      async function handleVerifyOtp() {
        const otpVal = getOtpValue();
        if (otpVal.length !== 6) {
          showAlert($('otp-alert'), 'Sila masukkan kesemua 6 digit kod pengesahan.', 'error');
          return;
        }
        const btn = $('verify-otp-btn');
        hideAlert($('otp-alert'));
        btn.disabled = true;
        try {
          const res = await apiPost('/api/web/verify-otp', { phone: pendingPhone || $('phone-input').value.trim(), otp: otpVal });
          currentUser = res.user;
          clearInterval(resendTimer);
          renderAuthState();
          hideAlert($('otp-alert'));
          showToast('Log masuk disahkan');
          if (pendingAutoCheckout) {
            pendingAutoCheckout = false;
            const nameInput = $('checkout-name-input');
            const existingName = nameInput ? nameInput.value.trim() : '';
            if (isValidCheckoutName(existingName)) {
              await handleCheckout($('logged-in-subscribe-btn'), $('checkout-alert'));
            } else if ($('logged-in-pricing-card')) {
              $('logged-in-pricing-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
              setTimeout(() => { if (nameInput) nameInput.focus(); }, 250);
              showAlert($('checkout-alert'), 'Sila masukkan nama penuh anda sebelum teruskan ke CHIP In Asia.', 'info');
            }
          }
        } catch (err) {
          showAlert($('otp-alert'), err.message, 'error');
        } finally {
          btn.disabled = false;
        }
      }

      function isValidCheckoutName(raw) {
        const s = String(raw || '').replace(/\s+/g, ' ').trim();
        if (s.length < 2 || s.length > 80) return false;
        if (/^[\d\s+\-().]+$/.test(s)) return false;
        const letters = s.match(/[A-Za-z\u00C0-\u024F\u0600-\u06FF\u4E00-\u9FFF]/g) || [];
        if (letters.length < 2) return false;
        if (/^(ahli|pengguna|member|customer|pelanggan wasap clear|unknown|none|test|user\s*\d*)$/i.test(s)) return false;
        return true;
      }

      async function handleCheckout(btnEl, alertEl) {
        if (!currentUser) {
          pendingAutoCheckout = true;
          $('otp-login-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => $('phone-input').focus(), 250);
          showAlert($('otp-alert'), 'Sahkan nombor WhatsApp anda dahulu, kemudian masukkan nama penuh anda untuk ke pautan bayaran RM11.99.', 'info');
          return;
        }
        const nameInput = $('checkout-name-input');
        const fullName = nameInput ? nameInput.value.replace(/\s+/g, ' ').trim() : '';
        if (!isValidCheckoutName(fullName)) {
          if ($('logged-in-pricing-card')) $('logged-in-pricing-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => { if (nameInput) nameInput.focus(); }, 200);
          showAlert($('checkout-alert'), 'Sila masukkan nama penuh anda (sekurang-kurangnya 2 huruf) sebelum masuk ke gerbang pembayaran.', 'error');
          return;
        }
        hideAlert(alertEl);
        hideAlert($('checkout-alert'));
        if (btnEl) btnEl.disabled = true;
        try {
          const res = await apiPost('/api/web/checkout', { fullName });
          if (res.checkoutUrl) {
            window.location.href = res.checkoutUrl;
          } else {
            throw new Error('Pautan bayaran tidak ditemui.');
          }
        } catch (err) {
          showAlert(alertEl || $('checkout-alert') || $('upload-alert'), err.message, 'error');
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
        const isVideo = (selectedFile.type && selectedFile.type.startsWith('video/')) || /\.(mp4|mov|m4v|mkv|avi|webm|3gp)$/i.test(selectedFile.name);
        $('video-mode-section').classList.toggle('hidden', !isVideo);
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
                progBar.style.width = Math.min(99, Math.round((ev.loaded / ev.total) * 100)) + '%';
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

          showAlert($('upload-alert'), result.message || 'Fail diterima. Video/gambar HD sedang diproses dan akan terus dihantar ke WhatsApp anda.', 'success');
          showToast('Fail dimasukkan ke giliran pemprosesan');
          setSelectedFile(null);
          setTimeout(loadSession, 1800);
        } catch (err) {
          showAlert($('upload-alert'), err.message, 'error');
          btn.disabled = false;
        } finally {
          setTimeout(() => { progWrap.classList.remove('show'); progBar.style.width = '0%'; }, 1200);
        }
      }

      /* Legal Modal Controls */
      function openLegalModal(kind) {
        const isPrivacy = kind === 'privacy';
        $('legal-modal-title').textContent = isPrivacy ? 'Dasar Privasi & Notis PDPA 2010' : 'Terma & Syarat Perkhidmatan';
        $('legal-modal-body-privacy').classList.toggle('hidden', !isPrivacy);
        $('legal-modal-body-terms').classList.toggle('hidden', isPrivacy);
        $('legal-modal').classList.remove('hidden');
      }
      function closeLegalModal() {
        $('legal-modal').classList.add('hidden');
      }
      $('open-privacy-modal').addEventListener('click', () => openLegalModal('privacy'));
      $('open-terms-modal').addEventListener('click', () => openLegalModal('terms'));
      $('close-legal-modal').addEventListener('click', closeLegalModal);
      $('legal-modal').addEventListener('click', (e) => { if (e.target === $('legal-modal')) closeLegalModal(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLegalModal(); });

      /* Wire Auth, Checkout & Upload Events */
      $('request-otp-btn').addEventListener('click', handleRequestOtp);
      $('resend-otp-btn').addEventListener('click', handleRequestOtp);
      $('verify-otp-btn').addEventListener('click', handleVerifyOtp);
      $('change-phone-btn').addEventListener('click', () => {
        clearInterval(resendTimer);
        $('otp-step-2').classList.add('hidden');
        $('otp-step-1').classList.remove('hidden');
        hideAlert($('otp-alert'));
        $('phone-input').focus();
      });
      $('phone-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleRequestOtp(); });

      $('logged-out-subscribe-btn').addEventListener('click', () => handleCheckout($('logged-out-subscribe-btn'), $('otp-alert')));
      $('topbar-upgrade-btn').addEventListener('click', () => handleCheckout($('topbar-upgrade-btn'), $('checkout-alert')));
      $('logged-in-subscribe-btn').addEventListener('click', () => handleCheckout($('logged-in-subscribe-btn'), $('checkout-alert')));

      $('logout-btn').addEventListener('click', async () => {
        try { await apiPost('/api/web/logout', {}); } catch {}
        currentUser = null;
        pendingAutoCheckout = false;
        setSelectedFile(null);
        renderAuthState();
        showToast('Anda telah log keluar');
      });

      const dropzone = $('dropzone');
      const fileInput = $('media-file-input');
      dropzone.addEventListener('click', () => fileInput.click());
      dropzone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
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

      document.querySelectorAll('.mode-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedMode = btn.getAttribute('data-mode') || 'WA';
          document.querySelectorAll('.mode-opt').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });

      const params = new URLSearchParams(window.location.search);
      if (params.get('payment') === 'success') {
        showAlert($('payment-banner'), 'Bayaran berjaya diterima. Langganan WhatsApp Status HD (RM11.99 / 30 hari) anda sedang diaktifkan secara automatik.', 'success');
      } else if (params.get('payment') === 'cancel') {
        showAlert($('payment-banner'), 'Bayaran dibatalkan. Anda boleh mencuba semula bila-bila masa.', 'error');
      }

      initComparisonSlider();
      loadSession();
    })();
  </script>
</body>
</html>`;

function buildLegalPageHtml(title, subtitle, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${title} — Wasap Clear</title>
  <meta name="theme-color" content="#080908">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #080908;
      background-image: radial-gradient(ellipse 75% 40% at 50% -6%, rgba(196, 248, 42, 0.12), transparent 65%);
      color: #F7F9F7;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      line-height: 1.65;
      min-height: 100vh;
    }
    .wrap { max-width: 780px; margin: 0 auto; padding: 24px 16px 64px; }
    .topbar {
      display: flex; justify-content: space-between; align-items: center; gap: 12px;
      padding: 10px 16px; border-radius: 999px; background: rgba(18,21,18,0.88);
      border: 1px solid rgba(196,248,42,0.18); margin-bottom: 24px;
    }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; color: #F7F9F7; text-decoration: none; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: #C4F82A; }
    .back-link { font-size: 13px; font-weight: 600; color: #C4F82A; text-decoration: none; }
    .card { background: #121512; border: 1px solid rgba(255,255,255,0.08); border-radius: 22px; padding: 28px; }
    .eyebrow { font-size: 12px; font-weight: 600; color: #C4F82A; margin-bottom: 6px; }
    h1 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: clamp(24px, 4vw, 32px); font-weight: 800; letter-spacing: -0.02em; margin-bottom: 8px; }
    .sub { color: #9BA19B; font-size: 14px; margin-bottom: 24px; padding-bottom: 18px; border-bottom: 1px solid rgba(255,255,255,0.07); }
    .legal-section { margin-bottom: 20px; }
    .legal-section h3 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 16px; font-weight: 700; margin-bottom: 8px; color: #F7F9F7; }
    .legal-section p, .legal-section li { font-size: 14px; color: #9BA19B; }
    .legal-section ul { padding-left: 20px; margin-top: 8px; display: grid; gap: 6px; }
    .legal-section code { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #C4F82A; background: rgba(196,248,42,0.08); padding: 2px 5px; border-radius: 5px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a href="/" class="brand"><span class="dot"></span><span>Wasap Clear</span></a>
      <a href="/" class="back-link">&larr; Kembali ke Portal</a>
    </header>
    <main class="card">
      <div class="eyebrow">Wasap Clear</div>
      <h1>${title}</h1>
      <p class="sub">${subtitle}</p>
      ${bodyHtml}
    </main>
  </div>
</body>
</html>`;
}

const PRIVACY_HTML = buildLegalPageHtml(
  'Dasar Privasi & Notis PDPA 2010',
  'Pematuhan Akta Perlindungan Data Peribadi 2010 (Akta 709) & Jaminan Zero-Retention Media.',
  LEGAL_PRIVACY_HTML
);

const TERMS_HTML = buildLegalPageHtml(
  'Terma & Syarat Perkhidmatan',
  'Pematuhan Akta Perdagangan Elektronik 2006, Akta Perlindungan Pengguna 1999 & Undang-Undang Malaysia.',
  LEGAL_TERMS_HTML
);

const ADMIN_WEB_HTML = `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Wasap Clear Admin</title>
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
    .m-card .action-group { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .m-card .action-group .btn { width: 100%; padding: 8px 6px; font-size: 11.5px; }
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
        <span>Wasap Clear</span>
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
            <button id="btn-reconnect-wa" class="btn btn-secondary btn-sm" type="button">Sambung Semula Soket</button>
            <button id="btn-reset-wa" class="btn btn-danger btn-sm" type="button">Minta Kod Pairing Baru (Reset Auth)</button>
            <button id="btn-refresh-sys" class="btn btn-primary btn-sm" type="button">Segar Semula Status</button>
          </div>
          <div id="sys-alert" class="alert"></div>
        </div>
        <div class="card" style="margin-top:16px;">
          <div class="section-label">Diagnostik Baileys Masa Nyata</div>
          <h3>Log Aktiviti WhatsApp (Terkini)</h3>
          <div id="sys-wa-logs" class="kv-list" style="margin-top:10px; max-height:260px; overflow-y:auto; font-size:12px;"></div>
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
        (data.referralLogs || []).slice(0, 4).forEach((r) => {
          const isOk = r.status === 'success';
          feedItems.push({
            title: 'REF ' + (r.normalizedCode || r.rawInput || '-') + ' • ' + (r.resolvedPhone || '-'),
            sub: (r.reason || r.status || '-') + ' • ' + (r.timestamp ? new Date(r.timestamp).toLocaleString('ms-MY') : '-'),
            badge: isOk ? 'REF OK' : String(r.status || 'REF').toUpperCase(),
            cls: isOk ? '' : 'muted'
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
        $('sys-ram').textContent = (sys.rssMB || '0') + ' MB / 2048 MB (Heap ' + (sys.heapMB || '0') + ' MB)';
        $('sys-ram-fill').style.width = Math.min(100, Math.round(((parseFloat(sys.rssMB) || 0) / 2048) * 100)) + '%';
        $('sys-uptime').textContent = sys.uptimeText || '-';
        $('sys-chip').textContent = sys.chipConfigured ? 'Dikonfigurasi (Aktif)' : 'Belum Dikonfigurasi';
        $('sys-queue').textContent = (sys.ffmpegBusy ? 'Sedang Memproses' : 'Sedia') + ' (' + (sys.queuedJobs || 0) + ' dalam giliran)';

        const pairBox = $('sys-pairing-box');
        if (!sys.botConnected && (sys.pairingCode || sys.qr || sys.qrDataUrl)) {
          pairBox.classList.remove('hidden');
          pairBox.innerHTML = '';
          if (sys.pairingCode) {
            const codeLine = document.createElement('div');
            codeLine.style.fontWeight = '700';
            codeLine.style.marginBottom = sys.qrDataUrl ? '12px' : '0';
            codeLine.textContent = 'Kod Pautan WhatsApp (8-Digit): ' + sys.pairingCode;
            pairBox.appendChild(codeLine);
          }
          if (sys.qrDataUrl) {
            const qrHint = document.createElement('div');
            qrHint.style.fontSize = '12px';
            qrHint.style.opacity = '0.85';
            qrHint.style.marginBottom = '10px';
            qrHint.textContent = 'Atau imbas QR Code di bawah (WhatsApp -> Linked Devices -> Link a Device):';
            pairBox.appendChild(qrHint);
            const img = document.createElement('img');
            img.src = sys.qrDataUrl;
            img.alt = 'WhatsApp QR Code';
            img.style.width = '220px';
            img.style.height = '220px';
            img.style.borderRadius = '12px';
            img.style.background = '#ffffff';
            img.style.padding = '8px';
            img.style.display = 'block';
            pairBox.appendChild(img);
          }
        } else {
          pairBox.classList.add('hidden');
          pairBox.innerHTML = '';
        }

        const waLogsBox = $('sys-wa-logs');
        if (waLogsBox) {
          waLogsBox.innerHTML = '';
          const logs = Array.isArray(sys.waDebugLogs) ? sys.waDebugLogs : [];
          if (!logs.length) {
            const emptyEl = document.createElement('div');
            emptyEl.className = 'kv-row';
            emptyEl.textContent = 'Tiada log aktiviti direkodkan lagi.';
            waLogsBox.appendChild(emptyEl);
          } else {
            logs.forEach(item => {
              const row = document.createElement('div');
              row.className = 'kv-row';
              row.style.alignItems = 'flex-start';
              const left = document.createElement('span');
              left.style.opacity = '0.75';
              left.textContent = (item.ts ? item.ts.slice(11, 19) : '-') + ' [' + (item.event || '-') + ']';
              const right = document.createElement('strong');
              right.style.wordBreak = 'break-word';
              right.style.textAlign = 'right';
              right.textContent = item.detail || '-';
              row.appendChild(left);
              row.appendChild(right);
              waLogsBox.appendChild(row);
            });
          }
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

      $('btn-reconnect-wa').addEventListener('click', async () => {
        hideAlert($('sys-alert'));
        try {
          const res = await apiPost('/api/admin/system-action', { action: 'reconnectWa' });
          showAlert($('sys-alert'), res.message || 'Menyambung semula soket Baileys...', 'success');
          setTimeout(loadAdminDashboard, 2500);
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
  ADMIN_WEB_HTML,
  PRIVACY_HTML,
  TERMS_HTML
};
