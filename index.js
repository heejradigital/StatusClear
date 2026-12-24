/**
 * Wasap Clear - Lossless WhatsApp Status Optimization Bot & PWA Admin Monitor
 * Single-file, ultra-lightweight implementation (<384MB RAM)
 * 
 * Features:
 * - Installable PWA Admin Monitor Dashboard (Dark Obsidian + Electric Lime Sans-Serif)
 * - Telemetry Endpoints: GET / (PWA), GET /manifest.json, GET /sw.js, GET /api/stats, POST /api/action
 * - Direct Automated HitPay Payment Request API (FPX, DuitNow QR, eWallets, Cards)
 * - Triple-Layer Bulletproof HitPay Engine (Webhook, Direct API Fallback, 60s Auto-Sync Poller)
 * - Auto WhatsApp Welcome, Confirmation & Step-by-Step Tutorial Delivery
 * - Complete Sponsor Referral Notifications (Redemption, Progress 1-2/3 & Free Month Milestone 3/3)
 * - Railway Ready (process.env.PORT, persistent Volumes, native Linux FFmpeg)
 * - 60 FPS Native Video Encoding (15.2MB Bitrate Passthrough & CAS Sharpening)
 * - 2560px QHD+ Photo Enhancement (CAS Filter & Dynamic Anti-Compression Safe)
 * - Core/Middle Name + 3 Unique Digits Referral System
 */

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    downloadMediaMessage,
    Browsers,
    fetchLatestBaileysVersion,
    fetchLatestWaWebVersion,
    makeCacheableSignalKeyStore,
    proto
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const QRCode = require('qrcode');
const { spawn, execSync, execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const os = require('os');
const { pipeline } = require('stream/promises');
const heicConvert = require('heic-convert');
let sharpLib = null;
try { sharpLib = require('sharp'); } catch {}
const express = require('express');
const multer = require('multer');

const BOT_NAME = "Wasap Clear";
const MAX_QUEUE_SIZE = 25;
const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();

// Primary Super Admin ('60194066718') & Additional Admins
const PRIMARY_ADMIN = '60194066718';
const EXTRA_ADMINS = (process.env.ADMIN_NUMBER || '')
    .split(',')
    .map(s => s.trim().replace(/[^0-9]/g, '').replace(/^0/, '60'))
    .filter(Boolean);
const ADMIN_NUMBER = PRIMARY_ADMIN;
const ADMIN_PIN = (process.env.ADMIN_PIN || '406618').trim();
const ADMIN_IDENTIFIERS = Array.from(new Set([
    PRIMARY_ADMIN,
    '0194066718',
    '194066718',
    ...EXTRA_ADMINS,
    '601154474066',
    '01154474066',
    '1154474066',
    '68225740046362'
]));

const superAdminLids = new Set(['68225740046362']);

function isSuperAdminNumber(val) {
    const clean = String(val || '').split('@')[0].split(':')[0].replace(/\D/g, '');
    if (!clean) return false;
    return clean === '60194066718' || clean === '0194066718' || clean.endsWith('194066718') || superAdminLids.has(clean);
}

function isSuperAdminSender(msg, senderJid, userRecord = null) {
    const candidates = [
        senderJid,
        msg?.key?.remoteJid,
        msg?.key?.remoteJidAlt,
        msg?.key?.participant,
        msg?.key?.participantAlt,
        userRecord?.phone,
        userRecord?.lid,
        userRecord?.jid,
        userRecord?.altJid,
        userRecord?.linkedWaPhone
    ];
    return candidates.some(c => isSuperAdminNumber(c));
}

function isPrimaryAdmin(phone, remoteJid = '') {
    return isSuperAdminNumber(phone) || isSuperAdminNumber(remoteJid);
}

function isAnyAdmin(phone, remoteJid = '', fromMe = false) {
    if (fromMe || isPrimaryAdmin(phone, remoteJid)) return true;
    const cleanPhone = (phone || '').replace(/[^0-9]/g, '');
    return ADMIN_IDENTIFIERS.some(id => id && (String(remoteJid || '').includes(id) || cleanPhone === id));
}

function getPrimaryAdminJid() {
    return `${PRIMARY_ADMIN}@s.whatsapp.net`;
}

async function notifyAdmins(sock, text) {
    if (!sock || !text) return;
    const primaryJid = getPrimaryAdminJid();
    let deliveredPrimary = false;
    try {
        await sendCachedMessage(sock, primaryJid, { text });
        deliveredPrimary = true;
    } catch (err) {
        console.error(`[ADMIN -> PRIMARY ${PRIMARY_ADMIN}] Gagal hantar ke ${primaryJid}:`, err.message);
    }
    if (!deliveredPrimary) {
        try {
            const users = loadUsers();
            const adminRec = users[PRIMARY_ADMIN] || Object.values(users).find(u => u && u.phone === PRIMARY_ADMIN);
            const fallbackJids = Array.from(new Set([
                adminRec?.jid,
                adminRec?.altJid,
                adminRec?.lid ? `${adminRec.lid}@lid` : null,
                '68225740046362@lid'
            ].filter(j => j && j !== primaryJid)));
            for (const fJid of fallbackJids) {
                try {
                    await sendCachedMessage(sock, fJid, { text });
                    deliveredPrimary = true;
                    break;
                } catch {}
            }
        } catch {}
    }
    for (const extra of EXTRA_ADMINS) {
        if (extra && extra !== PRIMARY_ADMIN) {
            const extraJid = extra.includes('@') ? extra : `${extra}@s.whatsapp.net`;
            try {
                await sendCachedMessage(sock, extraJid, { text });
            } catch {}
        }
    }
}

// Konfigurasi Storan Kekal Railway (Volume Mounts)
const DATA_DIR = path.resolve(
    process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, 'data'))
);
const AUTH_DIR = path.resolve(process.env.AUTH_DIR || path.join(DATA_DIR, 'auth_info'));
const TEMP_DIR = path.join(__dirname, 'temp');

const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PERSISTENT_USERS_FILE = path.join(AUTH_DIR, 'users.json');
const PROCESSED_PAYMENTS_FILE = path.join(DATA_DIR, 'hitpay_processed.json');
const LEGACY_MEMBERS_FILE = path.join(AUTH_DIR, 'members.json');
const ROOT_MEMBERS_FILE = path.join(__dirname, 'members.json');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');
const PERSISTENT_STATS_FILE = path.join(AUTH_DIR, 'stats.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

// Pembersihan Direktori Sementara Semasa Pelancaran Bot
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(AUTH_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });

try {
    const leftoverFiles = fs.readdirSync(TEMP_DIR);
    let cleanedCount = 0;
    for (const file of leftoverFiles) {
        if (file === 'bot.lock') continue;
        try {
            const fullTmp = path.join(TEMP_DIR, file);
            if (fs.statSync(fullTmp).isFile()) {
                fs.unlinkSync(fullTmp);
                cleanedCount++;
            }
        } catch {}
    }
    if (cleanedCount > 0) {
        console.log(`[Pembersihan Mula] ${cleanedCount} fail sementara terbiar telah dipadamkan.`);
    }
} catch (e) {
    console.error('Ralat pembersihan direktori sementara:', e);
}

console.log(`[Startup Storage] DATA_DIR=${DATA_DIR} | AUTH_DIR=${AUTH_DIR} | TEMP_DIR=${TEMP_DIR}`);

// -------------------------------------------------------------
// PENORMALAN NAMA (TITLE CASE) & PENGIRAAN YURAN HITPAY
// -------------------------------------------------------------
function formatTitleCaseName(rawName, fallbackPhone = '') {
    const cleaned = String(rawName || '')
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
        .replace(/[^\p{L}\p{N}\s'.-]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!cleaned || /^(undefined|null|none|-)$/i.test(cleaned)) {
        const digits = String(fallbackPhone || '0000').replace(/\D/g, '');
        return 'User ' + (digits.slice(-4) || '0000');
    }
    return cleaned
        .split(' ')
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
}

function computeHitPayFeeAndNet(grossAmount, explicitFee = null) {
    const gross = Number((parseFloat(grossAmount) || 0).toFixed(2));
    const feePercent = parseFloat(process.env.HITPAY_FEE_PERCENT || '1.5');
    const fee = (explicitFee != null && explicitFee !== '' && !isNaN(parseFloat(explicitFee)))
        ? Number(parseFloat(explicitFee).toFixed(2))
        : Number(((gross * feePercent) / 100).toFixed(2));
    const net = Number(Math.max(0, gross - fee).toFixed(2));
    return {
        gross: gross.toFixed(2),
        fee: fee.toFixed(2),
        net: net.toFixed(2),
        grossNum: gross,
        feeNum: fee,
        netNum: net
    };
}

// -------------------------------------------------------------
// PENGURUSAN STATISTIK & KONFIGURASI TELEMETRI (PWA)
// -------------------------------------------------------------
function loadStats() {
    try {
        if (fs.existsSync(STATS_FILE)) {
            return JSON.parse(fs.readFileSync(STATS_FILE, 'utf8'));
        }
        if (AUTH_DIR && fs.existsSync(PERSISTENT_STATS_FILE)) {
            return JSON.parse(fs.readFileSync(PERSISTENT_STATS_FILE, 'utf8'));
        }
    } catch (e) {}
    return {
        videosProcessed: 0,
        imagesProcessed: 0,
        transactions: []
    };
}

function saveStats(stats) {
    try {
        fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2));
        if (AUTH_DIR && fs.existsSync(AUTH_DIR)) {
            try { fs.writeFileSync(PERSISTENT_STATS_FILE, JSON.stringify(stats, null, 2)); } catch {}
        }
        if (typeof notifyAdminStream === 'function') notifyAdminStream('stats');
    } catch (e) {}
}

function incrementStat(key) {
    try {
        const stats = loadStats();
        stats[key] = (stats[key] || 0) + 1;
        saveStats(stats);
    } catch (e) {}
}

function recordTransaction(tx) {
    try {
        const stats = loadStats();
        if (!stats.transactions) stats.transactions = [];
        if (tx.paymentId && stats.transactions.some(t => t.paymentId === tx.paymentId)) return;
        const fin = computeHitPayFeeAndNet(tx.amount, tx.feeAmount ?? tx.fees);
        const normalizedTx = {
            ...tx,
            buyerName: formatTitleCaseName(tx.buyerName, tx.buyerPhone),
            amount: fin.gross,
            feeAmount: fin.fee,
            netAmount: fin.net
        };
        stats.transactions.unshift(normalizedTx);
        if (stats.transactions.length > 100) stats.transactions = stats.transactions.slice(0, 100);
        saveStats(stats);
    } catch (e) {}
}

function loadConfig() {
    try {
        if (fs.existsSync(CONFIG_FILE)) {
            return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
        }
    } catch (e) {}
    return {
        railwayRenewDate: (process.env.RAILWAY_RENEW_DATE || '').trim()
    };
}

function saveConfig(cfg) {
    try {
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
    } catch (e) {}
}

// -------------------------------------------------------------
// KONFIGURASI CHIP ASIA & HITPAY PAYMENT GATEWAY
// -------------------------------------------------------------
const CHIP_BRAND_ID = (process.env.CHIP_BRAND_ID || '').trim();
const CHIP_API_KEY = (process.env.CHIP_API_KEY || '').trim();
const CHIP_API_URL = 'https://gate.chip-in.asia/api/v1/purchases/';

const HITPAY_API_KEY = (process.env.HITPAY_API_KEY || '').trim();
const HITPAY_SALT = (process.env.HITPAY_SALT || '').trim();
const HITPAY_ENV = (process.env.HITPAY_ENV || 'live').toLowerCase().trim();
const HITPAY_BASE_URL = HITPAY_ENV === 'sandbox'
    ? 'https://api.sandbox.hit-pay.com/v1'
    : 'https://api.hit-pay.com/v1';
const HITPAY_API_URL = `${HITPAY_BASE_URL}/payment-requests`;

// Pengecaman Automatik Domain Railway Public
const WEBHOOK_PUBLIC_URL = (
    process.env.WEBHOOK_PUBLIC_URL ||
    (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : '') ||
    (process.env.RAILWAY_STATIC_URL ? `https://${process.env.RAILWAY_STATIC_URL}` : '')
).trim();

const PUBLIC_BASE_URL = (
    process.env.PUBLIC_BASE_URL ||
    WEBHOOK_PUBLIC_URL ||
    'https://statusclear-production.up.railway.app'
).replace(/\/+$/, '').trim();

// -------------------------------------------------------------
// TEMPLAT PAKEJ LANGGANAN RASMI (WHATSAPP STATUS HD SAHAJA)
// -------------------------------------------------------------
const START_BANNER_PATH = path.join(__dirname, 'assets', 'start-banner.jpg');

const PACKAGES = {
    '1': { key: '1', planCode: 'WA', title: 'WhatsApp Status HD (30 Hari)', price: 'RM11.99', amount: '11.99', days: 30 }
};

function calculateProratedUpgrade(waExpiredAt) {
    const now = Date.now();
    const remainingDays = (waExpiredAt && waExpiredAt > now)
        ? Math.max(1, Math.ceil((waExpiredAt - now) / 86400000))
        : 30;
    const proratedNum = Math.max(3.00, Number(((remainingDays / 30) * 12.99).toFixed(2)));
    return {
        remainingDays,
        amount: proratedNum.toFixed(2),
        priceLabel: `RM${proratedNum.toFixed(2)}`,
        isShortRemaining: remainingDays < 5
    };
}

const PACKAGE_TEMPLATE =
`*PAKEJ WASAP CLEAR HD — RM11.99 / 30 Hari*
✅ Video HD 60fps lancar & gambar tajam anti-pecah
✅ Sokong format .mov, .heic & semua jenis fail
✅ Auto-potong video panjang ikut had Status
✅ Tanpa had penggunaan selama 30 hari
✅ Pengaktifan automatik 24/7 selepas bayar

💡 *Tip Bayaran Pantas:* Disarankan bayar menggunakan *Touch 'n Go eWallet* atau *DuitNow QR*.
Balas *subs* atau *1* untuk dapatkan pautan bayaran sekarang.`;

// -------------------------------------------------------------
// SISTEM PENJANAAN KOD REFERRAL PINTAR (CORE NAME + 3 DIGITS)
// -------------------------------------------------------------
const NAME_PREFIXES = new Set([
    'kak', 'abang', 'abg', 'adik', 'sis', 'bro',
    'encik', 'en', 'puan', 'pn', 'cik',
    'ustaz', 'ustazah', 'dato', 'datin',
    'dr', 'mr', 'mrs', 'ms', 'hj', 'hjh',
    'muhammad', 'mohd', 'mohamad', 'nur', 'siti'
]);

function extractCoreName(rawName) {
    if (!rawName || typeof rawName !== 'string') return 'AHLI';
    const words = rawName.trim().split(/[\s._\-–—,]+/);
    const filtered = words.filter(w => {
        const cleanW = w.toLowerCase().replace(/[^a-z]/g, '');
        return cleanW && !NAME_PREFIXES.has(cleanW);
    });

    let chosen = '';
    if (filtered.length > 0) {
        chosen = filtered[0].replace(/[^a-zA-Z]/g, '').toUpperCase();
    } else if (words.length > 0) {
        chosen = words[words.length - 1].replace(/[^a-zA-Z]/g, '').toUpperCase();
    }

    if (!chosen || chosen.length < 2) chosen = 'AHLI';
    return chosen.substring(0, 12);
}

function generateReferralCode(rawName, existingUsers = {}) {
    const coreName = extractCoreName(rawName);
    const existingCodes = new Set(
        Object.values(existingUsers)
            .map(u => (u.refCode || '').toUpperCase())
            .filter(Boolean)
    );

    let code = '';
    let attempts = 0;
    do {
        const digits = Math.floor(100 + Math.random() * 900);
        code = `${coreName}${digits}`;
        attempts++;
        if (attempts > 500) {
            code = `${coreName}${Math.floor(1000 + Math.random() * 9000)}`;
            break;
        }
    } while (existingCodes.has(code));

    return code;
}

function sanitizeIncomingText(rawText) {
    if (!rawText) return '';
    return String(rawText)
        .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
        .replace(/\u00A0/g, ' ')
        .trim();
}

function extractReferralCodeCandidate(rawText) {
    const clean = sanitizeIncomingText(rawText);
    if (!clean) return '';
    const explicitMatch = clean.match(/^\/?(?:ref|referral|referal|kod(?:\s*(?:ref|referral|referal))?|code(?:\s*(?:ref|referral|referal))?)\s*[:=\-]?\s*([A-Za-z0-9][A-Za-z0-9_\-\s]{1,24})/i);
    if (explicitMatch && explicitMatch[1]) {
        return explicitMatch[1].trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
    }
    const standalone = clean.toUpperCase().replace(/[^A-Z0-9\-]/g, '');
    return standalone;
}

function findReferrerByMessage(users, rawText) {
    if (!users || !rawText) return null;
    const text = sanitizeIncomingText(rawText);
    if (!text) return null;

    const refMap = new Map();
    const uniqueUsers = [];
    const seenPhones = new Set();
    for (const u of Object.values(users)) {
        if (!u) continue;
        if (u.phone && !seenPhones.has(u.phone)) {
            seenPhones.add(u.phone);
            uniqueUsers.push(u);
        }
        const codes = [u.refCode, ...(Array.isArray(u.altRefCodes) ? u.altRefCodes : [])].filter(Boolean);
        for (const c of codes) {
            const cleanRef = String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (cleanRef.length >= 3 && !refMap.has(cleanRef)) {
                refMap.set(cleanRef, u);
            }
        }
    }

    const candidates = [];
    // 0. Kod eksplisit daripada format REF/REFERRAL/KOD/CODE dengan pemisah ruang, ':', atau '='
    const explicitCand = extractReferralCodeCandidate(text).replace(/[^A-Z0-9]/g, '');
    if (explicitCand && explicitCand.length >= 3) {
        if (refMap.has(explicitCand)) return refMap.get(explicitCand);
        candidates.push(explicitCand);
    }

    // 1. Keseluruhan mesej dibersihkan daripada simbol/jarak (cth: "*FARIS166*", "FARIS 166", "CS-1234")
    const fullClean = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (fullClean) {
        if (refMap.has(fullClean)) return refMap.get(fullClean);
        candidates.push(fullClean);
    }

    // 2. Setiap token perkataan dibersihkan (cth: "kod referal: FARIS166", "ref=ALIF123")
    const rawTokens = text.split(/[\s,;|/\\()\[\]{}"'`:=]+/).filter(Boolean);
    const cleanTokens = rawTokens.map(t => t.toUpperCase().replace(/[^A-Z0-9]/g, '')).filter(Boolean);
    for (const tok of cleanTokens) {
        if (tok.length >= 3) {
            if (refMap.has(tok)) return refMap.get(tok);
            candidates.push(tok);
        }
    }

    // 3. Gabungan 2 token bersebelahan (cth: "kod saya FARIS 166" -> "FARIS166")
    for (let i = 0; i < cleanTokens.length - 1; i++) {
        const pair = cleanTokens[i] + cleanTokens[i + 1];
        if (pair.length >= 4) {
            if (refMap.has(pair)) return refMap.get(pair);
            candidates.push(pair);
        }
    }

    // 4. Fallback kod lama (<NAMA><3-4 DIGIT>) bagi ahli aktif yang kodnya terjana semula semasa pemulihan data
    const activeUsers = uniqueUsers.filter(u => hasAnyAccess(u, false));
    for (const cand of candidates) {
        const match = cand.match(/^([A-Z]{3,16})(\d{3,4})$/);
        if (!match) continue;
        const prefix = match[1];
        const matchingActive = activeUsers.filter(u => {
            const core = extractCoreName(u.name || '').toUpperCase().replace(/[^A-Z]/g, '');
            const words = String(u.name || '').toUpperCase().split(/[^A-Z]+/).filter(Boolean);
            return core === prefix || words.includes(prefix);
        });
        if (matchingActive.length === 1) {
            return matchingActive[0];
        }
    }

    return null;
}

const REFERRAL_LOGS_FILE = path.join(DATA_DIR, 'referral_logs.json');
function loadReferralLogs() {
    try {
        if (!fs.existsSync(REFERRAL_LOGS_FILE)) return [];
        const raw = fs.readFileSync(REFERRAL_LOGS_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function recordReferralAttempt({ rawJid = '', resolvedPhone = '', rawInput = '', normalizedCode = '', status = 'invalid_code', reason = '' }) {
    const entry = {
        timestamp: new Date().toISOString(),
        rawJid: String(rawJid || ''),
        resolvedPhone: String(resolvedPhone || ''),
        rawInput: String(rawInput || '').slice(0, 120),
        normalizedCode: String(normalizedCode || '').slice(0, 32),
        status: String(status || 'invalid_code'),
        reason: String(reason || '').slice(0, 180)
    };
    console.log(
        `[REFERRAL] status=${entry.status} | phone=${entry.resolvedPhone || '-'} | jid=${entry.rawJid || '-'} | code=${entry.normalizedCode || '-'} | input="${entry.rawInput}" | reason=${entry.reason}`
    );
    try {
        const logs = loadReferralLogs();
        logs.unshift(entry);
        if (logs.length > 200) logs.length = 200;
        const tmpFile = `${REFERRAL_LOGS_FILE}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify(logs, null, 2));
        fs.renameSync(tmpFile, REFERRAL_LOGS_FILE);
    } catch (err) {
        console.error('[REFERRAL LOG ERROR]:', err.message);
    }
    try { notifyAdminStream('referral'); } catch {}
    return entry;
}

function normalizeIdentifier(input) {
    if (!input) return '';
    let clean = input.trim().replace(/[^0-9]/g, '');
    if (clean.startsWith('0')) {
        clean = '60' + clean.substring(1);
    }
    return clean;
}

// -------------------------------------------------------------
// PENGURUSAN DATA PENGGUNA & IDEMPOTENSI PEMBAYARAN
// -------------------------------------------------------------
function loadProcessedPayments() {
    try {
        if (fs.existsSync(PROCESSED_PAYMENTS_FILE)) {
            const data = JSON.parse(fs.readFileSync(PROCESSED_PAYMENTS_FILE, 'utf8'));
            if (Array.isArray(data)) return new Set(data);
            if (typeof data === 'object') return new Set(Object.keys(data));
        }
    } catch (e) {
        console.error('Ralat membaca hitpay_processed.json:', e);
    }
    return new Set();
}

function recordProcessedPayment(paymentId) {
    try {
        const set = loadProcessedPayments();
        set.add(paymentId);
        fs.writeFileSync(PROCESSED_PAYMENTS_FILE, JSON.stringify(Array.from(set), null, 2));
    } catch (e) {
        console.error('Ralat simpan hitpay_processed.json:', e);
    }
}

function isGenericDisplayName(rawName) {
    const cleaned = String(rawName || '').trim();
    if (!cleaned) return true;
    return /^(ahli|pengguna|member|customer|hitpay payment|pelanggan wasap clear|user\s*\d*)$/i.test(cleaned);
}

const RESERVED_NAME_WORDS = new Set([
    'ahli', 'pengguna', 'member', 'customer', 'hitpay payment', 'pelanggan wasap clear',
    'unknown', 'none', 'nil', 'na', 'n/a', 'test', 'admin', 'subs', 'subscribe',
    'bayar', 'pakej', 'beli', 'qr', 'renew', 'sambung', 'upgrade', 'start', 'mula',
    'menu', 'help', 'bantuan', 'status', 'baki', 'langganan', 'akaun', 'mode',
    'wa', 'wasplit', 'split', 'tt', 'tthdr', 'igh', 'ok', 'oke', 'okay', 'ya',
    'yes', 'no', 'tidak', 'tak', 'batal', 'cancel', 'exit', 'done', 'siap'
]);

function validateCustomerFullName(rawName) {
    const stripped = String(rawName || '')
        .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!stripped || stripped.length < 2 || stripped.length > 80) {
        return { valid: false, reason: 'Nama mesti sekurang-kurangnya 2 huruf dan maksimum 80 aksara.' };
    }
    if (/^[\d\s+\-().]+$/.test(stripped) || /^[.,\-_!@#$%^&*+=?/\\|<>~`]+$/.test(stripped)) {
        return { valid: false, reason: 'Sila masukkan nama penuh sebenar anda (bukan nombor atau simbol sahaja).' };
    }
    const lettersOnly = stripped.match(/[A-Za-z\u00C0-\u024F\u0600-\u06FF\u4E00-\u9FFF]/g) || [];
    if (lettersOnly.length < 2) {
        return { valid: false, reason: 'Sila masukkan nama penuh sebenar anda (sekurang-kurangnya 2 huruf).' };
    }
    const normalizedLower = stripped.toLowerCase();
    if (RESERVED_NAME_WORDS.has(normalizedLower) || isGenericDisplayName(stripped)) {
        return { valid: false, reason: 'Sila masukkan nama penuh sebenar anda.' };
    }
    const formatted = stripped
        .split(' ')
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    return { valid: true, formatted };
}

function hasConfirmedCustomerName(user) {
    return !!(user && user.realName && validateCustomerFullName(user.realName).valid);
}

function getTodayMalaysiaDate() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
}

function ensureDailyFreeUsage(u) {
    if (!u || typeof u !== 'object') return { date: getTodayMalaysiaDate(), videos: 0, photos: 0 };
    const todayMYT = getTodayMalaysiaDate();
    if (!u.dailyFreeUsage || typeof u.dailyFreeUsage !== 'object' || u.dailyFreeUsage.date !== todayMYT) {
        u.dailyFreeUsage = { date: todayMYT, videos: 0, photos: 0 };
    } else {
        u.dailyFreeUsage.videos = Number(u.dailyFreeUsage.videos || 0);
        u.dailyFreeUsage.photos = Number(u.dailyFreeUsage.photos || 0);
    }
    return u.dailyFreeUsage;
}

function incrementDailyFreeUsage(userKey, mediaKind) {
    try {
        const latestUsers = loadUsers();
        const u = latestUsers[userKey] || Object.values(latestUsers).find(x => x.phone === userKey || x.lid === userKey);
        if (!u) return;
        const usage = ensureDailyFreeUsage(u);
        if (mediaKind === 'photo') usage.photos += 1;
        else if (mediaKind === 'video') usage.videos += 1;
        saveUsers(latestUsers);
    } catch (err) {
        console.error('[DailyFreeUsage Increment Error]:', err.message);
    }
}

const WELCOME_FREE_MESSAGE =
`Selamat datang ke *Wasap Clear*.

Anda mendapat akses percuma harian: *1 video & 1 photo* setiap hari untuk mencuba kualiti HD sebenar di WhatsApp Status.

*Cara Guna:*
1. Hantar video atau gambar menggunakan *Document* (elakkan hantar melalui Camera atau Gallery supaya kualiti tidak pecah).
2. Jika ingin edit, letak lagu, atau tambah teks, siapkan terlebih dahulu sebelum send ke bot.
3. Tunggu bot selesai memproses fail, kemudian terus *Forward* ke *Status* anda.

Ingin akses *unlimited usage* (video & photo tanpa had)? Langgan pakej penuh hanya *RM11.99 / 30 hari* (disarankan bayar pakai *Touch 'n Go eWallet* atau *DuitNow QR* untuk pengaktifan pantas).

Ada *referral code* kawan? Hantar sahaja kod tersebut di sini untuk pengesahan & terus dapatkan pautan bayaran.

Atau reply *subs* untuk melanggan sekarang.`;

const QUOTA_LIMIT_MESSAGE =
`Quota percuma anda untuk hari ini telah mencapai had (*1 video & 1 photo*). Anda tidak dapat memproses fail ini buat sementara waktu.

Untuk terus menggunakan bot tanpa had (*unlimited usage* video & photo selama 30 hari — *RM11.99* sahaja), sila reply *subs*.

Atau anda boleh tunggu esok untuk menggunakan quota percuma seterusnya (*1 video & 1 photo*).`;

function normalizeUserTiers(u) {
    if (!u || typeof u !== 'object') return u;
    if (!u.waExpiredAt && (u.expiredAt || u.subscriptionExpiry)) {
        u.waExpiredAt = u.expiredAt || u.subscriptionExpiry;
    }
    u.waExpiredAt = u.waExpiredAt || null;
    u.ttExpiredAt = u.ttExpiredAt || null;
    const maxExp = Math.max(u.waExpiredAt || 0, u.ttExpiredAt || 0);
    u.expiredAt = maxExp > 0 ? maxExp : (u.expiredAt || null);
    u.preferredMode = (u.preferredMode === 'WASPLIT' || u.preferredMode === 'TTHDR' || u.preferredMode === 'TT') ? u.preferredMode : 'WA';
    u.telegramChatId = u.telegramChatId || null;
    ensureDailyFreeUsage(u);
    if (u.realName) u.realName = formatTitleCaseName(u.realName, u.phone);
    if (u.waName) u.waName = formatTitleCaseName(u.waName, u.phone);
    u.name = formatTitleCaseName(u.realName || u.name, u.phone);
    if (!u.createdAt || typeof u.createdAt !== 'number' || isNaN(u.createdAt)) {
        const regParsed = u.registeredAt ? new Date(u.registeredAt).getTime() : NaN;
        u.createdAt = !isNaN(regParsed) ? regParsed : Date.now();
    }
    return u;
}

function parseFlexibleExpiryMs(rawVal) {
    if (rawVal === null || rawVal === undefined || rawVal === '') return 0;
    if (typeof rawVal === 'number' && !isNaN(rawVal) && rawVal > 0) {
        return rawVal < 1e12 ? rawVal * 1000 : rawVal;
    }
    const num = Number(rawVal);
    if (!isNaN(num) && num > 0) {
        return num < 1e12 ? num * 1000 : num;
    }
    const parsed = new Date(String(rawVal)).getTime();
    return (!isNaN(parsed) && parsed > 0) ? parsed : 0;
}

function backupAndMigrateLegacyDataOnStartup() {
    try {
        const backupDir = path.join(DATA_DIR, 'backups');
        if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

        const scanDirs = Array.from(new Set([
            DATA_DIR,
            fs.existsSync('/data') ? path.resolve('/data') : null,
            path.join(__dirname, 'data')
        ].filter(Boolean)));

        const stamp = Date.now();
        const jsonFiles = [];
        for (const dir of scanDirs) {
            if (!fs.existsSync(dir)) continue;
            let entries = [];
            try { entries = fs.readdirSync(dir); } catch { continue; }
            for (const name of entries) {
                if (!name.toLowerCase().endsWith('.json')) continue;
                if (name.startsWith('backup_') || name === 'backups' || name === 'auth_info') continue;
                const fullPath = path.join(dir, name);
                try {
                    if (!fs.statSync(fullPath).isFile()) continue;
                    jsonFiles.push({ dir, name, fullPath });
                    const destBackup = path.join(backupDir, `backup_${stamp}_${name}`);
                    if (!fs.existsSync(destBackup)) {
                        fs.copyFileSync(fullPath, destBackup);
                    }
                } catch {}
            }
        }

        const users = loadUsers();
        const stats = loadStats();
        if (!Array.isArray(stats.transactions)) stats.transactions = [];
        if (!Array.isArray(stats.recentUploads)) stats.recentUploads = [];
        const txSeen = new Set(stats.transactions.map(t => t.paymentId || t.invoiceRef || `${t.buyerPhone}_${t.timestamp}_${t.amount}`));
        const upSeen = new Set(stats.recentUploads.map(u => u.id || `${u.phone}_${u.timestamp}`));

        let usersMigrated = 0;
        let statsMigrated = 0;
        const expiryKeys = ['waExpiredAt', 'ttExpiredAt', 'expiredAt', 'expiresTimestamp', 'subscriptionExpiry', 'expiry', 'expiresAt', 'validUntil', 'endDate', 'subUntil', 'activeUntil', 'until'];

        const mergeUserCandidate = (rawKey, rec) => {
            if (!rec || typeof rec !== 'object') return;
            const rawPhone = rec.phone || rec.target || rec.whatsapp || rec.msisdn || rec.jid || rawKey || '';
            const normPhone = String(rawPhone).startsWith('tg_') ? String(rawPhone) : normalizeIdentifier(rawPhone);
            if (!normPhone || normPhone.length < 6) return;

            let maxExp = 0;
            for (const k of expiryKeys) {
                const ms = parseFlexibleExpiryMs(rec[k]);
                if (ms > maxExp) maxExp = ms;
            }
            const hasSubField = maxExp > 0 || rec.status === 'ACTIVE' || rec.waExpiredAt || rec.subscriptionExpiry;
            if (!hasSubField && !rec.phone && !rec.target) return;

            const existing = users[normPhone] || Object.values(users).find(u => u && u.phone === normPhone);
            if (!existing) {
                const name = formatTitleCaseName(rec.realName || rec.name, normPhone);
                const newRec = normalizeUserTiers({
                    ...rec,
                    phone: normPhone,
                    name,
                    status: (maxExp > Date.now() || rec.status === 'ACTIVE') ? 'ACTIVE' : (rec.status || 'NEW'),
                    waExpiredAt: maxExp > 0 ? maxExp : null,
                    expiredAt: maxExp > 0 ? maxExp : null,
                    subscriptionExpiry: maxExp > 0 ? maxExp : null,
                    refCode: rec.refCode || generateReferralCode(name, users)
                });
                users[normPhone] = newRec;
                usersMigrated += 1;
            } else {
                normalizeUserTiers(existing);
                const prevExp = Math.max(existing.waExpiredAt || 0, existing.expiredAt || 0, existing.subscriptionExpiry || 0);
                if (maxExp > prevExp) {
                    existing.waExpiredAt = maxExp;
                    existing.expiredAt = Math.max(maxExp, existing.ttExpiredAt || 0);
                    existing.subscriptionExpiry = maxExp;
                    if (maxExp > Date.now()) existing.status = 'ACTIVE';
                    usersMigrated += 1;
                }
            }
        };

        for (const { fullPath } of jsonFiles) {
            try {
                const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
                if (Array.isArray(parsed)) {
                    for (const item of parsed) {
                        if (!item || typeof item !== 'object') continue;
                        if (item.amount && (item.buyerPhone || item.paymentId || item.invoiceRef)) {
                            const k = item.paymentId || item.invoiceRef || `${item.buyerPhone}_${item.timestamp}_${item.amount}`;
                            if (!txSeen.has(k)) { txSeen.add(k); stats.transactions.push(item); statsMigrated += 1; }
                        } else {
                            mergeUserCandidate('', item);
                        }
                    }
                } else if (parsed && typeof parsed === 'object') {
                    if (Array.isArray(parsed.transactions)) {
                        for (const tx of parsed.transactions) {
                            const k = tx.paymentId || tx.invoiceRef || `${tx.buyerPhone}_${tx.timestamp}_${tx.amount}`;
                            if (!txSeen.has(k)) { txSeen.add(k); stats.transactions.push(tx); statsMigrated += 1; }
                        }
                    }
                    if (Array.isArray(parsed.recentUploads)) {
                        for (const up of parsed.recentUploads) {
                            const k = up.id || `${up.phone}_${up.timestamp}`;
                            if (!upSeen.has(k)) { upSeen.add(k); stats.recentUploads.push(up); statsMigrated += 1; }
                        }
                    }
                    if (!Array.isArray(parsed.transactions) && !parsed.videosProcessed) {
                        for (const [k, v] of Object.entries(parsed)) {
                            mergeUserCandidate(k, v);
                        }
                    }
                }
            } catch {}
        }

        if (usersMigrated > 0) saveUsers(users);
        if (statsMigrated > 0) saveStats(stats);
        console.log(`[Migrasi Startup] Backup ${jsonFiles.length} fail JSON ke ${backupDir}. Migrasi: ${usersMigrated} ahli, ${statsMigrated} log.`);
    } catch (err) {
        console.error('[Migrasi Startup Error]:', err.message);
    }
}

function migrateNamesAndFinancialsOnStartup() {
    try {
        const users = loadUsers();
        let usersChanged = false;
        for (const u of Object.values(users)) {
            if (!u || typeof u !== 'object') continue;
            const prevName = u.name;
            const prevCreatedAt = u.createdAt;
            normalizeUserTiers(u);
            if (u.name !== prevName || u.createdAt !== prevCreatedAt) {
                usersChanged = true;
            }
        }
        if (usersChanged) {
            saveUsers(users);
            console.log('[Startup Migration] Nama pengguna (Title Case) & createdAt dikemaskini dalam users.json.');
        }

        const stats = loadStats();
        let statsChanged = false;
        if (Array.isArray(stats.transactions)) {
            stats.transactions = stats.transactions.map(tx => {
                const fin = computeHitPayFeeAndNet(tx.amount, tx.feeAmount ?? tx.fees);
                const formattedBuyer = formatTitleCaseName(tx.buyerName, tx.buyerPhone);
                if (tx.buyerName !== formattedBuyer || tx.feeAmount == null || tx.netAmount == null || String(tx.amount) !== fin.gross) {
                    statsChanged = true;
                }
                return {
                    ...tx,
                    buyerName: formattedBuyer,
                    amount: fin.gross,
                    feeAmount: fin.fee,
                    netAmount: fin.net
                };
            });
            if (statsChanged) {
                saveStats(stats);
                console.log('[Startup Migration] Rekod transaksi HitPay (Title Case & Net/Fee) dikemaskini dalam stats.json.');
            }
        }
    } catch (err) {
        console.error('[Startup Migration Error]:', err.message);
    }
}

function hasWaAccess(user, isSuperAdmin = false) {
    if (isSuperAdmin) return true;
    const exp = user ? (user.waExpiredAt || user.expiredAt || user.subscriptionExpiry || 0) : 0;
    return !!(exp && exp > Date.now());
}

function isUserApproved(user, isSuperAdmin = false) {
    if (isSuperAdmin) return true;
    if (user && user.status === 'REJECTED') return false;
    return hasWaAccess(user, false) || hasTtAccess(user, false);
}

const PENDING_APPROVAL_MESSAGE =
    `⏳ *MENUNGGU PENGESAHAN ADMIN*\n\n` +
    `Maaf, akaun anda belum disahkan. Sistem kini memerlukan pengesahan admin terlebih dahulu sebelum anda boleh memproses gambar atau video.\n\n` +
    `Sila tunggu admin menghantar kelulusan (*/approve*) di chat ini — selepas diluluskan, anda boleh terus hantar semula gambar atau video anda.`;

function hasTtAccess(user, isSuperAdmin = false) {
    return !!isSuperAdmin;
}

function hasAnyAccess(user, isSuperAdmin = false) {
    return hasWaAccess(user, isSuperAdmin) || hasTtAccess(user, isSuperAdmin);
}

function mergeLoadedUserEntry(existing, incoming, p) {
    if (!existing) return { ...incoming, phone: p };
    const existingWaExp = Number(existing.waExpiredAt || existing.expiredAt || existing.subscriptionExpiry || 0) || 0;
    const incomingWaExp = Number(incoming.waExpiredAt || incoming.expiredAt || incoming.subscriptionExpiry || 0) || 0;
    const existingTtExp = Number(existing.ttExpiredAt || 0) || 0;
    const incomingTtExp = Number(incoming.ttExpiredAt || 0) || 0;
    const bestWaExp = Math.max(existingWaExp, incomingWaExp);
    const bestTtExp = Math.max(existingTtExp, incomingTtExp);
    const bestExp = Math.max(bestWaExp, bestTtExp);

    const newerIsIncoming = incomingWaExp > existingWaExp;
    const base = newerIsIncoming ? { ...existing, ...incoming } : { ...incoming, ...existing };
    base.phone = p;
    base.waExpiredAt = bestWaExp > 0 ? bestWaExp : (base.waExpiredAt || null);
    base.ttExpiredAt = bestTtExp > 0 ? bestTtExp : (base.ttExpiredAt || null);
    base.expiredAt = bestExp > 0 ? bestExp : (base.expiredAt || null);
    base.subscriptionExpiry = base.waExpiredAt || base.expiredAt || null;
    if (bestExp > Date.now()) base.status = 'ACTIVE';
    base.lid = existing.lid || incoming.lid || null;
    base.jid = incoming.jid || existing.jid || null;
    base.altJid = incoming.altJid || existing.altJid || null;
    base.realName = (incoming.realName && validateCustomerFullName(incoming.realName).valid)
        ? incoming.realName
        : ((existing.realName && validateCustomerFullName(existing.realName).valid) ? existing.realName : (base.realName || null));
    if (base.realName) base.name = base.realName;
    if (incoming.awaitingCheckoutName !== undefined) {
        base.awaitingCheckoutName = incoming.awaitingCheckoutName;
    } else if (existing.awaitingCheckoutName !== undefined) {
        base.awaitingCheckoutName = existing.awaitingCheckoutName;
    }
    return base;
}

function loadUsers() {
    try {
        let merged = {};

        // 1. Muat dari members.json punca projek jika ada
        if (fs.existsSync(ROOT_MEMBERS_FILE)) {
            try {
                const rootLegacy = JSON.parse(fs.readFileSync(ROOT_MEMBERS_FILE, 'utf8'));
                for (const [k, v] of Object.entries(rootLegacy)) {
                    const p = normalizeIdentifier(v.target || v.phone || k);
                    if (p) {
                        const isAct = v.expiresTimestamp ? v.expiresTimestamp > Date.now() : (v.status === 'ACTIVE');
                        merged[p] = {
                            phone: p,
                            name: v.name || 'Ahli',
                            status: isAct ? 'ACTIVE' : (v.status || 'NEW'),
                            expiredAt: v.expiresTimestamp || v.expiredAt || null,
                            refCode: v.refCode || generateReferralCode(v.name || 'Ahli', merged),
                            referredBy: v.referredBy || null,
                            paidReferrals: v.paidReferrals || 0,
                            totalPaidReferrals: v.totalPaidReferrals || 0,
                            refSentToExisting: !!v.refSentToExisting,
                            reminded3Days: !!v.reminded3Days,
                            lid: v.lid ? normalizeIdentifier(v.lid) : null,
                            jid: v.jid || null,
                            altJid: v.altJid || null
                        };
                        if (v.lid) merged[normalizeIdentifier(v.lid)] = merged[p];
                    }
                }
            } catch {}
        }

        // 2. Muat dari members.json dalam Volume simpanan kekal
        if (fs.existsSync(LEGACY_MEMBERS_FILE)) {
            try {
                const volLegacy = JSON.parse(fs.readFileSync(LEGACY_MEMBERS_FILE, 'utf8'));
                for (const [k, v] of Object.entries(volLegacy)) {
                    const p = normalizeIdentifier(v.target || v.phone || k);
                    if (p) {
                        const isAct = v.expiresTimestamp ? v.expiresTimestamp > Date.now() : (v.status === 'ACTIVE');
                        const exp = v.expiresTimestamp || v.expiredAt || null;
                        if (!merged[p] || (isAct && merged[p].status !== 'ACTIVE') || (exp && (!merged[p].expiredAt || exp > merged[p].expiredAt))) {
                            merged[p] = {
                                phone: p,
                                name: v.name || merged[p]?.name || 'Ahli',
                                status: isAct ? 'ACTIVE' : (v.status || merged[p]?.status || 'NEW'),
                                expiredAt: exp || merged[p]?.expiredAt || null,
                                refCode: v.refCode || merged[p]?.refCode || generateReferralCode(v.name || 'Ahli', merged),
                                referredBy: v.referredBy || merged[p]?.referredBy || null,
                                paidReferrals: v.paidReferrals || merged[p]?.paidReferrals || 0,
                                totalPaidReferrals: v.totalPaidReferrals || merged[p]?.totalPaidReferrals || 0,
                                refSentToExisting: !!v.refSentToExisting,
                                reminded3Days: !!v.reminded3Days,
                                lid: v.lid ? normalizeIdentifier(v.lid) : (merged[p]?.lid || null),
                                jid: v.jid || merged[p]?.jid || null,
                                altJid: v.altJid || merged[p]?.altJid || null
                            };
                            if (v.lid) merged[normalizeIdentifier(v.lid)] = merged[p];
                        }
                    }
                }
            } catch {}
        }

        // 3. Muat dari users.json tempatan
        if (fs.existsSync(USERS_FILE)) {
            try {
                const localUsers = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
                for (const [k, v] of Object.entries(localUsers)) {
                    const p = normalizeIdentifier(v.phone || k);
                    if (p) {
                        merged[p] = mergeLoadedUserEntry(merged[p], v, p);
                        const lidRaw = merged[p].lid || v.lid;
                        if (lidRaw) {
                            const cleanLid = normalizeIdentifier(lidRaw);
                            if (cleanLid) merged[cleanLid] = merged[p];
                        }
                    }
                }
            } catch {}
        }

        // 4. Muat dari users.json kekal dalam Volume (sumber utama mutakhir, lindungi rekod ACTIVE)
        if (fs.existsSync(PERSISTENT_USERS_FILE)) {
            try {
                const persistentUsers = JSON.parse(fs.readFileSync(PERSISTENT_USERS_FILE, 'utf8'));
                for (const [k, v] of Object.entries(persistentUsers)) {
                    const p = normalizeIdentifier(v.phone || k);
                    if (p) {
                        merged[p] = mergeLoadedUserEntry(merged[p], v, p);
                        const lidRaw = merged[p].lid || v.lid;
                        if (lidRaw) {
                            const cleanLid = normalizeIdentifier(lidRaw);
                            if (cleanLid) merged[cleanLid] = merged[p];
                        }
                    }
                }
            } catch {}
        }

        for (const [k, v] of Object.entries(merged)) {
            if (v && typeof v === 'object') normalizeUserTiers(v);
        }

        return merged;
    } catch (e) {
        console.error('Ralat gabung loadUsers:', e);
        return {};
    }
}

function saveUsers(data) {
    try {
        if (data && typeof data === 'object') {
            const seen = new Set();
            for (const u of Object.values(data)) {
                if (!u || typeof u !== 'object' || !u.phone || seen.has(u)) continue;
                seen.add(u);
                const p = normalizeIdentifier(u.phone) || u.phone;
                const target = data[p] && seen.has(data[p]) ? data[p] : u;
                data[p] = target;
                if (target.lid) {
                    const cleanLid = normalizeIdentifier(target.lid);
                    if (cleanLid) data[cleanLid] = target;
                }
            }
        }
        fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
        if (AUTH_DIR && fs.existsSync(AUTH_DIR)) {
            try { fs.writeFileSync(PERSISTENT_USERS_FILE, JSON.stringify(data, null, 2)); } catch {}
        }
        if (typeof notifyAdminStream === 'function') notifyAdminStream('users');
    } catch (err) {
        console.error('Ralat simpan users.json:', err);
    }
}

// -------------------------------------------------------------
// PENETAPAN IDENTITI PINTAR (DWIARAH PHONE <-> LID)
// -------------------------------------------------------------
function findUserRecord(users, remoteJid, altJid) {
    const cleanJid = normalizeIdentifier(remoteJid);
    const cleanAlt = normalizeIdentifier(altJid);

    // 1. Semakan terus pada rekod ACTIVE
    if (cleanJid && users[cleanJid] && hasAnyAccess(users[cleanJid], false)) {
        return users[cleanJid];
    }
    if (cleanAlt && users[cleanAlt] && hasAnyAccess(users[cleanAlt], false)) {
        return users[cleanAlt];
    }

    // 2. Semakan melalui pemetaan LID atau telefon bagi akaun ACTIVE
    for (const u of Object.values(users)) {
        if (hasAnyAccess(u, false)) {
            if (u.phone === cleanJid || u.phone === cleanAlt) return u;
            if (u.lid === cleanJid || u.lid === cleanAlt) return u;
            if (u.jid === remoteJid || u.altJid === altJid) return u;
        }
    }

    // 3. Semakan bagi pengguna biasa (WAITING / NEW)
    if (cleanJid && users[cleanJid]) return users[cleanJid];
    if (cleanAlt && users[cleanAlt]) return users[cleanAlt];

    for (const u of Object.values(users)) {
        if (u.phone === cleanJid || u.phone === cleanAlt) return u;
        if (u.lid === cleanJid || u.lid === cleanAlt) return u;
        if (u.jid === remoteJid || u.altJid === altJid) return u;
    }

    return null;
}

function isLikelyRealPhoneDigits(val) {
    const digits = String(val || '').split('@')[0].split(':')[0].replace(/\D/g, '');
    if (!digits || String(val || '').startsWith('tg_') || String(val || '').endsWith('@lid')) return false;
    if (/^60\d{8,11}$/.test(digits)) return true;
    return digits.length >= 9 && digits.length <= 13;
}

let expirySchedulerRunning = false;
async function runSubscriptionExpiryScheduler() {
    if (expirySchedulerRunning || isShuttingDown) return;
    expirySchedulerRunning = true;
    try {
        const users = loadUsers();
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        const maxExpiredWindowMs = 7 * 24 * 60 * 60 * 1000;
        const seenPhones = new Set();
        let changed = false;

        for (const u of Object.values(users)) {
            if (!u || !u.phone || seenPhones.has(u.phone)) continue;
            seenPhones.add(u.phone);
            if (isSuperAdminNumber(u.phone)) continue;

            normalizeUserTiers(u);
            const expMs = Number(u.waExpiredAt || u.expiredAt || u.subscriptionExpiry || 0);
            if (!expMs || isNaN(expMs)) continue;

            const msLeft = expMs - now;
            const displayName = u.name || u.phone;
            const expDateStr = new Date(expMs).toLocaleDateString('ms-MY', {
                day: '2-digit', month: '2-digit', year: 'numeric'
            });
            const isTgOnly = String(u.phone).startsWith('tg_');
            const targetJid = u.jid || u.altJid || (u.lid ? `${u.lid}@lid` : `${u.phone}@s.whatsapp.net`);

            // 1. Peringatan 1 hari sebelum tamat tempoh (0 < baki <= 24 jam)
            if (msLeft > 0 && msLeft <= oneDayMs && u.reminded1DayForExp !== expMs) {
                const reminderText =
                    `⏰ *PERINGATAN LANGGANAN TAMAT ESOK*\n\n` +
                    `Hai *${displayName}*, langganan *${BOT_NAME}* anda akan tamat pada *${expDateStr}* (lagi 1 hari).\n\n` +
                    `Sila buat langganan baharu (*RM11.99 / 30 Hari — Unlimited HD*) supaya akses video & photo tanpa had anda tidak terputus.\n\n` +
                    `Taip *subs* untuk terus melanggan, atau tunggu pautan pembayaran automatik yang akan dihantar esok.`;
                let sent = false;
                if (!isTgOnly && currentSock && currentSock.user) {
                    try {
                        await sendCachedMessage(currentSock, targetJid, { text: reminderText });
                        sent = true;
                    } catch {
                        if (targetJid !== `${u.phone}@s.whatsapp.net`) {
                            try {
                                await sendCachedMessage(currentSock, `${u.phone}@s.whatsapp.net`, { text: reminderText });
                                sent = true;
                            } catch {}
                        }
                    }
                }
                if (u.telegramChatId && TELEGRAM_BOT_TOKEN) {
                    await sendTelegramMessage(u.telegramChatId, reminderText.replace(/\*/g, '')).catch(() => {});
                    sent = true;
                }
                if (sent) {
                    u.reminded1DayForExp = expMs;
                    u.reminded3Days = true;
                    changed = true;
                    console.log(`[Expiry Reminder 1-Day] Dihantar ke ${u.phone} (tamat ${expDateStr})`);
                }
            }

            // 2. Esoknya / selepas tamat tempoh: jana pautan CHIP baharu jika nama penuh disahkan, atau minta nama via subs
            if (msLeft <= 0 && (now - expMs) <= maxExpiredWindowMs && u.renewalLinkSentForExp !== expMs) {
                let checkoutUrl = `${PUBLIC_BASE_URL}/?phone=${encodeURIComponent(u.phone)}`;
                let hasDirectChipLink = false;
                try {
                    if (CHIP_BRAND_ID && CHIP_API_KEY && hasConfirmedCustomerName(u)) {
                        const checkout = await createChipCheckout({
                            userKey: u.phone,
                            phone: u.phone,
                            formattedName: u.realName,
                            planType: 'WA',
                            planTitle: 'WhatsApp Status HD (30 Hari)',
                            amountRM: '11.99',
                            days: 30,
                            platform: isTgOnly ? 'telegram' : 'whatsapp'
                        });
                        if (checkout && (checkout.checkout_url || checkout.url)) {
                            checkoutUrl = checkout.checkout_url || checkout.url;
                            hasDirectChipLink = true;
                        }
                    }
                } catch (chipErr) {
                    console.warn(`[Renewal Link CHIP Fallback] ${u.phone}:`, chipErr.message);
                }

                const renewText = hasDirectChipLink
                    ? (`🔄 *LANGGANAN ${BOT_NAME.toUpperCase()} TAMAT TEMPOH*\n\n` +
                        `Hai *${displayName}*, langganan anda telah tamat pada *${expDateStr}*.\n\n` +
                        `Untuk aktifkan semula akses *Unlimited Video & Photo HD (RM11.99 / 30 Hari)*, klik pautan pembayaran di bawah:\n${checkoutUrl}\n\n` +
                        `_Akses anda akan aktif serta-merta selepas pembayaran disahkan._`)
                    : (`🔄 *LANGGANAN ${BOT_NAME.toUpperCase()} TAMAT TEMPOH*\n\n` +
                        `Hai *${displayName}*, langganan anda telah tamat pada *${expDateStr}*.\n\n` +
                        `Untuk aktifkan semula akses *Unlimited Video & Photo HD (RM11.99 / 30 Hari)*, sila balas *subs* (dan masukkan *Nama Penuh* anda) untuk dapatkan pautan pembayaran CHIP In Asia.`);
                let sent = false;
                if (!isTgOnly && currentSock && currentSock.user) {
                    try {
                        await sendCachedMessage(currentSock, targetJid, { text: renewText });
                        sent = true;
                    } catch {
                        if (targetJid !== `${u.phone}@s.whatsapp.net`) {
                            try {
                                await sendCachedMessage(currentSock, `${u.phone}@s.whatsapp.net`, { text: renewText });
                                sent = true;
                            } catch {}
                        }
                    }
                }
                if (u.telegramChatId && TELEGRAM_BOT_TOKEN) {
                    await sendTelegramMessage(u.telegramChatId, renewText.replace(/\*/g, '')).catch(() => {});
                    sent = true;
                }
                if (sent) {
                    u.renewalLinkSentForExp = expMs;
                    if (u.status === 'ACTIVE') u.status = 'EXPIRED';
                    changed = true;
                    console.log(`[Expiry Renewal Link] Dihantar ke ${u.phone} (${checkoutUrl})`);
                }
            }
        }

        if (changed) saveUsers(users);
    } catch (err) {
        console.error('[runSubscriptionExpiryScheduler Error]:', err.message);
    } finally {
        expirySchedulerRunning = false;
    }
}

// Penyelarasan Menyeluruh LID Ahli Aktif Menggunakan WhatsApp Server
async function syncAllActiveLids(sock) {
    try {
        const users = loadUsers();
        let updatedCount = 0;
        const uniquePhones = new Set();

        // Sentiasa selaraskan LID Super Admin (60194066718) dahulu
        try {
            const [saWa] = await sock.onWhatsApp(`${PRIMARY_ADMIN}@s.whatsapp.net`).catch(() => []);
            if (saWa && saWa.lid) {
                const saLid = normalizeIdentifier(saWa.lid);
                if (saLid) {
                    superAdminLids.add(saLid);
                    if (!users[PRIMARY_ADMIN]) {
                        users[PRIMARY_ADMIN] = normalizeUserTiers({
                            phone: PRIMARY_ADMIN,
                            name: 'Super Admin',
                            status: 'ACTIVE',
                            waExpiredAt: Date.now() + 3650 * 24 * 60 * 60 * 1000,
                            expiredAt: Date.now() + 3650 * 24 * 60 * 60 * 1000,
                            lid: saLid
                        });
                    } else {
                        users[PRIMARY_ADMIN].lid = saLid;
                        users[PRIMARY_ADMIN].status = 'ACTIVE';
                    }
                    users[saLid] = users[PRIMARY_ADMIN];
                    updatedCount++;
                    console.log(`[Penyelarasan LID Super Admin] ${PRIMARY_ADMIN} -> ${saLid}`);
                }
            }
        } catch {}

        for (const u of Object.values(users)) {
            if (hasAnyAccess(u, false) && u.phone && !u.lid && isLikelyRealPhoneDigits(u.phone) && !uniquePhones.has(u.phone)) {
                uniquePhones.add(u.phone);
                try {
                    const checkJid = u.phone.includes('@') ? u.phone : `${u.phone}@s.whatsapp.net`;
                    const [waUser] = await sock.onWhatsApp(checkJid).catch(() => []);
                    if (waUser && waUser.lid) {
                        const cleanLid = normalizeIdentifier(waUser.lid);
                        u.lid = cleanLid;
                        users[cleanLid] = u;
                        updatedCount++;
                        console.log(`[Penyelarasan LID Berjaya] ${u.phone} (${u.name}) -> ${cleanLid}`);
                    }
                } catch {}
            }
        }
        if (updatedCount > 0) saveUsers(users);
        return updatedCount;
    } catch (e) {
        console.error('Ralat syncAllActiveLids:', e);
        return 0;
    }
}

function createBaileysLogger() {
    const formatArgs = (args) => {
        try {
            return args.map(a => {
                if (typeof a === 'string') return a;
                if (a instanceof Error) return a.stack || a.message;
                if (a && typeof a === 'object') {
                    const errPart = a.err || a.error;
                    const errStr = errPart ? (errPart.stack || errPart.message || String(errPart)) : '';
                    const msgPart = a.msg || a.message || '';
                    if (errStr || msgPart) return `${msgPart} ${errStr}`.trim();
                    return JSON.stringify(a).slice(0, 220);
                }
                return String(a);
            }).filter(Boolean).join(' | ').slice(0, 280);
        } catch {
            return 'log_format_err';
        }
    };
    const makeLogger = (bindings = '') => ({
        level: 'warn',
        trace: () => {},
        debug: () => {},
        info: () => {},
        warn: (...args) => {
            const text = formatArgs(args);
            if (text) pushWaDebugLog('baileys.warn', `${bindings}${text}`);
        },
        error: (...args) => {
            const text = formatArgs(args);
            console.error('[Baileys Error]:', bindings, text);
            if (text) pushWaDebugLog('baileys.err', `${bindings}${text}`);
        },
        fatal: (...args) => {
            const text = formatArgs(args);
            console.error('[Baileys Fatal]:', bindings, text);
            if (text) pushWaDebugLog('baileys.fatal', `${bindings}${text}`);
        },
        child: (obj) => {
            const tag = obj?.class ? `[${obj.class}] ` : bindings;
            return makeLogger(tag);
        }
    });
    return makeLogger();
}
const logger = createBaileysLogger();

// -------------------------------------------------------------
// CACHE PERCUBAAN SEMULA, SIMPANAN MESEJ (500) & HUMAN TYPING DELAY
// -------------------------------------------------------------
const msgRetryCounterCache = {
    _map: new Map(),
    get(key) { return this._map.get(key); },
    set(key, val) { this._map.set(key, val); },
    del(key) { this._map.delete(key); },
    flushAll() { this._map.clear(); },
    get size() { return this._map.size; },
    clear() { this._map.clear(); }
};

const MSG_CACHE_FILE = path.join(DATA_DIR, 'msg_cache.json');
const MAX_CACHED_MESSAGES = 1000;
const cachedMessages = new Map();
const sentMessageStore = new Map();
let msgCacheSaveTimer = null;
let isShuttingDown = false;

function rememberSentMessage(sentMsg) {
    const id = sentMsg?.key?.id;
    const message = sentMsg?.message;
    if (!id || !message) return;
    if (sentMessageStore.has(id)) sentMessageStore.delete(id);
    sentMessageStore.set(id, message);
    while (sentMessageStore.size > 1000) {
        const oldestKey = sentMessageStore.keys().next().value;
        sentMessageStore.delete(oldestKey);
    }
    storeCachedMessage(id, message);
}

function getStoredMessage(key) {
    const id = key?.id;
    if (!id) return undefined;
    if (sentMessageStore.has(id)) return sentMessageStore.get(id);
    return getCachedProtoMessage(id);
}

function loadMsgCache() {
    try {
        if (!fs.existsSync(MSG_CACHE_FILE)) return;
        const raw = JSON.parse(fs.readFileSync(MSG_CACHE_FILE, 'utf8'));
        if (!raw || typeof raw !== 'object') return;
        const entries = Object.entries(raw).slice(-MAX_CACHED_MESSAGES);
        for (const [id, msgObj] of entries) {
            if (!id || !msgObj) continue;
            try {
                const hydrated = (proto && proto.Message && typeof proto.Message.fromObject === 'function')
                    ? proto.Message.fromObject(msgObj)
                    : msgObj;
                cachedMessages.set(id, hydrated);
            } catch {
                cachedMessages.set(id, msgObj);
            }
        }
        console.log(`[MsgCache] Loaded ${cachedMessages.size} cached messages from disk.`);
    } catch (err) {
        console.error('[MsgCache Load Error]:', err.message);
    }
}

function flushMsgCache() {
    if (msgCacheSaveTimer) {
        clearTimeout(msgCacheSaveTimer);
        msgCacheSaveTimer = null;
    }
    try {
        const obj = {};
        for (const [k, v] of cachedMessages.entries()) {
            obj[k] = v;
        }
        fs.writeFileSync(MSG_CACHE_FILE, JSON.stringify(obj));
    } catch (err) {
        console.error('[MsgCache Flush Error]:', err.message);
    }
}

function scheduleMsgCacheSave() {
    if (msgCacheSaveTimer) return;
    msgCacheSaveTimer = setTimeout(() => {
        msgCacheSaveTimer = null;
        flushMsgCache();
    }, 3000);
    if (msgCacheSaveTimer.unref) msgCacheSaveTimer.unref();
}

loadMsgCache();

function storeCachedMessage(id, message) {
    if (!id || !message) return;
    if (cachedMessages.has(id)) cachedMessages.delete(id);
    while (cachedMessages.size >= MAX_CACHED_MESSAGES) {
        const oldestKey = cachedMessages.keys().next().value;
        cachedMessages.delete(oldestKey);
    }
    cachedMessages.set(id, message);
    scheduleMsgCacheSave();
}

function getCachedProtoMessage(id) {
    if (!id || !cachedMessages.has(id)) return undefined;
    return cachedMessages.get(id);
}

function isSignalSessionError(err) {
    const msg = String(err?.message || err || '');
    return /bad mac|messagecountererror|no matching sessions|sessionerror|invalid mac|failed to decrypt/i.test(msg);
}

const signalStubTracker = new Map();
async function purgeUserSignalSessions(targetIdentifier) {
    const raw = String(targetIdentifier || '').split('@')[0].split(':')[0].trim();
    const cleanPhone = normalizeIdentifier(raw) || raw.replace(/\D/g, '');
    const rawDigits = raw.replace(/\D/g, '');
    if (!cleanPhone && !rawDigits) return 0;

    const prefixes = new Set([cleanPhone, rawDigits].filter(Boolean));
    try {
        const users = loadUsers();
        const u = users[cleanPhone] || users[rawDigits] || Object.values(users).find(x => x && (x.phone === cleanPhone || x.lid === cleanPhone || x.lid === rawDigits));
        if (u) {
            if (u.phone) prefixes.add(String(u.phone).replace(/\D/g, ''));
            if (u.lid) prefixes.add(String(u.lid).replace(/\D/g, ''));
        }
    } catch {}

    const sessionKeysToClear = {};
    for (const p of prefixes) {
        if (!p) continue;
        sessionKeysToClear[`${p}.0`] = null;
        sessionKeysToClear[`${p}_1.0`] = null;
        sessionKeysToClear[`${p}_2.0`] = null;
    }

    let deleted = 0;
    try {
        if (AUTH_DIR && fs.existsSync(AUTH_DIR)) {
            const files = fs.readdirSync(AUTH_DIR);
            for (const f of files) {
                if (!/^session-.*\.json$/i.test(f)) continue;
                const matchesTarget = Array.from(prefixes).some(p => p && f.includes(`session-${p}`));
                if (matchesTarget) {
                    const sessionId = f.replace(/^session-/i, '').replace(/\.json$/i, '');
                    if (sessionId) sessionKeysToClear[sessionId] = null;
                    try {
                        fs.unlinkSync(path.join(AUTH_DIR, f));
                        deleted++;
                    } catch {}
                }
            }
        }
    } catch (err) {
        console.error('[Purge Signal Session Error]:', err.message);
    }

    try {
        if (currentSock?.authState?.keys && typeof currentSock.authState.keys.set === 'function' && Object.keys(sessionKeysToClear).length > 0) {
            await currentSock.authState.keys.set({ session: sessionKeysToClear });
        }
    } catch {}

    if (deleted > 0 || Object.keys(sessionKeysToClear).length > 0) {
        console.log(`[Signal Recovery] Purged ${deleted} file(s) + RAM cache for ${cleanPhone || rawDigits}.`);
    }
    return deleted;
}

async function safeSendMessage(sock, jid, content, options = {}) {
    try {
        return await sock.sendMessage(jid, content, options);
    } catch (err) {
        if (isSignalSessionError(err)) {
            console.warn(`[Signal Send Error] ${jid}: ${err.message} — purging session and retrying once...`);
            purgeUserSignalSessions(jid);
            try { msgRetryCounterCache.del(jid); } catch {}
            await new Promise(resolve => setTimeout(resolve, 1000));
            return await sock.sendMessage(jid, content, options);
        }
        throw err;
    }
}

async function sendCachedMessage(sock, jid, content, options = {}) {
    const sent = await safeSendMessage(sock, jid, content, options);
    if (sent && sent.key && sent.key.id && sent.message) {
        storeCachedMessage(sent.key.id, sent.message);
    }
    return sent;
}

const INSTANCE_LOCK_FILE = path.join(TEMP_DIR, 'bot.lock');
function acquireSingleInstanceLock() {
    try {
        if (fs.existsSync(INSTANCE_LOCK_FILE)) {
            const existingPid = parseInt(fs.readFileSync(INSTANCE_LOCK_FILE, 'utf8').trim(), 10);
            if (existingPid && existingPid !== process.pid) {
                try {
                    process.kill(existingPid, 0);
                    console.error(`[SingleInstance] Another bot instance is already running (PID=${existingPid}). Exiting cleanly.`);
                    process.exit(0);
                } catch {}
            }
        }
        fs.writeFileSync(INSTANCE_LOCK_FILE, String(process.pid));
    } catch (err) {
        console.warn('[SingleInstance Lock Warning]:', err.message);
    }
}

function releaseSingleInstanceLock() {
    try {
        if (fs.existsSync(INSTANCE_LOCK_FILE)) {
            const lockPid = parseInt(fs.readFileSync(INSTANCE_LOCK_FILE, 'utf8').trim(), 10);
            if (!lockPid || lockPid === process.pid) {
                fs.unlinkSync(INSTANCE_LOCK_FILE);
            }
        }
    } catch {}
}

function gracefulShutdown(signal) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[Shutdown] Received ${signal}. Flushing msg_cache.json and closing WhatsApp socket...`);
    flushMsgCache();
    releaseSingleInstanceLock();
    try {
        currentSock?.ws?.close();
    } catch {}
    try {
        if (currentSock) currentSock.end(undefined);
    } catch {}
    try {
        if (httpServer) httpServer.close();
    } catch {}
    const forceExit = setTimeout(() => process.exit(0), 1500);
    if (forceExit.unref) forceExit.unref();
    process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
    const msg = reason && reason.stack ? reason.stack : String(reason);
    console.error('[UnhandledRejection Guard]:', msg);
    if (typeof pushWaDebugLog === 'function') pushWaDebugLog('unhandledRejection', msg.replace(/\s+/g, ' ').slice(0, 280));
});
process.on('uncaughtException', (err) => {
    const msg = err && err.stack ? err.stack : String(err);
    console.error('[UncaughtException Guard]:', msg);
    if (typeof pushWaDebugLog === 'function') pushWaDebugLog('uncaughtException', String(err?.message || err));
});

async function sendHumanReply(sock, targetJid, content, options = {}) {
    if (!sock || !targetJid) return null;
    if (isPrimaryAdmin(null, targetJid)) {
        return sendCachedMessage(sock, targetJid, content, options);
    }
    try { await sock.sendPresenceUpdate('composing', targetJid); } catch {}
    const delayMs = 4000 + Math.floor(Math.random() * 1001);
    await new Promise(resolve => setTimeout(resolve, delayMs));
    try { await sock.sendPresenceUpdate('paused', targetJid); } catch {}
    return sendCachedMessage(sock, targetJid, content, options);
}

// -------------------------------------------------------------
// PENYELESAIAN BINARI FFMPEG / FFPROBE
// -------------------------------------------------------------
function resolveBinaries() {
    let ffmpegPath = 'ffmpeg';
    let ffprobePath = 'ffprobe';

    const isAvailableInPath = (bin) => {
        try {
            const cmd = process.platform === 'win32' ? `where ${bin}` : `which ${bin}`;
            execSync(cmd, { stdio: 'ignore' });
            return true;
        } catch {
            return false;
        }
    };

    if (!isAvailableInPath('ffmpeg')) {
        try {
            const ffmpegStatic = require('ffmpeg-static');
            if (ffmpegStatic && fs.existsSync(ffmpegStatic)) ffmpegPath = ffmpegStatic;
        } catch {}
    }

    if (!isAvailableInPath('ffprobe')) {
        try {
            const ffprobeStatic = require('ffprobe-static');
            if (ffprobeStatic && ffprobeStatic.path && fs.existsSync(ffprobeStatic.path)) ffprobePath = ffprobeStatic.path;
        } catch {}
    }

    return { ffmpegPath, ffprobePath };
}

const { ffmpegPath, ffprobePath } = resolveBinaries();

let FFMPEG_HAS_ZSCALE = false;
let FFMPEG_HAS_CAS = false;
let ffmpegCapsDetected = false;

function detectFfmpegCapabilitiesSync(binPath = ffmpegPath) {
    if (ffmpegCapsDetected) return;
    try {
        const output = execSync(`"${binPath}" -hide_banner -filters`, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).toString();
        FFMPEG_HAS_ZSCALE = /\bzscale\b/i.test(output) && /\btonemap\b/i.test(output);
        FFMPEG_HAS_CAS = /\bcas\b/i.test(output);
        ffmpegCapsDetected = true;
    } catch {
        FFMPEG_HAS_ZSCALE = false;
        FFMPEG_HAS_CAS = false;
        ffmpegCapsDetected = true;
    }
}

// Non-blocking startup probe (cached once globally)
(function initFfmpegCapabilitiesOnStartup() {
    try {
        execFile(ffmpegPath, ['-hide_banner', '-filters'], { timeout: 5000, maxBuffer: 1024 * 1024 * 4 }, (err, stdout) => {
            if (!err && stdout) {
                FFMPEG_HAS_ZSCALE = /\bzscale\b/i.test(stdout) && /\btonemap\b/i.test(stdout);
                FFMPEG_HAS_CAS = /\bcas\b/i.test(stdout);
                ffmpegCapsDetected = true;
                console.log(`[FFmpeg Caps] zscale+tonemap=${FFMPEG_HAS_ZSCALE} | cas=${FFMPEG_HAS_CAS}`);
            } else {
                FFMPEG_HAS_ZSCALE = false;
                FFMPEG_HAS_CAS = false;
                ffmpegCapsDetected = true;
            }
        });
    } catch {
        FFMPEG_HAS_ZSCALE = false;
        FFMPEG_HAS_CAS = false;
        ffmpegCapsDetected = true;
    }
})();

function checkZscaleSupport(binPath = ffmpegPath) {
    if (!ffmpegCapsDetected) detectFfmpegCapabilitiesSync(binPath);
    return FFMPEG_HAS_ZSCALE;
}

function checkCasSupport(binPath = ffmpegPath) {
    if (!ffmpegCapsDetected) detectFfmpegCapabilitiesSync(binPath);
    return FFMPEG_HAS_CAS;
}

// -------------------------------------------------------------
// ANTRIAN PEMPROSESAN MEDIA SEQUENTIAL
// -------------------------------------------------------------
class RobustVideoQueue {
    constructor(maxQueueSize = MAX_QUEUE_SIZE) {
        this.queue = [];
        this.activeJob = null;
        this.maxQueueSize = maxQueueSize;
        this.activeUsers = new Set();
    }

    get waitingLength() {
        return this.queue.length;
    }

    hasActiveUser(userId) {
        return this.activeUsers.has(userId);
    }

    enqueue(jobData) {
        const isPriority = !!jobData.priority;
        if (!isPriority && this.queue.length >= this.maxQueueSize) {
            return { success: false, reason: 'full' };
        }
        if (!isPriority && this.activeUsers.has(jobData.userId)) {
            return { success: false, reason: 'duplicate' };
        }

        this.activeUsers.add(jobData.userId);
        let position;
        if (isPriority) {
            let insertIdx = 0;
            while (insertIdx < this.queue.length && this.queue[insertIdx].priority) {
                insertIdx++;
            }
            this.queue.splice(insertIdx, 0, jobData);
            position = insertIdx + 1 + (this.activeJob ? 1 : 0);
        } else {
            this.queue.push(jobData);
            position = this.queue.length + (this.activeJob ? 1 : 0);
        }
        this.processNext();
        return { success: true, position };
    }

    async processNext() {
        if (this.activeJob || this.queue.length === 0) return;

        this.activeJob = this.queue.shift();
        let jobTimer = null;
        try {
            const JOB_TIMEOUT_MS = 420000; // 7 minit had maksimum setiap tugasan
            await Promise.race([
                this.activeJob.run(),
                new Promise((_, reject) => {
                    jobTimer = setTimeout(() => {
                        reject(new Error('Tugasan pemprosesan melebihi had masa 7 minit dan dilepaskan secara automatik.'));
                    }, JOB_TIMEOUT_MS);
                    if (jobTimer.unref) jobTimer.unref();
                })
            ]);
        } catch (err) {
            console.error('[Ralat Antrian]:', err);
        } finally {
            if (jobTimer) clearTimeout(jobTimer);
            if (this.activeJob) {
                this.activeUsers.delete(this.activeJob.userId);
            }
            this.activeJob = null;
            this.processNext();
        }
    }
}

async function downloadWhatsAppMediaWithTimeout(msg, destPath, sockRef, timeoutMs = 90000) {
    let timer = null;
    const downloadPromise = (async () => {
        const mediaStream = await downloadMediaMessage(msg, 'stream', {}, { logger, reuploadRequest: sockRef.updateMediaMessage });
        await pipeline(mediaStream, fs.createWriteStream(destPath));
    })();
    try {
        await Promise.race([
            downloadPromise,
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('Muat turun media WhatsApp melebihi had masa 90 saat.')), timeoutMs);
                if (timer.unref) timer.unref();
            })
        ]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

const videoQueue = new RobustVideoQueue();

// -------------------------------------------------------------
// PER-USER FIFO MEDIA QUEUE & GLOBAL FFMPEG CONCURRENCY LOCK
// -------------------------------------------------------------
const userMediaQueues = new Map();
const QUEUE_WAIT_REMINDER =
    `⏳ *Semua fail anda telah dimasukkan ke dalam giliran.*\n\n` +
    `Sila tunggu sebentar — bot akan proses dan hantar semua fail anda *satu per satu* mengikut turutan sehingga selesai (tidak perlu hantar semula).`;

function getUserMediaQueue(userKey) {
    if (!userMediaQueues.has(userKey)) {
        userMediaQueues.set(userKey, {
            pendingModeItems: [],
            readyQueue: [],
            isProcessing: false,
            activeBatchMode: null,
            armedSecretMode: null,
            queueWarned: false,
            quotaWarned: false,
            batchPromptSent: false
        });
    }
    return userMediaQueues.get(userKey);
}

const globalFfmpegLock = {
    busy: false,
    waiters: [],
    async acquire(priority = false) {
        if (!this.busy) {
            this.busy = true;
            return;
        }
        await new Promise(resolve => {
            if (priority) {
                this.waiters.unshift(resolve);
            } else {
                this.waiters.push(resolve);
            }
        });
    },
    release() {
        if (this.waiters.length > 0) {
            const next = this.waiters.shift();
            next();
        } else {
            this.busy = false;
        }
    },
    async run(fn, timeoutMs = 420000, priority = false) {
        await this.acquire(priority);
        let timer = null;
        try {
            return await Promise.race([
                fn(),
                new Promise((_, reject) => {
                    timer = setTimeout(() => {
                        reject(new Error('Tugasan pemprosesan melebihi had masa 7 minit dan dilepaskan secara automatik.'));
                    }, timeoutMs);
                    if (timer.unref) timer.unref();
                })
            ]);
        } finally {
            if (timer) clearTimeout(timer);
            this.release();
        }
    }
};

function recordUploadActivity({ phone, source = 'whatsapp', mediaType = 'video', mode = 'WA', status = 'completed', note = '' }) {
    try {
        const stats = loadStats();
        const todayMYT = getTodayMalaysiaDate();
        if (!Array.isArray(stats.recentUploads)) stats.recentUploads = [];
        if (!stats.todayUploads || stats.todayUploads.date !== todayMYT) {
            stats.todayUploads = { date: todayMYT, count: 0 };
        }
        if (status === 'completed') {
            stats.todayUploads.count += 1;
        }
        stats.recentUploads.unshift({
            id: `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            phone: String(phone || ''),
            source,
            mediaType,
            mode,
            status,
            note: String(note || '').slice(0, 120),
            timestamp: new Date().toISOString()
        });
        if (stats.recentUploads.length > 100) {
            stats.recentUploads = stats.recentUploads.slice(0, 100);
        }
        saveStats(stats);
    } catch (e) {
        console.error('[recordUploadActivity Error]:', e.message);
    }
}

const NO_AUTO_DELETE_MEDIA_PHONES = new Set(['60172070382']);
const noAutoDeleteLids = new Set();

async function isExemptFromAutoDelete(jid, messagesToDelete = []) {
    try {
        const candidates = [jid];
        for (const m of (Array.isArray(messagesToDelete) ? messagesToDelete : [])) {
            if (!m || !m.key) continue;
            if (m.key.remoteJid) candidates.push(m.key.remoteJid);
            if (m.key.remoteJidAlt) candidates.push(m.key.remoteJidAlt);
            if (m.key.participant) candidates.push(m.key.participant);
            if (m.key.participantAlt) candidates.push(m.key.participantAlt);
        }

        const cleanIds = candidates
            .map(v => String(v || '').split('@')[0].split(':')[0].replace(/\D/g, ''))
            .filter(Boolean);

        const matchesExempt = (id) => {
            if (!id) return false;
            if (NO_AUTO_DELETE_MEDIA_PHONES.has(id) || noAutoDeleteLids.has(id)) return true;
            for (const p of NO_AUTO_DELETE_MEDIA_PHONES) {
                const suffix = p.startsWith('60') ? p.slice(2) : p;
                if (id === `0${suffix}` || id.endsWith(suffix)) return true;
            }
            return false;
        };

        if (cleanIds.some(matchesExempt)) return true;

        // Semak rekod users.json untuk padanan LID -> nombor telefon dikecualikan
        const users = loadUsers();
        for (const p of NO_AUTO_DELETE_MEDIA_PHONES) {
            const u = users[p] || Object.values(users).find(rec => rec && rec.phone === p);
            if (u) {
                const linkedIds = [u.lid, u.jid, u.altJid]
                    .map(v => String(v || '').split('@')[0].split(':')[0].replace(/\D/g, ''))
                    .filter(Boolean);
                for (const lidId of linkedIds) {
                    noAutoDeleteLids.add(lidId);
                }
            }
        }
        if (cleanIds.some(matchesExempt)) return true;

        // Jika masih belum jumpa dan mesej datang daripada @lid, selaraskan on-the-fly melalui onWhatsApp
        if (String(jid || '').endsWith('@lid') && currentSock) {
            for (const p of NO_AUTO_DELETE_MEDIA_PHONES) {
                try {
                    const [waRes] = await currentSock.onWhatsApp(`${p}@s.whatsapp.net`);
                    if (waRes && waRes.lid) {
                        const resolvedLid = String(waRes.lid).split('@')[0].split(':')[0].replace(/\D/g, '');
                        if (resolvedLid) noAutoDeleteLids.add(resolvedLid);
                    }
                } catch {}
            }
            if (cleanIds.some(matchesExempt)) return true;
        }
    } catch {}
    return false;
}

async function deleteMediaMessagesForMe(jid, messagesToDelete, delayMs = 5000) {
    try {
        const validMsgs = (Array.isArray(messagesToDelete) ? messagesToDelete : []).filter(m => m && m.key && m.key.id);
        if (!jid || validMsgs.length === 0) return;

        if (await isExemptFromAutoDelete(jid, validMsgs)) {
            console.log(`[Auto-Delete Skip] Mengekalkan media WhatsApp untuk pengguna dikecualikan (${jid}).`);
            return;
        }

        await new Promise(r => setTimeout(r, delayMs));
        const sockRef = currentSock;
        if (!sockRef) return;

        for (let i = 0; i < validMsgs.length; i++) {
            const m = validMsgs[i];
            try {
                const rawTs = m.messageTimestamp;
                let ts = 0;
                if (rawTs && typeof rawTs.toNumber === 'function') {
                    ts = rawTs.toNumber();
                } else if (rawTs && typeof rawTs === 'object' && rawTs.low !== undefined) {
                    ts = Number(rawTs.low);
                } else {
                    ts = Number(rawTs);
                }
                if (!ts || isNaN(ts)) ts = Math.floor(Date.now() / 1000);

                const normalizedKey = {
                    id: m.key.id,
                    remoteJid: m.key.remoteJid || jid,
                    fromMe: Boolean(m.key.fromMe),
                    ...(m.key.participant ? { participant: m.key.participant } : {})
                };
                await sockRef.chatModify(
                    {
                        deleteForMe: {
                            deleteMedia: true,
                            key: normalizedKey,
                            timestamp: ts
                        }
                    },
                    jid
                );
                if (typeof sentMessageStore !== 'undefined' && sentMessageStore.has(m.key.id)) {
                    sentMessageStore.delete(m.key.id);
                }
            } catch (delErr) {
                console.warn(`[Auto-Delete ForMe Error] (${jid}):`, delErr?.message || delErr);
                if (typeof pushWaDebugLog === 'function') {
                    pushWaDebugLog('deleteForMe.error', `${jid}: ${delErr?.message || delErr}`);
                }
            }
            if (i < validMsgs.length - 1) {
                await new Promise(r => setTimeout(r, 150));
            }
        }
    } catch {}
}

async function processUserQueue(userKey) {
    const userState = getUserMediaQueue(userKey);
    if (userState.isProcessing) return;
    userState.isProcessing = true;

    try {
        while (userState.readyQueue.length > 0) {
            const job = userState.readyQueue.shift();
            if (!job) continue;

            const { msg, remoteJid, senderJid, mediaType, isSuperAdmin } = job;
            const isWebJob = job.source === 'web';
            const quoteOpts = (!isWebJob && msg) ? { quoted: msg } : {};
            const liveSock = currentSock || job.sock;

            const freshUsers = loadUsers();
            const latestUser = findUserRecord(freshUsers, remoteJid, job.userPhone)
                || (job.userPhone && freshUsers[job.userPhone])
                || freshUsers[userKey]
                || Object.values(freshUsers).find(u => u && (u.phone === job.userPhone || u.jid === remoteJid || u.lid === userKey))
                || null;
            if (latestUser) normalizeUserTiers(latestUser);

            const isJobSuperAdmin = isSuperAdmin || isSuperAdminSender(msg, senderJid, latestUser);
            const isPaidOrAdmin = hasWaAccess(latestUser, isJobSuperAdmin) || hasTtAccess(latestUser, isJobSuperAdmin) || isJobSuperAdmin;

            if (!isPaidOrAdmin && latestUser) {
                const dailyUsage = ensureDailyFreeUsage(latestUser);
                const overPhotoLimit = mediaType === 'photo' && dailyUsage.photos >= 1;
                const overVideoLimit = mediaType === 'video' && dailyUsage.videos >= 1;
                if (overPhotoLimit || overVideoLimit) {
                    if (isWebJob && job.localFilePath && fs.existsSync(job.localFilePath)) {
                        try { fs.unlinkSync(job.localFilePath); } catch {}
                    }
                    if (!userState.quotaWarned) {
                        userState.quotaWarned = true;
                        try {
                            if (liveSock) await sendHumanReply(liveSock, remoteJid, { text: QUOTA_LIMIT_MESSAGE }, quoteOpts);
                        } catch {}
                    }
                    continue;
                }
            }

            try {
                await globalFfmpegLock.run(async () => {
                    const activeSock = currentSock || job.sock;
                    if (!activeSock) {
                        throw new Error('Bot WhatsApp sedang menyambung semula. Sila cuba sebentar lagi.');
                    }

                    if (mediaType === 'photo') {
                        const { isHeicJob, heicExt } = job;
                        const fileId = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
                        const rawHeicPath = isHeicJob ? (isWebJob ? job.localFilePath : path.join(TEMP_DIR, `raw_${fileId}${heicExt}`)) : null;
                        const inputPath = (!isHeicJob && isWebJob) ? job.localFilePath : path.join(TEMP_DIR, `input_${fileId}.jpg`);
                        const outputPath = path.join(TEMP_DIR, `status_clear_photo_${fileId}.jpg`);

                        try {
                            if (!isWebJob && msg) {
                                try {
                                    await activeSock.sendMessage(remoteJid, {
                                        react: { text: '⏳', key: msg.key }
                                    });
                                } catch {}
                            }

                            if (!isWebJob) {
                                console.log(`\n[Pemprosesan Imej Bermula] Memuat turun foto${isHeicJob ? ` (${heicExt.toUpperCase()})` : ''} dari ${remoteJid}...`);
                                await downloadWhatsAppMediaWithTimeout(msg, isHeicJob ? rawHeicPath : inputPath, activeSock, 90000);
                            } else {
                                console.log(`\n[Web Portal Imej Bermula] Memproses foto${isHeicJob ? ` (${heicExt.toUpperCase()})` : ''} untuk ${remoteJid}...`);
                            }

                            if (isHeicJob) {
                                console.log(`[HEIC/HEIF Convert] Menyahkod ${path.basename(rawHeicPath)} ke JPEG (Q=0.98)...`);
                                let heicBuffer = await fs.promises.readFile(rawHeicPath);
                                let jpegBuffer = await heicConvert({
                                    buffer: heicBuffer,
                                    format: 'JPEG',
                                    quality: 0.98
                                });
                                await fs.promises.writeFile(inputPath, jpegBuffer);
                                heicBuffer = null;
                                jpegBuffer = null;
                                if (fs.existsSync(rawHeicPath)) { try { fs.unlinkSync(rawHeicPath); } catch {} }
                            }

                            const isIghPhoto = (job.mode === 'IGH');
                            const sendSock = currentSock || activeSock;
                            let sizeKB = '0.0';
                            let imgSent = null;
                            let finalPhotoPath = outputPath;

                            if (isIghPhoto) {
                                console.log(`[IGH Photo] Memproses foto HD arkib (Dimensi Asal / Warna 1:1)...`);
                                const photoRes = await enhanceIghPhoto(inputPath, outputPath, ffmpegPath);
                                finalPhotoPath = photoRes.outPath || outputPath;
                                sizeKB = (photoRes.sizeBytes / 1024).toFixed(1);
                                imgSent = await safeSendMessage(sendSock, remoteJid, {
                                    document: { stream: fs.createReadStream(finalPhotoPath) },
                                    mimetype: photoRes.outMime || 'image/jpeg',
                                    fileName: `ClearStatus_IGH_${Date.now()}${photoRes.outExt || '.jpg'}`,
                                    caption: IGH_DELIVERY_CAPTION
                                }, quoteOpts);
                                if (imgSent && imgSent.key && imgSent.key.id && imgSent.message) {
                                    storeCachedMessage(imgSent.key.id, imgSent.message);
                                }
                                void deleteMediaMessagesForMe(remoteJid, isWebJob ? [imgSent] : [msg, imgSent], 5000);
                            } else {
                                console.log(`[Foto HD 1:1] Memproses foto tanpa pemampatan (Dimensi & Warna Asal)...`);
                                const photoRes = await enhanceQhdPhoto(inputPath, outputPath, ffmpegPath);
                                finalPhotoPath = photoRes.outPath || outputPath;
                                sizeKB = (photoRes.sizeBytes / 1024).toFixed(1);
                                const { usedQ, outMime, outExt } = photoRes;

                                imgSent = await safeSendMessage(sendSock, remoteJid, {
                                    image: { stream: fs.createReadStream(finalPhotoPath) },
                                    mimetype: outMime || 'image/jpeg'
                                }, quoteOpts);
                                if (imgSent && imgSent.key && imgSent.key.id && imgSent.message) {
                                    storeCachedMessage(imgSent.key.id, imgSent.message);
                                }

                                await sendCachedMessage(sendSock, remoteJid, {
                                    text:
                                        `✓ *PENGOPTIMUMAN FOTO HD SELESAI*\n\n` +
                                        `Foto anda dipelihara pada dimensi & profil warna asal 1:1 tanpa penuras buatan supaya kekal tajam di WhatsApp Status.\n\n` +
                                        `• Saiz File: ${sizeKB} KB\n` +
                                        `• Profil Kualiti: ${usedQ === 'copy' ? 'Lossless Original Copy' : `HD Q=${usedQ}`}\n\n` +
                                        `Terus tekan *Forward* pada gambar di atas ke *My Status* (atau simpan ke Galeri tanpa menambah teks/sticker dalam editor WhatsApp).`
                                });
                                void deleteMediaMessagesForMe(remoteJid, isWebJob ? [imgSent] : [msg, imgSent], 5000);
                            }

                            if (!isWebJob && msg) {
                                try {
                                    await sendSock.sendMessage(remoteJid, {
                                        react: { text: '✅', key: msg.key }
                                    });
                                } catch {}
                            }

                            if (!isPaidOrAdmin && latestUser?.phone) {
                                incrementDailyFreeUsage(latestUser.phone, 'photo');
                            }
                            if (isWebJob && latestUser?.phone) {
                                const wUsers = loadUsers();
                                const wRec = wUsers[latestUser.phone] || Object.values(wUsers).find(u => u && u.phone === latestUser.phone);
                                if (wRec) {
                                    wRec.webUploads = (wRec.webUploads || 0) + 1;
                                    saveUsers(wUsers);
                                }
                            }
                            recordUploadActivity({ phone: latestUser?.phone || userKey, source: isWebJob ? 'web' : 'whatsapp', mediaType: 'photo', mode: 'PHOTO', status: 'completed', note: `${sizeKB} KB` });

                            if (latestUser && latestUser.status === 'ACTIVE' && (!latestUser.refSentToExisting || !latestUser.refCode)) {
                                const refUsers = loadUsers();
                                const refUser = refUsers[latestUser.phone] || Object.values(refUsers).find(u => u && u.phone === latestUser.phone);
                                if (refUser && (!refUser.refSentToExisting || !refUser.refCode)) {
                                    if (!refUser.refCode) refUser.refCode = generateReferralCode(refUser.name, refUsers);
                                    refUser.refSentToExisting = true;
                                    saveUsers(refUsers);

                                    await sendHumanReply(sendSock, remoteJid, {
                                        text:
                                            `✓ *KOD REFERRAL PERIBADI ANDA: ${refUser.refCode}*\n\n` +
                                            `Sebagai ahli active ${BOT_NAME}, ajak 3 rakan anda melanggan menggunakan kod *${refUser.refCode}* untuk menerima 1 bulan (30 hari) langganan tambahan secara percuma.`
                                    });
                                }
                            }

                            console.log(`[Selesai] Foto HD (${sizeKB} KB) berjaya dihantar ke ${remoteJid}.`);
                        } finally {
                            if (isWebJob && job.localFilePath && fs.existsSync(job.localFilePath)) { try { fs.unlinkSync(job.localFilePath); } catch {} }
                            if (rawHeicPath && fs.existsSync(rawHeicPath)) { try { fs.unlinkSync(rawHeicPath); } catch {} }
                            if (fs.existsSync(inputPath)) { try { fs.unlinkSync(inputPath); } catch {} }
                            if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
                            if (typeof finalPhotoPath === 'string' && finalPhotoPath !== outputPath && fs.existsSync(finalPhotoPath)) {
                                try { fs.unlinkSync(finalPhotoPath); } catch {}
                            }
                            if (global.gc) {
                                try {
                                    global.gc();
                                    const mem = process.memoryUsage();
                                    console.log(`[GC Imej Selesai] RAM aktif: ${(mem.rss / 1024 / 1024).toFixed(1)} MB`);
                                } catch {}
                            }
                        }
                    } else if (mediaType === 'video') {
                        const { sizeMB, videoInputExt } = job;
                        const targetMode = (job.mode === 'IGH' || job.mode === 'TTHDR' || job.mode === 'TT' || job.mode === 'WASPLIT') ? job.mode : 'WA';
                        const fileId = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
                        const inputPath = isWebJob ? job.localFilePath : path.join(TEMP_DIR, `input_${fileId}${videoInputExt}`);
                        let outputPath = path.join(TEMP_DIR, `status_clear_60fps_${fileId}.mp4`);
                        const generatedParts = [];

                        try {
                            if (!isWebJob && msg) {
                                try {
                                    await activeSock.sendMessage(remoteJid, {
                                        react: { text: '⏳', key: msg.key }
                                    });
                                } catch {}
                            }

                            if (!isWebJob) {
                                console.log(`\n[Pemprosesan Video ${targetMode} Bermula] Memuat turun video (${sizeMB} MB, format ${videoInputExt}) dari ${remoteJid}...`);
                                await downloadWhatsAppMediaWithTimeout(msg, inputPath, activeSock, 90000);
                            } else {
                                console.log(`\n[Web Portal Video ${targetMode} Bermula] Memproses video (${sizeMB} MB) untuk ${remoteJid}...`);
                            }

                            const probeInfo = await probeVideo(inputPath, ffprobePath);
                            const { duration: durationSec, fps: sourceFps, isHDR, colorTransfer, isPreCompressed, isWaPreCompressed } = probeInfo;
                            const { targetFps, targetBitrate } = getTikTokEncodeSpec(probeInfo);
                            const sendSock = currentSock || activeSock;

                            if (targetMode === 'IGH') {
                                if (durationSec > 61) {
                                    cleanupStaleTempMedia(15 * 60 * 1000);
                                    const ighSegSec = 60;
                                    const totalParts = Math.ceil(durationSec / ighSegSec);
                                    console.log(`[FFmpeg IGH Split] 1080p Archival Story & Highlights | ${totalParts} bahagian x ${ighSegSec}s | Durasi: ${durationSec.toFixed(1)}s | HDR: ${isHDR}`);
                                    const ighSentMsgs = [];

                                    for (let partIndex = 0; partIndex < totalParts; partIndex++) {
                                        const startSec = (partIndex * ighSegSec).toFixed(3);
                                        const clipDur = Math.min(ighSegSec, Math.max(0.5, durationSec - partIndex * ighSegSec)).toFixed(3);
                                        const partPath = path.join(TEMP_DIR, `ClearStatus_IGH_Part${partIndex + 1}_${Date.now()}.mp4`);
                                        generatedParts.push(partPath);
                                        try {
                                            await transcodeIghVideo(inputPath, partPath, ffmpegPath, probeInfo, startSec, clipDur);
                                            const partSent = await safeSendMessage(currentSock || sendSock, remoteJid, {
                                                document: { stream: fs.createReadStream(partPath) },
                                                mimetype: 'video/mp4',
                                                fileName: `ClearStatus_IGH_Part${partIndex + 1}.mp4`,
                                                caption: partIndex === totalParts - 1
                                                    ? `${IGH_DELIVERY_CAPTION}\n(Bahagian ${partIndex + 1}/${totalParts})`
                                                    : `✨ *IGH Part ${partIndex + 1}/${totalParts}*`
                                            }, quoteOpts);
                                            if (partSent) ighSentMsgs.push(partSent);
                                            if (partSent && partSent.key && partSent.key.id && partSent.message) {
                                                storeCachedMessage(partSent.key.id, partSent.message);
                                            }
                                        } finally {
                                            if (fs.existsSync(partPath)) { try { fs.unlinkSync(partPath); } catch {} }
                                        }
                                    }
                                    incrementStat('videosProcessed');
                                    void deleteMediaMessagesForMe(remoteJid, isWebJob ? ighSentMsgs : [msg, ...ighSentMsgs], 5000);
                                } else {
                                    outputPath = path.join(TEMP_DIR, `ClearStatus_IGH_${Date.now()}.mp4`);
                                    console.log(`[FFmpeg IGH] 1080p Archival Story & Highlights (CRF 18 / 5300k / CAS 0.20) | Durasi: ${durationSec.toFixed(1)}s | HDR: ${isHDR}`);
                                    await transcodeIghVideo(inputPath, outputPath, ffmpegPath, probeInfo, null, null);
                                    const ighSent = await safeSendMessage(currentSock || sendSock, remoteJid, {
                                        document: { stream: fs.createReadStream(outputPath) },
                                        mimetype: 'video/mp4',
                                        fileName: 'ClearStatus_IGH.mp4',
                                        caption: IGH_DELIVERY_CAPTION
                                    }, quoteOpts);
                                    if (ighSent && ighSent.key && ighSent.key.id && ighSent.message) {
                                        storeCachedMessage(ighSent.key.id, ighSent.message);
                                    }
                                    incrementStat('videosProcessed');
                                    void deleteMediaMessagesForMe(remoteJid, isWebJob ? [ighSent] : [msg, ighSent], 5000);
                                }

                                if (!isWebJob && msg) {
                                    try {
                                        await (currentSock || sendSock).sendMessage(remoteJid, {
                                            react: { text: '✅', key: msg.key }
                                        });
                                    } catch {}
                                }
                            } else if (targetMode === 'TTHDR') {
                                const hdrFileName = `TikTok_HDR10_${targetFps}fps_${Date.now()}.mp4`;
                                outputPath = path.join(TEMP_DIR, hdrFileName);
                                console.log(`[FFmpeg TikTok HDR10+] 1080p${targetFps} 10-bit HEVC hvc1 ${targetBitrate} VBV (+faststart, aresample) | sao=0 | Transfer: ${colorTransfer || 'sdr->smpte2084'} | PreCompressed: ${isPreCompressed} | Durasi: ${durationSec.toFixed(1)}s`);
                                await transcodeTikTokHdrVideo(inputPath, outputPath, ffmpegPath, sourceFps, colorTransfer, 0, probeInfo.audioStreamIndex, probeInfo);

                                const hdrSent = await safeSendMessage(sendSock, remoteJid, {
                                    document: { stream: fs.createReadStream(outputPath) },
                                    mimetype: 'video/mp4',
                                    fileName: hdrFileName
                                }, quoteOpts);
                                if (hdrSent && hdrSent.key && hdrSent.key.id && hdrSent.message) {
                                    storeCachedMessage(hdrSent.key.id, hdrSent.message);
                                }

                                const preCompNotice = isPreCompressed
                                    ? `⚠️ *Nota Penting:* Video asal dikesan telah dimampatkan oleh WhatsApp sebelum sampai ke bot. Sentiasa tekan ikon klip (📎) > *Document* semasa menghantar video asal.\n\n`
                                    : '';

                                await sendCachedMessage(sendSock, remoteJid, {
                                    text:
                                        `${preCompNotice}` +
                                        `✅ *Video TikTok 1080p ${targetFps}fps 10-bit HDR10+ Glow (${targetBitrate.replace('000k', ' Mbps')}) Siap!*\n\n` +
                                        `Panduan muat naik supaya semua penonton menerima stream *1080p${targetFps} + HDR10+ Glow* penuh:\n` +
                                        `1. Simpan dokumen di atas ke *Files / Galeri* (siap \`+faststart\` lancar tanpa sangkut & audio selari 100%).\n` +
                                        `2. Muat naik melalui *https://www.tiktok.com/upload* (Desktop Site) atau hidupkan *Upload HD* pada aplikasi TikTok tanpa sebarang filter/sticker dalam aplikasi.\n` +
                                        `3. Pastikan *Data Saver* OFF dan tunggu 2–3 minit selepas post supaya stream 1080p${targetFps} / HDR10+ selesai disebarkan ke semua akaun penonton.`
                                });
                                void deleteMediaMessagesForMe(remoteJid, isWebJob ? [hdrSent] : [msg, hdrSent], 5000);

                                if (!isWebJob && msg) {
                                    try {
                                        await sendSock.sendMessage(remoteJid, {
                                            react: { text: '✅', key: msg.key }
                                        });
                                    } catch {}
                                }
                            } else if (targetMode === 'TT') {
                                const ttFileName = `TikTok_1080p_${targetFps}fps_${Date.now()}.mp4`;
                                outputPath = path.join(TEMP_DIR, ttFileName);
                                console.log(`[FFmpeg TikTok Crystal] 1080p${targetFps} ${targetBitrate} VBV (+faststart, aresample) | bf=2 | CAS 0.14 | PreCompressed: ${isPreCompressed} | HDR: ${isHDR} | Durasi: ${durationSec.toFixed(1)}s`);
                                await transcodeTikTokVideo(inputPath, outputPath, ffmpegPath, sourceFps, isHDR, 0, isPreCompressed, probeInfo.audioStreamIndex, probeInfo);

                                const ttSent = await safeSendMessage(sendSock, remoteJid, {
                                    document: { stream: fs.createReadStream(outputPath) },
                                    mimetype: 'video/mp4',
                                    fileName: ttFileName
                                }, quoteOpts);
                                if (ttSent && ttSent.key && ttSent.key.id && ttSent.message) {
                                    storeCachedMessage(ttSent.key.id, ttSent.message);
                                }

                                const preCompNotice = isPreCompressed
                                    ? `⚠️ *Nota Penting:* Video asal dikesan telah dimampatkan oleh WhatsApp sebelum sampai ke bot. Sentiasa tekan ikon klip (📎) > *Document* semasa menghantar video asal.\n\n`
                                    : '';

                                await sendCachedMessage(sendSock, remoteJid, {
                                    text:
                                        `${preCompNotice}` +
                                        `✅ *Video TikTok Crystal 1080p ${targetFps}fps (${targetBitrate.replace('000k', ' Mbps')}) Siap!*\n\n` +
                                        `Panduan muat naik supaya semua penonton menerima stream *1080p${targetFps}* tajam tanpa pecah:\n` +
                                        `1. Simpan dokumen di atas ke *Files / Galeri* (siap \`+faststart\` lancar tanpa sangkut & audio selari 100%).\n` +
                                        `2. Muat naik melalui *https://www.tiktok.com/upload* (Desktop Site) atau hidupkan *Upload HD* pada aplikasi TikTok tanpa sebarang filter/sticker dalam aplikasi.\n` +
                                        `3. Pastikan *Data Saver* OFF dan tunggu 2–3 minit selepas post supaya stream 1080p${targetFps} selesai disebarkan ke semua akaun penonton.`
                                });
                                void deleteMediaMessagesForMe(remoteJid, isWebJob ? [ttSent] : [msg, ttSent], 5000);

                                if (!isWebJob && msg) {
                                    try {
                                        await sendSock.sendMessage(remoteJid, {
                                            react: { text: '✅', key: msg.key }
                                        });
                                    } catch {}
                                }
                            } else {
                                if (targetMode === 'WASPLIT' && durationSec > 360) {
                                    await sendHumanReply(sendSock, remoteJid, {
                                        text: `⚠️ Video melebihi 6 minit. Sila hantar video bawah 6 minit untuk mod WASPLIT.`
                                    }, quoteOpts);
                                    return;
                                }

                                const waPreCompNotice = (!isWebJob && isWaPreCompressed)
                                    ? `⚠️ *Nota Penting:* Video yang anda hantar tadi telah dimampatkan sebelum sampai ke bot. Untuk ketajaman maksimum tanpa pecah, sentiasa tekan ikon klip (📎) > *Document* semasa menghantar video asal ke bot.\n\n`
                                    : '';

                                const waSpec = getWaBaseSpec(probeInfo);
                                const { is4K, resLabel, targetFps: waFps, splitSegmentSec } = waSpec;

                                if (targetMode === 'WASPLIT' && durationSec > splitSegmentSec + 1) {
                                    cleanupStaleTempMedia(15 * 60 * 1000);
                                    const totalParts = Math.ceil(durationSec / splitSegmentSec);

                                    console.log(`[FFmpeg WASPLIT ${resLabel}] ${resLabel} ${waFps}fps CRF=${waSpec.crfVal} maxrate=${waSpec.maxRate} | ${totalParts} bahagian x ${splitSegmentSec}s | Durasi: ${durationSec.toFixed(1)}s | HDR: ${isHDR}`);

                                    const splitSentMsgs = [];
                                    for (let partIndex = 0; partIndex < totalParts; partIndex++) {
                                        const startSec = (partIndex * splitSegmentSec).toFixed(3);
                                        const clipDur = Math.min(splitSegmentSec, Math.max(0.5, durationSec - partIndex * splitSegmentSec)).toFixed(3);
                                        const partFileName = `WA_Status_Part${partIndex + 1}of${totalParts}_${resLabel}_${waFps}fps_${Date.now()}.mp4`;
                                        const partPath = path.join(TEMP_DIR, partFileName);
                                        generatedParts.push(partPath);

                                        try {
                                            await transcodeWaSplitPart(inputPath, partPath, ffmpegPath, probeInfo, startSec, clipDur);

                                            const partSent = await safeSendMessage(currentSock || sendSock, remoteJid, {
                                                video: { stream: fs.createReadStream(partPath) },
                                                mimetype: 'video/mp4',
                                                hd: true
                                            }, quoteOpts);
                                            if (partSent) splitSentMsgs.push(partSent);
                                            if (partSent && partSent.key && partSent.key.id && partSent.message) {
                                                storeCachedMessage(partSent.key.id, partSent.message);
                                            }
                                        } finally {
                                            if (fs.existsSync(partPath)) { try { fs.unlinkSync(partPath); } catch {} }
                                        }
                                    }

                                    incrementStat('videosProcessed');

                                    await sendCachedMessage(currentSock || sendSock, remoteJid, {
                                        text:
                                            `${waPreCompNotice}` +
                                            `✅ *Siap! Video dipotong kepada ${totalParts} bahagian ${resLabel} ${waFps}fps HD (${splitSegmentSec}s setiap satu).* Terus tekan *Forward* pada video di atas mengikut turutan (*Part 1 ➔ Part ${totalParts}*) ke *My Status* (atau simpan ke Galeri) tanpa menambah teks/sticker dalam editor WhatsApp.`
                                    });
                                    void deleteMediaMessagesForMe(remoteJid, isWebJob ? splitSentMsgs : [msg, ...splitSentMsgs], 5000);
                                } else {
                                    const isShortSplitFallback = (targetMode === 'WASPLIT');
                                    const waFileName = `WA_Status_${resLabel}_${waFps}fps_${Date.now()}.mp4`;
                                    outputPath = path.join(TEMP_DIR, waFileName);

                                    const { crfVal, maxRate, audioCopied } = await transcodeWaStatusVideo(inputPath, outputPath, ffmpegPath, probeInfo);
                                    console.log(`[FFmpeg WA Status] ${resLabel} ${waFps}fps CRF=${crfVal} maxrate=${maxRate} (<29MB Cap) | Audio: ${audioCopied ? 'copy' : 'aac 128k aresample'} | Durasi: ${durationSec.toFixed(1)}s | HDR: ${isHDR}`);

                                    const waSent = await safeSendMessage(currentSock || sendSock, remoteJid, {
                                        video: { stream: fs.createReadStream(outputPath) },
                                        mimetype: 'video/mp4',
                                        hd: true
                                    }, quoteOpts);
                                    if (waSent && waSent.key && waSent.key.id && waSent.message) {
                                        storeCachedMessage(waSent.key.id, waSent.message);
                                    }

                                    const shortFallbackNote = isShortSplitFallback
                                        ? `ℹ️ Video anda sudah muat dalam 1 klip penuh (${durationSec.toFixed(1)}s), jadi ia diproses terus sebagai 1 video ${resLabel} HD tanpa perlu dipotong.\n\n`
                                        : '';
                                    const longVideoSplitTip = (is4K && durationSec > 32) || durationSec > 65
                                        ? `\n• _Tip: Untuk kualiti maksimum pada video panjang (${Math.round(durationSec)}s), taip *WASPLIT* supaya dipotong automatik (${splitSegmentSec}s setiap bahagian)._`
                                        : `\n• _Video panjang? Taip *WASPLIT* untuk potong automatik ${resLabel} HD._`;

                                    await sendCachedMessage(currentSock || sendSock, remoteJid, {
                                        text:
                                            `${waPreCompNotice}${shortFallbackNote}` +
                                            `✅ *Video WhatsApp Status HD (${resLabel} ${waFps}fps) Siap!*\n\n` +
                                            `1. Terus tekan *Forward* pada video di atas dan pilih *My Status* (atau simpan ke Galeri / hidupkan butang *HD* jika hantar ke chat).\n` +
                                            `2. *Jangan* tambah teks, sticker, atau lagu dalam editor WhatsApp supaya kualiti ${resLabel} kekal tajam tanpa mampatan semula.${longVideoSplitTip}`
                                    });
                                    void deleteMediaMessagesForMe(remoteJid, isWebJob ? [waSent] : [msg, waSent], 5000);
                                }

                                if (!isWebJob && msg) {
                                    try {
                                        await (currentSock || sendSock).sendMessage(remoteJid, {
                                            react: { text: '✅', key: msg.key }
                                        });
                                    } catch {}
                                }

                                if (!isPaidOrAdmin && latestUser?.phone) {
                                    incrementDailyFreeUsage(latestUser.phone, 'video');
                                }
                            }

                            if (isWebJob && latestUser?.phone) {
                                const wUsers = loadUsers();
                                const wRec = wUsers[latestUser.phone] || Object.values(wUsers).find(u => u && u.phone === latestUser.phone);
                                if (wRec) {
                                    wRec.webUploads = (wRec.webUploads || 0) + 1;
                                    saveUsers(wUsers);
                                }
                            }
                            recordUploadActivity({ phone: latestUser?.phone || userKey, source: isWebJob ? 'web' : 'whatsapp', mediaType: 'video', mode: targetMode, status: 'completed', note: `${sizeMB} MB` });

                            if (latestUser && latestUser.status === 'ACTIVE' && (!latestUser.refSentToExisting || !latestUser.refCode)) {
                                const refUsers = loadUsers();
                                const refUser = refUsers[latestUser.phone] || Object.values(refUsers).find(u => u && u.phone === latestUser.phone);
                                if (refUser && (!refUser.refSentToExisting || !refUser.refCode)) {
                                    if (!refUser.refCode) refUser.refCode = generateReferralCode(refUser.name, refUsers);
                                    refUser.refSentToExisting = true;
                                    saveUsers(refUsers);

                                    await sendHumanReply(currentSock || sendSock, remoteJid, {
                                        text:
                                            `✓ *KOD REFERRAL PERIBADI ANDA: ${refUser.refCode}*\n\n` +
                                            `Sebagai ahli active ${BOT_NAME}, ajak 3 rakan anda melanggan menggunakan kod *${refUser.refCode}* untuk menerima 1 bulan (30 hari) langganan tambahan secara percuma.`
                                    });
                                }
                            }

                            console.log(`[Selesai] Video ${targetMode} berjaya dihantar ke ${remoteJid}.`);
                        } finally {
                            if (isWebJob && job.localFilePath && fs.existsSync(job.localFilePath)) { try { fs.unlinkSync(job.localFilePath); } catch {} }
                            for (const p of generatedParts) {
                                if (p && fs.existsSync(p)) { try { fs.unlinkSync(p); } catch {} }
                            }
                            if (fs.existsSync(inputPath)) { try { fs.unlinkSync(inputPath); } catch {} }
                            if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
                            if (typeof finalPhotoPath === 'string' && finalPhotoPath !== outputPath && fs.existsSync(finalPhotoPath)) {
                                try { fs.unlinkSync(finalPhotoPath); } catch {}
                            }
                            if (global.gc) {
                                try {
                                    global.gc();
                                    const mem = process.memoryUsage();
                                    console.log(`[GC Video Selesai] RAM aktif: ${(mem.rss / 1024 / 1024).toFixed(1)} MB`);
                                } catch {}
                            }
                        }
                    }
                }, 420000, isJobSuperAdmin);
            } catch (jobErr) {
                console.error(`[Ralat Pemprosesan ${mediaType === 'photo' ? 'Imej' : 'Video'}]`, jobErr);
                recordUploadActivity({ phone: latestUser?.phone || userKey, source: isWebJob ? 'web' : 'whatsapp', mediaType, mode: job.mode || 'WA', status: 'failed', note: jobErr.message });
                try {
                    if (currentSock || job.sock) {
                        const isBadDecrypt = /bad decrypt/i.test(String(jobErr?.message || ''));
                        const errReplyText = isBadDecrypt
                            ? `⚠️ Sesi penyulitan WhatsApp baru sahaja disegarkan. Sila hantar semula ${mediaType === 'photo' ? 'gambar' : 'video'} anda sekali lagi.`
                            : (mediaType === 'photo'
                                ? `Ralat: Proses penambahbaikan foto gagal dilaksanakan. (${jobErr.message})`
                                : (jobErr.message === USER_FRIENDLY_VIDEO_ERROR
                                    ? USER_FRIENDLY_VIDEO_ERROR
                                    : `Ralat: Proses pengoptimuman video gagal dilaksanakan. (${jobErr.message})`));
                        await sendHumanReply(currentSock || job.sock, remoteJid, {
                            text: errReplyText
                        }, quoteOpts);
                    }
                } catch {}
            }

            if (!isJobSuperAdmin && userState.readyQueue.length > 0) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
    } finally {
        userState.isProcessing = false;
        userState.activeBatchMode = null;
        userState.queueWarned = false;
        userState.quotaWarned = false;
        userState.batchPromptSent = false;
    }
}

function parseProbeFrameRate(rateStr) {
    if (!rateStr || typeof rateStr !== 'string') return 0;
    const parts = rateStr.split('/');
    if (parts.length === 2) {
        const num = parseFloat(parts[0]);
        const den = parseFloat(parts[1]);
        if (!isNaN(num) && !isNaN(den) && den > 0) {
            const val = num / den;
            if (val > 0 && val <= 240) return val;
        }
        return 0;
    }
    const parsed = parseFloat(rateStr);
    return (!isNaN(parsed) && parsed > 0 && parsed <= 240) ? parsed : 0;
}

function resolveTargetFps(videoStreamOrProbe, durationSec = 0) {
    const isObj = videoStreamOrProbe && typeof videoStreamOrProbe === 'object';
    const vStream = isObj ? (videoStreamOrProbe.videoStream || videoStreamOrProbe) : {};
    const dur = Number(durationSec || (isObj ? videoStreamOrProbe.duration : 0) || 0);

    const rawAvg = String(vStream?.avg_frame_rate || (isObj ? videoStreamOrProbe.rawAvgFrameRate : '') || '').trim();
    const rawR = String(vStream?.r_frame_rate || (isObj ? videoStreamOrProbe.rawRFrameRate : '') || '').trim();
    const nbFrames = Number(vStream?.nb_frames || (isObj ? videoStreamOrProbe.nbFrames : 0) || 0);

    let avgFps = parseProbeFrameRate(rawAvg);
    if (!avgFps && nbFrames > 0 && dur > 0) {
        const calcFps = nbFrames / dur;
        if (calcFps > 0 && calcFps <= 240) avgFps = calcFps;
    }
    const rFps = parseProbeFrameRate(rawR) || Number(isObj ? videoStreamOrProbe.rFps : 0) || 0;
    if (!avgFps) {
        avgFps = Number(isObj ? (videoStreamOrProbe.avgFps || videoStreamOrProbe.fps) : videoStreamOrProbe) || rFps || 30;
    }

    const safeAvg = (avgFps > 0 && avgFps <= 240) ? avgFps : 30;
    const safeR = (rFps > 0 && rFps <= 240) ? rFps : 0;
    const peakFps = Math.max(safeAvg, safeR) || safeAvg;

    const rawHas1001Denom = rawAvg.endsWith('/1001') || rawR.endsWith('/1001');
    const isNtsc5994 = rawHas1001Denom || (safeAvg >= 59.85 && safeAvg < 59.965);
    const isNtsc2997 = rawHas1001Denom || (safeAvg >= 29.90 && safeAvg < 29.985);
    const isNtsc23976 = rawHas1001Denom || (safeAvg >= 23.90 && safeAvg < 23.988);

    if (peakFps >= 57) {
        const fpsStr = isNtsc5994 ? '60000/1001' : '60';
        const numericFps = isNtsc5994 ? 59.94 : 60;
        return { peakFps, avgFps: safeAvg, rFps: safeR, fpsStr, exactFpsStr: fpsStr, numericFps, targetFps: 60, gop: 60, keyintMin: 30, isHighFps: true, h264Level: '4.2' };
    }
    if (peakFps >= 46 && peakFps < 57) {
        return { peakFps, avgFps: safeAvg, rFps: safeR, fpsStr: '50', exactFpsStr: '50', numericFps: 50, targetFps: 50, gop: 50, keyintMin: 25, isHighFps: true, h264Level: '4.2' };
    }
    if (peakFps >= 27) {
        const fpsStr = isNtsc2997 ? '30000/1001' : '30';
        const numericFps = isNtsc2997 ? 29.97 : 30;
        return { peakFps, avgFps: safeAvg, rFps: safeR, fpsStr, exactFpsStr: fpsStr, numericFps, targetFps: 30, gop: 30, keyintMin: 15, isHighFps: false, h264Level: '4.1' };
    }
    if (peakFps >= 24.5) {
        return { peakFps, avgFps: safeAvg, rFps: safeR, fpsStr: '25', exactFpsStr: '25', numericFps: 25, targetFps: 25, gop: 25, keyintMin: 13, isHighFps: false, h264Level: '4.1' };
    }
    const fpsStr = isNtsc23976 ? '24000/1001' : '24';
    const numericFps = isNtsc23976 ? 23.976 : 24;
    return { peakFps, avgFps: safeAvg, rFps: safeR, fpsStr, exactFpsStr: fpsStr, numericFps, targetFps: 24, gop: 24, keyintMin: 12, isHighFps: false, h264Level: '4.1' };
}

function resolveNativeCadence(srcFpsOrProbe, durationSec = 0) {
    return resolveTargetFps(srcFpsOrProbe, durationSec);
}

function getTikTokEncodeSpec(sourceFpsOrProbe, durationSec = 0) {
    const { fpsStr, exactFpsStr, numericFps, targetFps, gop, isHighFps, h264Level } = resolveTargetFps(sourceFpsOrProbe, durationSec);
    if (isHighFps) {
        return {
            fpsStr,
            exactFpsStr,
            numericFps,
            targetFps,
            gop,
            isHighFps,
            h264Level,
            targetBitrate: '15000k',
            minRate: '14000k',
            maxRate: '16000k',
            bufSize: '16000k'
        };
    }
    return {
        fpsStr,
        exactFpsStr,
        numericFps,
        targetFps,
        gop,
        isHighFps,
        h264Level,
        targetBitrate: '13000k',
        minRate: '12000k',
        maxRate: '14000k',
        bufSize: '14000k'
    };
}

async function probeVideo(filePath, binPath) {
    return new Promise((resolve) => {
        const args = [
            '-v', 'error',
            '-show_format',
            '-show_streams',
            '-show_frames',
            '-read_intervals', '%+#1',
            '-of', 'json',
            filePath
        ];

        execFile(binPath, args, { timeout: 120000, maxBuffer: 1024 * 1024 * 10 }, (err, stdout) => {
            let duration = 30;
            let fps = 30;
            let avgFps = 0;
            let rFps = 0;
            let rawAvgFrameRate = '';
            let rawRFrameRate = '';
            let nbFrames = 0;
            let videoStreamMeta = null;
            let isHDR = false;
            let hasDoviSideData = false;
            let is10BitOrProRes = false;
            let width = 1080;
            let height = 1920;
            let bitRateBps = 0;
            let colorTransfer = '';
            let colorPrimaries = '';
            let colorSpace = '';
            let videoStreamIndex = 0;
            let videoCodec = '';
            let pixFmt = '';
            let hasAudio = false;
            let audioStreamIndex = null;
            let audioCodec = '';
            let audioChannels = 0;
            let audioSampleRate = 0;
            let videoStartTime = 0;
            let audioStartTime = 0;
            let isUltraWide = false;

            if (!err && stdout) {
                try {
                    const info = JSON.parse(stdout);
                    const streams = Array.isArray(info.streams) ? info.streams : [];
                    const frames = Array.isArray(info.frames) ? info.frames : [];

                    // Pilih stream video sebenar (abaikan thumbnail mjpeg/png)
                    const vStream = streams.find(s => {
                        if (s.codec_type !== 'video') return false;
                        const cname = String(s.codec_name || '').toLowerCase();
                        return cname !== 'mjpeg' && cname !== 'png';
                    }) || streams.find(s => s.codec_type === 'video') || streams[0];

                    const tagsJoined = (
                        JSON.stringify(info.format?.tags || {}) + ' ' +
                        JSON.stringify(vStream?.tags || {})
                    ).toLowerCase();
                    if (/ultra[\s_-]?wide|0\.5x|13\s?mm|14\s?mm|ultrawide/i.test(tagsJoined)) {
                        isUltraWide = true;
                    }

                    if (vStream && vStream.index !== undefined && vStream.index !== null && !isNaN(Number(vStream.index))) {
                        videoStreamIndex = Number(vStream.index);
                    }
                    videoCodec = String(vStream?.codec_name || '').toLowerCase();
                    pixFmt = String(vStream?.pix_fmt || '').toLowerCase();

                    // Pilih audio stream pertama yang boleh dinyahkod (elak Apple apac/none/tmcd/mebx)
                    const audioStreams = streams.filter(s => s.codec_type === 'audio');
                    const excludedAudioCodecs = new Set(['none', 'apac', 'tmcd', 'mebx', 'unknown']);
                    const decodableAudioStreams = audioStreams.filter(s => {
                        const cname = String(s.codec_name || '').toLowerCase();
                        return cname && !excludedAudioCodecs.has(cname);
                    });
                    const audioPreferredOrder = ['aac', 'pcm_s16le', 'pcm_s24le', 'mp3', 'opus'];
                    const aStream = decodableAudioStreams.find(s => String(s.codec_name || '').toLowerCase() === 'aac')
                        || decodableAudioStreams.find(s => audioPreferredOrder.includes(String(s.codec_name || '').toLowerCase()))
                        || decodableAudioStreams[0]
                        || null;

                    const rawDur = info.format?.duration || vStream?.duration;
                    const parsedDur = Number(rawDur);
                    if (!isNaN(parsedDur) && parsedDur > 0) {
                        duration = parsedDur;
                    }

                    const parsedW = parseInt(vStream?.width, 10);
                    const parsedH = parseInt(vStream?.height, 10);
                    if (!isNaN(parsedW) && parsedW > 0) width = parsedW;
                    if (!isNaN(parsedH) && parsedH > 0) height = parsedH;

                    const rawBr = vStream?.bit_rate || info.format?.bit_rate;
                    const parsedBr = parseInt(rawBr, 10);
                    if (!isNaN(parsedBr) && parsedBr > 0) bitRateBps = parsedBr;

                    const transfer = String(vStream?.color_transfer || '').toLowerCase();
                    const primaries = String(vStream?.color_primaries || '').toLowerCase();
                    const space = String(vStream?.color_space || '').toLowerCase();
                    const range = String(vStream?.color_range || '').toLowerCase();
                    colorTransfer = transfer;
                    colorPrimaries = primaries;
                    colorSpace = space;

                    rawAvgFrameRate = String(vStream?.avg_frame_rate || '');
                    rawRFrameRate = String(vStream?.r_frame_rate || '');
                    nbFrames = Number(vStream?.nb_frames || 0);
                    videoStreamMeta = vStream ? {
                        index: videoStreamIndex,
                        codec_name: videoCodec,
                        pix_fmt: pixFmt,
                        color_space: space,
                        color_primaries: primaries,
                        color_transfer: transfer,
                        color_range: range,
                        avg_frame_rate: rawAvgFrameRate,
                        r_frame_rate: rawRFrameRate,
                        nb_frames: vStream.nb_frames,
                        start_time: vStream.start_time
                    } : null;

                    avgFps = parseProbeFrameRate(rawAvgFrameRate);
                    rFps = parseProbeFrameRate(rawRFrameRate);
                    if (!avgFps && nbFrames > 0 && duration > 0) {
                        const calc = nbFrames / duration;
                        if (calc > 0 && calc <= 240) avgFps = calc;
                    }
                    fps = avgFps || rFps || 30;

                    const firstVideoFrame = frames.find(f => f.media_type === 'video' || Number(f.stream_index) === videoStreamIndex);
                    const sideDataStr = (
                        JSON.stringify(vStream?.side_data_list || '') +
                        JSON.stringify(firstVideoFrame?.side_data_list || '')
                    ).toLowerCase();

                    hasDoviSideData = sideDataStr.includes('dolby') || sideDataStr.includes('dovi');
                    if (videoStreamMeta) {
                        videoStreamMeta.width = width;
                        videoStreamMeta.height = height;
                        videoStreamMeta.hasDoviSideData = hasDoviSideData;
                    }

                    if (
                        transfer === 'arib-std-b67' ||
                        transfer === 'smpte2084' ||
                        transfer.includes('smpte2084') ||
                        transfer.includes('arib-std-b67') ||
                        hasDoviSideData
                    ) {
                        isHDR = true;
                    }

                    if (pixFmt.includes('10') || pixFmt.includes('422') || videoCodec === 'prores') {
                        is10BitOrProRes = true;
                    }

                    const parsedVStart = Number(vStream?.start_time);
                    if (!isNaN(parsedVStart)) videoStartTime = parsedVStart;

                    if (aStream && aStream.index !== undefined && aStream.index !== null && !isNaN(Number(aStream.index))) {
                        hasAudio = true;
                        audioStreamIndex = Number(aStream.index);
                        audioCodec = String(aStream.codec_name || '').toLowerCase();
                        audioChannels = Number(aStream.channels || 0);
                        audioSampleRate = Number(aStream.sample_rate || 0);
                        const parsedAStart = Number(aStream.start_time);
                        if (!isNaN(parsedAStart)) audioStartTime = parsedAStart;
                    }
                } catch (e) {
                    console.error('[Ralat Parse FFprobe]:', e);
                }
            }
            const shortSide = Math.min(width, height);
            const longSide = Math.max(width, height);
            const srcBitrateKbps = Math.round((bitRateBps || 0) / 1000);
            const isHighGrainBitrate = (shortSide >= 2000 && srcBitrateKbps > 38000) || (shortSide < 2000 && srcBitrateKbps > 16000);
            const isPreCompressed = (shortSide < 1000 || (bitRateBps > 0 && bitRateBps < 2500000));
            const isWaPreCompressed = (shortSide < 700 || (bitRateBps > 0 && bitRateBps < 1600000));
            const canCopyWaAudio = !!(
                hasAudio &&
                audioCodec === 'aac' &&
                audioChannels === 2 &&
                (audioSampleRate === 44100 || audioSampleRate === 48000)
            );
            resolve({
                duration,
                fps,
                avgFps: avgFps || fps,
                rFps: rFps || fps,
                rawAvgFrameRate,
                rawRFrameRate,
                nbFrames,
                videoStream: videoStreamMeta,
                isHDR,
                hasDoviSideData,
                is10BitOrProRes,
                isUltraWide,
                srcBitrateKbps,
                isHighGrainBitrate,
                colorTransfer,
                colorPrimaries,
                colorSpace,
                colorRange: String(videoStreamMeta?.color_range || '').toLowerCase(),
                videoStreamIndex,
                videoCodec,
                pixFmt,
                width,
                height,
                shortSide,
                longSide,
                bitRateBps,
                isPreCompressed,
                isWaPreCompressed,
                hasAudio,
                audioStreamIndex,
                audioCodec,
                audioChannels,
                audioSampleRate,
                videoStartTime,
                audioStartTime,
                canCopyWaAudio
            });
        });
    });
}

function getWaBaseSpec(probeOrFps) {
    const isObj = probeOrFps && typeof probeOrFps === 'object';
    const numFps = Number(isObj ? probeOrFps.fps : probeOrFps) || 30;
    const shortSide = isObj
        ? Number(probeOrFps.shortSide || Math.min(probeOrFps.width || 1080, probeOrFps.height || 1920))
        : 1080;
    const isProRes = isObj && (probeOrFps.videoCodec === 'prores' || probeOrFps.is10BitOrProRes);
    const is4K = shortSide >= 2000;
    const targetShortSide = is4K ? 2160 : 1080;
    const resLabel = is4K ? '4K' : '1080p';
    const { targetFps, fpsFilter, h264Level: nativeLevel } = resolveNativeCadence(isObj ? probeOrFps : numFps);
    const is60Fps = targetFps === 60;

    if (is4K && is60Fps) {
        return {
            is4K,
            resLabel,
            targetShortSide,
            is60Fps,
            targetFps,
            fpsFilter,
            crfVal: '20',
            baseMaxKbps: 7500,
            minFloorKbps: 4500,
            maxRate: '7500k',
            bufSize: '15000k',
            h264Level: '5.2',
            preset: 'faster',
            splitSegmentSec: 29.5
        };
    }
    if (is4K && !is60Fps) {
        return {
            is4K,
            resLabel,
            targetShortSide,
            is60Fps,
            targetFps,
            fpsFilter,
            crfVal: '20',
            baseMaxKbps: 6000,
            minFloorKbps: 3800,
            maxRate: '6000k',
            bufSize: '12000k',
            h264Level: '5.1',
            preset: 'faster',
            splitSegmentSec: 38.0
        };
    }

    const baseMaxKbps = is60Fps ? 4200 : 3200;
    const minFloorKbps = is60Fps ? 2600 : 2000;
    return {
        is4K,
        resLabel,
        targetShortSide,
        is60Fps,
        targetFps,
        fpsFilter,
        crfVal: '20',
        baseMaxKbps,
        minFloorKbps,
        maxRate: `${baseMaxKbps}k`,
        bufSize: `${baseMaxKbps * 2}k`,
        h264Level: nativeLevel,
        preset: isProRes ? 'faster' : 'fast',
        splitSegmentSec: 59.5
    };
}

function buildPureStatusX264Params(isHighFps = false, targetVideoKbps = 6000, segDurationSec = 30) {
    const deblockVal = Number(targetVideoKbps || 0) < 4000 ? '0,0' : '-1,-1';
    const useZeroReorder = Boolean(isHighFps || Number(segDurationSec || 0) <= 30 || Number(targetVideoKbps || 0) >= 4800);
    if (useZeroReorder) {
        return `me=umh:subme=7:merange=32:trellis=1:bf=0:ref=2:weightp=1:rc-lookahead=32:aud=1:ipratio=1.25:vbv-init=0.75:aq-mode=3:aq-strength=0.80:psy-rd=1.10,0.00:qcomp=0.72:qpmin=16:deblock=${deblockVal}:chroma_qp_offset=-3:nr=0:open-gop=0`;
    }
    return `me=umh:subme=7:merange=32:trellis=1:bf=2:b-pyramid=none:b-adapt=1:ref=2:weightp=1:rc-lookahead=32:aud=1:ipratio=1.25:vbv-init=0.75:aq-mode=3:aq-strength=0.80:psy-rd=1.10,0.00:qcomp=0.72:qpmin=16:deblock=${deblockVal}:chroma_qp_offset=-3:nr=0:open-gop=0`;
}
function getSourceShortSide(probeInfo) {
    return Number(probeInfo?.shortSide || Math.min(probeInfo?.width || 1080, probeInfo?.height || 1920));
}
function getSourceLongSide(probeInfo) {
    return Number(probeInfo?.longSide || Math.max(probeInfo?.width || 1080, probeInfo?.height || 1920));
}
const PURE_STATUS_SPLINE_SCALE = "scale='if(gt(iw,ih),-2,trunc(min(1080,iw)/2)*2)':'if(gt(iw,ih),trunc(min(1080,ih)/2)*2,-2)':flags=spline+accurate_rnd+full_chroma_int+full_chroma_inp";
const IGH_DELIVERY_CAPTION = '✨ *Siap IGH (Story & Highlights HD)!* Simpan fail Document ini ke *Gallery / Photos* dahulu sebelum muat naik ke IG Story.';
const USER_FRIENDLY_VIDEO_ERROR = '⚠️ Maaf, fail video ini tidak dapat dibaca atau rosak. Sila pastikan anda menghantar fail asal video daripada iPhone sebagai *Document* dan cuba semula.';

function createPassLogPrefix(tag = 'vbr') {
    const uniq = `${Date.now()}_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
    return path.join(TEMP_DIR, `passlog_${tag}_${uniq}`);
}

function cleanupPassLogFiles(passLogPrefix) {
    if (!passLogPrefix) return;
    try {
        const dir = path.dirname(passLogPrefix);
        const base = path.basename(passLogPrefix);
        const knownFiles = [
            `${passLogPrefix}-0.log`,
            `${passLogPrefix}-0.log.mbtree`,
            `${passLogPrefix}-0.log.temp`,
            `${passLogPrefix}-0.log.mbtree.temp`,
            `${passLogPrefix}_x265.log`,
            `${passLogPrefix}_x265.log.cutree`,
            `${passLogPrefix}_x265.log.temp`,
            `${passLogPrefix}_x265.log.cutree.temp`
        ];
        for (const f of knownFiles) {
            try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {}
        }
        if (fs.existsSync(dir)) {
            for (const entry of fs.readdirSync(dir)) {
                if (entry.startsWith(base)) {
                    try { fs.unlinkSync(path.join(dir, entry)); } catch {}
                }
            }
        }
    } catch {}
}

function analyzeVideoColor(videoStream, srcShortSide = 1080, isHdr = false) {
    const srcSpace = String(videoStream?.color_space || videoStream?.colorSpace || '').toLowerCase();
    const srcPrimaries = String(videoStream?.color_primaries || videoStream?.colorPrimaries || '').toLowerCase();
    const srcTransfer = String(videoStream?.color_transfer || videoStream?.colorTransfer || '').toLowerCase();
    const srcRangeRaw = String(videoStream?.color_range || videoStream?.colorRange || '').toLowerCase();
    const srcPixFmt = String(videoStream?.pix_fmt || videoStream?.pixFmt || '').toLowerCase();

    const isFullRange = srcRangeRaw === 'pc' || srcRangeRaw === 'jpeg' || srcPixFmt.startsWith('yuvj');
    const scaleInRange = isFullRange ? 'full' : 'tv';
    const zscaleInRange = isFullRange ? 'full' : 'limited';
    const isBt601 = srcSpace === 'smpte170m' || srcSpace === 'bt470bg' || (!srcSpace && srcShortSide < 720);
    const isBt2020Sdr = !isHdr && (srcSpace.startsWith('bt2020') || srcPrimaries === 'bt2020');
    const isDisplayP3Sdr = !isHdr && !isBt2020Sdr && srcPrimaries === 'smpte432';
    const scaleInMatrix = isBt601 ? 'bt601' : (isBt2020Sdr ? 'bt2020' : 'bt709');
    const hasZscale = checkZscaleSupport();
    const colorBranch = isHdr
        ? (hasZscale ? 'hdr-zscale-hable' : 'hdr-colorspace-fallback')
        : (isBt2020Sdr
            ? (hasZscale ? 'bt2020-sdr-zscale' : 'bt2020-sdr-scale')
            : (isDisplayP3Sdr
                ? (hasZscale ? 'display-p3-sdr-zscale' : 'display-p3-sdr-scale')
                : 'sdr-scale'));

    return {
        srcSpace,
        srcPrimaries,
        srcTransfer,
        srcRangeRaw,
        srcPixFmt,
        isFullRange,
        scaleInRange,
        zscaleInRange,
        isBt601,
        isBt2020Sdr,
        isDisplayP3Sdr,
        scaleInMatrix,
        colorBranch
    };
}

function buildColorAndScaleFilter(videoStream, targetShortSide = 1080, srcShortSide = 1080, isHdr = false, binPath = null) {
    const c = analyzeVideoColor(videoStream, srcShortSide, isHdr);
    const hasZscale = checkZscaleSupport(binPath);
    const shortCap = Number(targetShortSide || 1080);
    const srcW = Number(videoStream?.width || 0);
    const srcH = Number(videoStream?.height || 0);
    const hasKnownEvenDims = srcW > 0 && srcH > 0 && (srcW % 2 === 0) && (srcH % 2 === 0);
    const scaleExpr = `scale='if(gt(iw,ih),-2,trunc(min(${shortCap},iw)/2)*2)':'if(gt(iw,ih),trunc(min(${shortCap},ih)/2)*2,-2)':flags=spline+accurate_rnd+full_chroma_int+full_chroma_inp`;
    const postZscaleScale = srcShortSide > shortCap
        ? `${scaleExpr}:in_color_matrix=bt709:out_color_matrix=bt709:in_range=tv:out_range=tv,setsar=1`
        : (hasKnownEvenDims
            ? 'setsar=1'
            : `scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=spline+accurate_rnd+full_chroma_int+full_chroma_inp:in_color_matrix=bt709:out_color_matrix=bt709:in_range=tv:out_range=tv,setsar=1`);

    if (isHdr) {
        if (hasZscale) {
            const hdrTin = c.srcTransfer === 'smpte2084' ? 'smpte2084' : 'arib-std-b67';
            const hdrMin = c.srcSpace === 'bt2020c' ? 'bt2020c' : 'bt2020nc';
            const hdrPin = 'bt2020';
            return (
                `zscale=min=${hdrMin}:pin=${hdrPin}:tin=${hdrTin}:rin=${c.zscaleInRange},` +
                `zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,` +
                `tonemap=tonemap=hable:desat=2,zscale=t=bt709:m=bt709:r=limited:dither=error_diffusion,` +
                postZscaleScale
            );
        }
        console.warn('[COLOR-WARN] zscale missing in FFmpeg build; HDR tone-map skipped');
        return (
            `colorspace=all=bt709:iall=bt2020:fast=1,` +
            postZscaleScale
        );
    }

    if (c.isBt2020Sdr) {
        const bt2020Min = c.srcSpace === 'bt2020c' ? 'bt2020c' : 'bt2020nc';
        const bt2020Tin = c.srcTransfer === 'iec61966-2-1' ? 'iec61966-2-1' : 'bt709';
        if (hasZscale) {
            return (
                `zscale=pin=bt2020:min=${bt2020Min}:tin=${bt2020Tin}:rin=${c.zscaleInRange}:p=bt709:m=bt709:t=bt709:r=limited:dither=error_diffusion,` +
                postZscaleScale
            );
        }
        console.warn('[COLOR-WARN] zscale missing in FFmpeg build; BT.2020 SDR zscale skipped');
        return `${scaleExpr}:in_color_matrix=bt2020:out_color_matrix=bt709:in_range=${c.scaleInRange}:out_range=tv,setsar=1`;
    }

    if (c.isDisplayP3Sdr) {
        if (hasZscale) {
            const p3Min = c.isBt601 ? 'smpte170m' : 'bt709';
            const p3Tin = (c.srcTransfer === 'iec61966-2-1' || c.srcTransfer === 'srgb') ? 'iec61966-2-1' : 'bt709';
            return (
                `zscale=pin=smpte432:min=${p3Min}:tin=${p3Tin}:rin=${c.zscaleInRange}:p=bt709:m=bt709:t=bt709:r=limited:dither=error_diffusion,` +
                postZscaleScale
            );
        }
        return `${scaleExpr}:in_color_matrix=${c.scaleInMatrix}:out_color_matrix=bt709:in_range=${c.scaleInRange}:out_range=tv,setsar=1`;
    }

    return `${scaleExpr}:in_color_matrix=${c.scaleInMatrix}:out_color_matrix=bt709:in_range=${c.scaleInRange}:out_range=tv,setsar=1`;
}

function logEncodeStats({ mode, usedPath, probeInfo, inputPath, outputPath, peakFps, isHighFps = false, targetVideoKbps, maxKbps, fpsStr, segDurationSec }) {
    try {
        const width = Number(probeInfo?.width || 0);
        const height = Number(probeInfo?.height || 0);
        const srcShortSide = getSourceShortSide(probeInfo);
        const isHDR = !!probeInfo?.isHDR;
        const c = analyzeVideoColor(probeInfo?.videoStream || probeInfo, srcShortSide, isHDR);
        const inputBytes = (inputPath && fs.existsSync(inputPath)) ? fs.statSync(inputPath).size : 0;
        const outBytes = (outputPath && fs.existsSync(outputPath)) ? fs.statSync(outputPath).size : 0;
        const safePeak = Number(peakFps || 0);
        const safeDur = Math.max(Number(segDurationSec || 0), 0);
        const useZeroReorder = Boolean(isHighFps || safePeak >= 46 || safeDur <= 30 || Number(targetVideoKbps || 0) >= 4800);
        const bfTag = usedPath === 'layer1-copy' ? 'copy' : (useZeroReorder ? '0' : '2');
        console.log(
            `[ENCODE-STATS] mode=${mode} path=${usedPath} src=${width}x${height}@${safePeak.toFixed(2)}fps(${(inputBytes / 1048576).toFixed(2)}MB) -> out=${(outBytes / 1048576).toFixed(2)}MB target=${targetVideoKbps}k/max=${maxKbps}k fps=${fpsStr} bf=${bfTag} color=${c.scaleInMatrix}/${c.srcPrimaries || 'auto'}/${c.srcTransfer || 'auto'}/${c.scaleInRange}->bt709/tv dur=${safeDur.toFixed(1)}s`
        );
        const deliveryTag = (mode === 'TT' || mode === 'TTHDR' || mode === 'IGH') ? 'document' : 'media-hd';
        console.log(
            `[COLOR-AUDIT] branch=${usedPath === 'layer1-copy' ? 'layer1-copy' : c.colorBranch} hasZscale=${FFMPEG_HAS_ZSCALE} src=${c.srcSpace || 'unset'}/${c.srcPrimaries || 'unset'}/${c.srcTransfer || 'unset'}/${c.srcRangeRaw || 'unset'}/${c.srcPixFmt || 'unset'} dovi=${!!probeInfo?.hasDoviSideData} fps=${safePeak.toFixed(2)}->${fpsStr} outBytes=${outBytes} delivery=${deliveryTag}`
        );
    } catch {}
}

function computeTwoPassVbrSpec(segDurationSec, isHighFps, hasAudio, isIgh = false, isSplit = false) {
    const dur = Math.max(Number(segDurationSec || 0), 1);
    const targetMegaBytes = isSplit
        ? 22.5
        : (dur <= 20 ? 15.8 : Math.min(25.0, 15.8 + ((dur - 20) / 40) * 9.2));
    const totalBudgetKbps = Math.floor((targetMegaBytes * 1024 * 8) / dur);
    const audioKbps = hasAudio ? 160 : 0;

    if (isIgh) {
        const targetVideoKbps = Math.max(1500, Math.min(4600, Math.floor((totalBudgetKbps - audioKbps) * 0.94)));
        const maxKbps = 5300;
        const bufsizeKbps = 10600;
        return { targetMegaBytes, totalBudgetKbps, targetVideoKbps, maxKbps, bufsizeKbps };
    }

    const targetVideoKbps = Math.max(4000, Math.min(isHighFps ? 11000 : 8800, Math.floor((totalBudgetKbps - audioKbps) * 0.94)));
    const maxKbps = Math.min(isHighFps ? 14500 : 11000, Math.round(targetVideoKbps * 1.35));
    const bufsizeKbps = Math.round(maxKbps * 1.8);
    return { targetMegaBytes, totalBudgetKbps, targetVideoKbps, maxKbps, bufsizeKbps };
}

function buildPureStatusFilterChain(binPath, isHDR, srcShortSide = 1080, probeInfo = null) {
    const videoStream = probeInfo?.videoStream || probeInfo || {};
    const colorScale = buildColorAndScaleFilter(videoStream, 1080, srcShortSide, isHDR, binPath);
    return `${colorScale},format=yuv420p,setpts=PTS-STARTPTS`;
}

function buildPureStatusFallbackVf(srcShortSide = 1080, probeInfo = null, binPath = ffmpegPath) {
    const videoStream = probeInfo?.videoStream || probeInfo || {};
    const isHDR = !!probeInfo?.isHDR;
    const colorScale = buildColorAndScaleFilter(videoStream, 1080, srcShortSide, isHDR, binPath);
    return `${colorScale},format=yuv420p,setpts=PTS-STARTPTS`;
}

function buildPureStatusPass1Args({ inputPath, videoStreamIndex, vfStr, fpsStr, gop, keyintMin, isHighFps, h264Level, targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, startSec = null, clipDur = null, segDurationSec = null }) {
    const effSegDur = Number(segDurationSec || clipDur || 30);
    const x264Params = buildPureStatusX264Params(isHighFps, targetVideoKbps, effSegDur);
    const effGop = Number(gop || (isHighFps ? 60 : 30));
    const effKeyintMin = Number(keyintMin || Math.round(effGop / 2));
    const effBufsize = bufsizeKbps || Math.round(maxKbps * 1.8);
    const a = [
        '-y',
        '-ignore_unknown',
        '-err_detect', 'ignore_err'
    ];
    if (startSec !== null && startSec !== undefined) {
        a.push('-ss', String(startSec));
    }
    a.push('-i', inputPath);
    if (clipDur !== null && clipDur !== undefined && Number(clipDur) > 0) {
        a.push('-t', String(clipDur));
    }
    a.push(
        '-map', `0:${videoStreamIndex}`,
        '-an',
        '-dn',
        '-sn',
        '-max_muxing_queue_size', '4096',
        '-vf', vfStr,
        '-fps_mode', 'cfr',
        '-r', String(fpsStr),
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-profile:v', 'high',
        '-level:v', h264Level || (isHighFps ? '4.2' : '4.1'),
        '-pix_fmt', 'yuv420p',
        '-b:v', `${targetVideoKbps}k`,
        '-maxrate', `${maxKbps}k`,
        '-bufsize', `${effBufsize}k`,
        '-g', String(effGop),
        '-keyint_min', String(effKeyintMin),
        '-sc_threshold', '40',
        '-x264-params', x264Params,
        '-pass', '1',
        '-passlogfile', passLogPrefix,
        '-threads', '0',
        '-f', 'null',
        '-'
    );
    return a;
}

function buildPureStatusPass2Args({ inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio, vfStr, fpsStr, gop, keyintMin, isHighFps, h264Level, targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, startSec = null, clipDur = null, segDurationSec = null }) {
    const effSegDur = Number(segDurationSec || clipDur || 30);
    const x264Params = buildPureStatusX264Params(isHighFps, targetVideoKbps, effSegDur);
    const effGop = Number(gop || (isHighFps ? 60 : 30));
    const effKeyintMin = Number(keyintMin || Math.round(effGop / 2));
    const effBufsize = bufsizeKbps || Math.round(maxKbps * 1.8);
    const a = [
        '-y',
        '-ignore_unknown',
        '-err_detect', 'ignore_err'
    ];
    if (startSec !== null && startSec !== undefined) {
        a.push('-ss', String(startSec));
    }
    a.push('-i', inputPath);
    if (clipDur !== null && clipDur !== undefined && Number(clipDur) > 0) {
        a.push('-t', String(clipDur));
    }
    a.push('-map', `0:${videoStreamIndex}`);
    if (hasAudio) {
        a.push('-map', `0:${audioStreamIndex}`);
    } else {
        a.push('-an');
    }
    a.push(
        '-dn',
        '-sn',
        '-map_metadata', '-1',
        '-map_chapters', '-1',
        '-max_muxing_queue_size', '4096',
        '-vf', vfStr,
        '-fps_mode', 'cfr',
        '-r', String(fpsStr),
        '-video_track_timescale', '120000',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-profile:v', 'high',
        '-level:v', h264Level || (isHighFps ? '4.2' : '4.1'),
        '-pix_fmt', 'yuv420p',
        '-b:v', `${targetVideoKbps}k`,
        '-maxrate', `${maxKbps}k`,
        '-bufsize', `${effBufsize}k`,
        '-g', String(effGop),
        '-keyint_min', String(effKeyintMin),
        '-sc_threshold', '40',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-color_range', 'tv',
        '-x264-params', x264Params,
        '-pass', '2',
        '-passlogfile', passLogPrefix
    );
    if (hasAudio) {
        a.push(
            '-af', 'aresample=48000:async=1:first_pts=0',
            '-c:a', 'aac',
            '-profile:a', 'aac_low',
            '-b:a', '160k',
            '-ac', '2',
            '-ar', '48000'
        );
    }
    a.push(
        '-max_interleave_delta', '0',
        '-muxdelay', '0',
        '-muxpreload', '0',
        '-brand', 'mp42',
        '-movflags', '+faststart+write_colr',
        '-threads', '0',
        outputPath
    );
    return a;
}

function buildPureStatusFallbackEncodeArgs({ inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio, vfStr, fpsStr, gop, keyintMin, isHighFps, h264Level, targetVideoKbps = null, maxKbps, bufsizeKbps, startSec = null, clipDur = null, segDurationSec = null }) {
    const effTargetKbps = targetVideoKbps || Math.round(Number(maxKbps || 6000) / 1.35);
    const effSegDur = Number(segDurationSec || clipDur || 30);
    const x264Params = buildPureStatusX264Params(isHighFps, effTargetKbps, effSegDur);
    const effGop = Number(gop || (isHighFps ? 60 : 30));
    const effKeyintMin = Number(keyintMin || Math.round(effGop / 2));
    const effBufsize = bufsizeKbps || Math.round(maxKbps * 1.8);
    const a = [
        '-y',
        '-ignore_unknown',
        '-err_detect', 'ignore_err'
    ];
    if (startSec !== null && startSec !== undefined) {
        a.push('-ss', String(startSec));
    }
    a.push('-i', inputPath);
    if (clipDur !== null && clipDur !== undefined && Number(clipDur) > 0) {
        a.push('-t', String(clipDur));
    }
    a.push('-map', `0:${videoStreamIndex}`);
    if (hasAudio) {
        a.push('-map', `0:${audioStreamIndex}`);
    } else {
        a.push('-an');
    }
    a.push(
        '-dn',
        '-sn',
        '-map_metadata', '-1',
        '-map_chapters', '-1',
        '-max_muxing_queue_size', '4096',
        '-vf', vfStr,
        '-fps_mode', 'cfr',
        '-r', String(fpsStr),
        '-video_track_timescale', '120000',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-profile:v', 'high',
        '-level:v', h264Level || (isHighFps ? '4.2' : '4.1'),
        '-pix_fmt', 'yuv420p',
        '-crf', '16',
        '-maxrate', `${maxKbps}k`,
        '-bufsize', `${effBufsize}k`,
        '-g', String(effGop),
        '-keyint_min', String(effKeyintMin),
        '-sc_threshold', '40',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-color_range', 'tv',
        '-x264-params', x264Params
    );
    if (hasAudio) {
        a.push(
            '-af', 'aresample=48000:async=1:first_pts=0',
            '-c:a', 'aac',
            '-profile:a', 'aac_low',
            '-b:a', '160k',
            '-ac', '2',
            '-ar', '48000'
        );
    }
    a.push(
        '-max_interleave_delta', '0',
        '-muxdelay', '0',
        '-muxpreload', '0',
        '-brand', 'mp42',
        '-movflags', '+faststart+write_colr',
        '-threads', '0',
        outputPath
    );
    return a;
}

function buildStrictRemuxArgs({ inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio }) {
    return [
        '-y',
        '-ignore_unknown',
        '-err_detect', 'ignore_err',
        '-i', inputPath,
        '-map', `0:${videoStreamIndex}`,
        ...(hasAudio ? ['-map', `0:${audioStreamIndex}`] : ['-an']),
        '-dn',
        '-sn',
        '-map_metadata', '-1',
        '-map_chapters', '-1',
        '-c', 'copy',
        '-brand', 'mp42',
        '-movflags', '+faststart+write_colr',
        outputPath
    ];
}

async function transcodeIghVideo(inputPath, outputPath, binPath, probeInfo, startSec = null, clipDur = null) {
    cleanupStaleTempMedia(15 * 60 * 1000);
    const durationSec = Number(probeInfo?.duration || 0);
    const srcShortSide = getSourceShortSide(probeInfo);
    const isHDR = !!probeInfo?.isHDR;
    const videoStreamIndex = (probeInfo?.videoStreamIndex !== undefined && probeInfo?.videoStreamIndex !== null && !isNaN(Number(probeInfo.videoStreamIndex)))
        ? Number(probeInfo.videoStreamIndex)
        : 0;
    const audioStreamIndex = (probeInfo?.audioStreamIndex !== undefined && probeInfo?.audioStreamIndex !== null && !isNaN(Number(probeInfo.audioStreamIndex)))
        ? Number(probeInfo.audioStreamIndex)
        : null;
    const hasAudio = !!(probeInfo?.hasAudio && audioStreamIndex !== null);

    const { peakFps, fpsStr, gop, keyintMin, isHighFps, h264Level } = resolveTargetFps(probeInfo, durationSec);
    const segDurationSec = Math.max(Number(clipDur || durationSec || 0), 1);
    const { targetVideoKbps, maxKbps, bufsizeKbps } = computeTwoPassVbrSpec(segDurationSec, isHighFps, hasAudio, true, false);
    const vfChain = buildPureStatusFilterChain(binPath, isHDR, srcShortSide, probeInfo);
    const fallbackVf = buildPureStatusFallbackVf(srcShortSide, probeInfo);
    const passLogPrefix = createPassLogPrefix('igh');

    const pass1Args = buildPureStatusPass1Args({
        inputPath, videoStreamIndex, vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, startSec, clipDur, segDurationSec
    });
    const pass2Args = buildPureStatusPass2Args({
        inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio,
        vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, startSec, clipDur, segDurationSec
    });
    const fallbackArgs = buildPureStatusFallbackEncodeArgs({
        inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio,
        vfStr: fallbackVf, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, startSec, clipDur, segDurationSec
    });

    const usedPath = await runFfmpegTwoPassWithFallback(binPath, pass1Args, pass2Args, fallbackArgs, outputPath, passLogPrefix, 360000, 'FFmpeg IGH');
    logEncodeStats({ mode: 'IGH', usedPath, probeInfo, inputPath, outputPath, peakFps, isHighFps, targetVideoKbps, maxKbps, fpsStr, segDurationSec });
}

async function enhanceIghPhoto(inputPath, outputPath, binPath) {
    return enhanceQhdPhoto(inputPath, outputPath, binPath, { allowPngDocument: true });
}

function canSmartZeroReencodeRemux(inputPath, probeInfo) {
    try {
        if (!inputPath || !fs.existsSync(inputPath) || !probeInfo) return false;
        const inputBytes = fs.statSync(inputPath).size;
        if (!inputBytes || inputBytes > Math.floor(15.8 * 1024 * 1024)) return false;

        const videoCodec = String(probeInfo.videoCodec || '').toLowerCase();
        const pixFmt = String(probeInfo.pixFmt || '').toLowerCase();
        const isHdr = !!probeInfo.isHDR;
        const srcShortSide = getSourceShortSide(probeInfo);
        const srcLongSide = getSourceLongSide(probeInfo);
        const colorInfo = analyzeVideoColor(probeInfo.videoStream || probeInfo, srcShortSide, isHdr);
        const dur = Number(probeInfo.duration || 0);
        const { peakFps, avgFps, rFps } = resolveTargetFps(probeInfo, dur);
        const effectiveBitrateKbps = Number(probeInfo.srcBitrateKbps || 0) || (dur > 0 ? Math.round((inputBytes * 8) / (dur * 1000)) : 999999);
        const hasAudio = !!probeInfo.hasAudio;
        const audioCodec = String(probeInfo.audioCodec || '').toLowerCase();
        const audioChannels = Number(probeInfo.audioChannels || 0);
        const audioSampleRate = Number(probeInfo.audioSampleRate || 0);
        const vStart = Number(probeInfo.videoStartTime || 0);
        const aStart = hasAudio ? Number(probeInfo.audioStartTime || 0) : 0;

        const isCleanAudio = !hasAudio || (
            audioCodec === 'aac' &&
            audioChannels > 0 &&
            audioChannels <= 2 &&
            audioSampleRate > 0 &&
            audioSampleRate <= 48000
        );

        return (
            videoCodec === 'h264' &&
            pixFmt === 'yuv420p' &&
            !isHdr &&
            !colorInfo.isFullRange &&
            !colorInfo.isBt601 &&
            !colorInfo.isBt2020Sdr &&
            !colorInfo.isDisplayP3Sdr &&
            srcShortSide > 0 &&
            srcShortSide <= 1080 &&
            srcLongSide > 0 &&
            srcLongSide <= 1920 &&
            effectiveBitrateKbps > 0 &&
            effectiveBitrateKbps <= 10500 &&
            avgFps > 0 &&
            rFps > 0 &&
            Math.abs(avgFps - rFps) <= 0.12 &&
            peakFps <= 65 &&
            Math.abs(vStart) <= 0.003 &&
            Math.abs(aStart) <= 0.003 &&
            Math.abs(vStart - aStart) <= 0.003 &&
            isCleanAudio
        );
    } catch {
        return false;
    }
}

function runFfmpegOnce(binPath, args, timeoutMs) {
    return new Promise((resolve, reject) => {
        const proc = spawn(binPath, args, { timeout: timeoutMs });
        let stderr = '';
        proc.stderr.on('data', (d) => {
            stderr += d.toString();
            if (stderr.length > 24000) stderr = stderr.slice(-16000);
        });
        proc.on('close', (code, signal) => {
            if (code === 0) {
                resolve();
            } else {
                const matchedLines = stderr
                    .split(/\r?\n/)
                    .filter(line => /error|invalid|no space|failed|unable/i.test(line))
                    .slice(-8)
                    .join(' | ');
                const tail = stderr.slice(-500);
                const detail = matchedLines ? `${matchedLines} || ${tail}` : tail;
                reject(new Error(`kod ${code ?? signal ?? 'unknown'}: ${detail}`));
            }
        });
        proc.on('error', reject);
    });
}

async function runFfmpegTwoPassWithFallback(binPath, pass1Args, pass2Args, fallbackArgs, outputPath, passLogPrefix, timeoutMs = 360000, label = 'FFmpeg') {
    try {
        await runFfmpegOnce(binPath, pass1Args, timeoutMs);
        await runFfmpegOnce(binPath, pass2Args, timeoutMs);
        if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
            return '2pass-vbr';
        }
        throw new Error('Fail output 2-pass tidak terhasil.');
    } catch (twoPassErr) {
        console.warn(`[${label} 2-Pass Gagal -> Cuba 1-Pass CRF 16 Safe-Mode Fallback]: ${twoPassErr.message}`);
        if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
        cleanupPassLogFiles(passLogPrefix);
        if (!fallbackArgs) {
            console.error(`[${label} Error]:`, twoPassErr.message);
            throw new Error(USER_FRIENDLY_VIDEO_ERROR);
        }
        try {
            await runFfmpegOnce(binPath, fallbackArgs, timeoutMs);
            if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
                console.log(`[${label} Safe-Mode 1-Pass CRF 16 Fallback Berjaya]`);
                return '1pass-crf16-fallback';
            }
            throw new Error('Fail output fallback tidak terhasil.');
        } catch (fallbackErr) {
            console.error(`[${label} Fallback Gagal]:`, fallbackErr.message);
            if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
            throw new Error(USER_FRIENDLY_VIDEO_ERROR);
        }
    } finally {
        cleanupPassLogFiles(passLogPrefix);
    }
}

async function runFfmpegWithIphoneFallback(binPath, primaryArgs, fallbackArgs, outputPath, timeoutMs = 360000, label = 'FFmpeg') {
    try {
        await runFfmpegOnce(binPath, primaryArgs, timeoutMs);
        if (fs.existsSync(outputPath)) return;
        throw new Error('Fail output tidak terhasil.');
    } catch (primaryErr) {
        console.warn(`[${label} Primary Gagal -> Cuba Safe-Mode Fallback]: ${primaryErr.message}`);
        if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
        if (!fallbackArgs) {
            console.error(`[${label} Error]:`, primaryErr.message);
            throw new Error(USER_FRIENDLY_VIDEO_ERROR);
        }
        try {
            await runFfmpegOnce(binPath, fallbackArgs, timeoutMs);
            if (fs.existsSync(outputPath)) {
                console.log(`[${label} Safe-Mode Fallback Berjaya]`);
                return;
            }
            throw new Error('Fail output fallback tidak terhasil.');
        } catch (fallbackErr) {
            console.error(`[${label} Fallback Gagal]:`, fallbackErr.message);
            if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
            throw new Error(USER_FRIENDLY_VIDEO_ERROR);
        }
    }
}

async function transcodeWaStatusVideo(inputPath, outputPath, binPath, probeInfo) {
    cleanupStaleTempMedia(15 * 60 * 1000);
    const durationSec = Number(probeInfo?.duration || 0);
    const srcShortSide = getSourceShortSide(probeInfo);
    const isHDR = !!probeInfo?.isHDR;
    const videoStreamIndex = (probeInfo?.videoStreamIndex !== undefined && probeInfo?.videoStreamIndex !== null && !isNaN(Number(probeInfo.videoStreamIndex)))
        ? Number(probeInfo.videoStreamIndex)
        : 0;
    const audioStreamIndex = (probeInfo?.audioStreamIndex !== undefined && probeInfo?.audioStreamIndex !== null && !isNaN(Number(probeInfo.audioStreamIndex)))
        ? Number(probeInfo.audioStreamIndex)
        : null;
    const hasAudio = !!(probeInfo?.hasAudio && audioStreamIndex !== null);

    const { peakFps, fpsStr, targetFps, gop, keyintMin, isHighFps, h264Level } = resolveTargetFps(probeInfo, durationSec);
    const segDurationSec = Math.max(durationSec, 1);
    const { targetVideoKbps, maxKbps, bufsizeKbps } = computeTwoPassVbrSpec(segDurationSec, isHighFps, hasAudio, false, false);

    // Layer 1: Strict Lossless Remux (-c copy) only for clean CFR <= 15.8 MB <= 10.5 Mbps 1080p H.264 SDR originals
    if (canSmartZeroReencodeRemux(inputPath, probeInfo)) {
        try {
            const remuxArgs = buildStrictRemuxArgs({ inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio });
            await runFfmpegOnce(binPath, remuxArgs, 120000);
            if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
                incrementStat('videosProcessed');
                logEncodeStats({ mode: 'WA', usedPath: 'layer1-copy', probeInfo, inputPath, outputPath, peakFps, targetVideoKbps, maxKbps, fpsStr, segDurationSec });
                return { is4K: false, resLabel: '1080p', targetFps, crfVal: 'copy', maxRate: 'copy', audioCopied: hasAudio, remuxed: true };
            }
        } catch (remuxErr) {
            console.warn(`[Layer 1 Remux WA Gagal -> Fallback 2-Pass VBR Master Encode]: ${remuxErr.message}`);
            if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
        }
    }

    // Layer 2: 2-Pass Constrained VBR Mastering (aq-mode=1 water sharpness, bf=2:b-pyramid=none, sc_threshold=40, Spline+CAS, exact CFR, 0.000s lock)
    const vfChain = buildPureStatusFilterChain(binPath, isHDR, srcShortSide, probeInfo);
    const fallbackVf = buildPureStatusFallbackVf(srcShortSide, probeInfo);
    const passLogPrefix = createPassLogPrefix('wa');

    const pass1Args = buildPureStatusPass1Args({
        inputPath, videoStreamIndex, vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, segDurationSec
    });
    const pass2Args = buildPureStatusPass2Args({
        inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio,
        vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, segDurationSec
    });
    const fallbackArgs = buildPureStatusFallbackEncodeArgs({
        inputPath, outputPath, videoStreamIndex, audioStreamIndex, hasAudio,
        vfStr: fallbackVf, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, segDurationSec
    });

    const usedPath = await runFfmpegTwoPassWithFallback(binPath, pass1Args, pass2Args, fallbackArgs, outputPath, passLogPrefix, 360000, 'FFmpeg WA');
    incrementStat('videosProcessed');
    logEncodeStats({ mode: 'WA', usedPath, probeInfo, inputPath, outputPath, peakFps, isHighFps, targetVideoKbps, maxKbps, fpsStr, segDurationSec });
    return { is4K: false, resLabel: '1080p', targetFps, crfVal: usedPath === '2pass-vbr' ? `2pass(${targetVideoKbps}k)` : '16', maxRate: `${maxKbps}k`, audioCopied: false };
}

async function transcodeWaSplitPart(inputPath, partPath, binPath, probeInfo, startSec, clipDur) {
    const durationSec = Number(probeInfo?.duration || 0);
    const srcShortSide = getSourceShortSide(probeInfo);
    const isHDR = !!probeInfo?.isHDR;
    const videoStreamIndex = (probeInfo?.videoStreamIndex !== undefined && probeInfo?.videoStreamIndex !== null && !isNaN(Number(probeInfo.videoStreamIndex)))
        ? Number(probeInfo.videoStreamIndex)
        : 0;
    const audioStreamIndex = (probeInfo?.audioStreamIndex !== undefined && probeInfo?.audioStreamIndex !== null && !isNaN(Number(probeInfo.audioStreamIndex)))
        ? Number(probeInfo.audioStreamIndex)
        : null;
    const hasAudio = !!(probeInfo?.hasAudio && audioStreamIndex !== null);

    const { peakFps, fpsStr, targetFps, gop, keyintMin, isHighFps, h264Level } = resolveTargetFps(probeInfo, durationSec);
    const segDurationSec = Math.max(Number(clipDur || 0), 1);
    const { targetVideoKbps, maxKbps, bufsizeKbps } = computeTwoPassVbrSpec(segDurationSec, isHighFps, hasAudio, false, true);
    const vfChain = buildPureStatusFilterChain(binPath, isHDR, srcShortSide, probeInfo);
    const fallbackVf = buildPureStatusFallbackVf(srcShortSide, probeInfo);
    const passLogPrefix = createPassLogPrefix('wasplit');

    const pass1Args = buildPureStatusPass1Args({
        inputPath, videoStreamIndex, vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, startSec, clipDur, segDurationSec
    });
    const pass2Args = buildPureStatusPass2Args({
        inputPath, outputPath: partPath, videoStreamIndex, audioStreamIndex, hasAudio,
        vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, startSec, clipDur, segDurationSec
    });
    const fallbackArgs = buildPureStatusFallbackEncodeArgs({
        inputPath, outputPath: partPath, videoStreamIndex, audioStreamIndex, hasAudio,
        vfStr: fallbackVf, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, startSec, clipDur, segDurationSec
    });

    const usedPath = await runFfmpegTwoPassWithFallback(binPath, pass1Args, pass2Args, fallbackArgs, partPath, passLogPrefix, 360000, 'FFmpeg WASPLIT');
    logEncodeStats({ mode: 'WASPLIT', usedPath, probeInfo, inputPath, outputPath: partPath, peakFps, isHighFps, targetVideoKbps, maxKbps, fpsStr, segDurationSec });
    return { is4K: false, resLabel: '1080p', targetFps, crfVal: usedPath === '2pass-vbr' ? `2pass(${targetVideoKbps}k)` : '16', maxRate: `${maxKbps}k` };
}

function cleanupStaleTempMedia(maxAgeMs = 15 * 60 * 1000) {
    const now = Date.now();
    const dirsToSweep = Array.from(new Set([
        TEMP_DIR,
        '/tmp',
        path.join(DATA_DIR, 'temp')
    ].filter(Boolean)));
    const mediaRe = /^(input_|raw_|WA_Status|TikTok_|tiktok_|status_clear_|passlog_)|\.(mp4|mov|m4v|mkv|avi|webm|3gp|jpg|jpeg|heic|heif|mbtree|cutree)$/i;

    for (const dir of dirsToSweep) {
        try {
            if (!fs.existsSync(dir)) continue;
            const entries = fs.readdirSync(dir);
            for (const name of entries) {
                if (!mediaRe.test(name)) continue;
                const fullPath = path.join(dir, name);
                try {
                    const st = fs.statSync(fullPath);
                    if (st.isFile() && (now - st.mtimeMs) > maxAgeMs) {
                        fs.unlinkSync(fullPath);
                    }
                } catch {}
            }
        } catch {}
    }
}

async function transcodeTikTokVideo(inputPath, outputPath, binPath, sourceFps, isHDR, maxDurationSec = 90, isPreCompressed = false, audioStreamIndex = null, probeInfo = null) {
    cleanupStaleTempMedia(15 * 60 * 1000);
    const durationSec = Number(probeInfo?.duration || 0);
    const srcShortSide = getSourceShortSide(probeInfo);
    const { peakFps, fpsStr, gop, keyintMin, isHighFps, h264Level } = resolveTargetFps(probeInfo || sourceFps, durationSec);
    const videoStreamIndex = (probeInfo?.videoStreamIndex !== undefined && probeInfo?.videoStreamIndex !== null && !isNaN(Number(probeInfo.videoStreamIndex)))
        ? Number(probeInfo.videoStreamIndex)
        : 0;
    const hasValidAudio = audioStreamIndex !== null && audioStreamIndex !== undefined && !isNaN(Number(audioStreamIndex));
    const effDur = (maxDurationSec > 0 && durationSec > 0) ? Math.min(durationSec, maxDurationSec) : Math.max(durationSec || 30, 1);
    const { targetVideoKbps, maxKbps, bufsizeKbps } = computeTwoPassVbrSpec(effDur, isHighFps, hasValidAudio, false, false);

    // Layer 1: Strict Lossless Remux (-c copy) only for clean CFR <= 15.8 MB <= 10.5 Mbps 1080p H.264 SDR originals
    if ((!maxDurationSec || (durationSec > 0 && durationSec <= maxDurationSec)) && canSmartZeroReencodeRemux(inputPath, probeInfo)) {
        try {
            const remuxArgs = buildStrictRemuxArgs({
                inputPath,
                outputPath,
                videoStreamIndex,
                audioStreamIndex: hasValidAudio ? Number(audioStreamIndex) : null,
                hasAudio: hasValidAudio
            });
            await runFfmpegOnce(binPath, remuxArgs, 120000);
            if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
                incrementStat('videosProcessed');
                logEncodeStats({ mode: 'TT', usedPath: 'layer1-copy', probeInfo, inputPath, outputPath, peakFps, targetVideoKbps, maxKbps, fpsStr, segDurationSec: effDur });
                return;
            }
        } catch (remuxErr) {
            console.warn(`[Layer 1 Remux TT Gagal -> Fallback 2-Pass VBR Master Encode]: ${remuxErr.message}`);
            if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
        }
    }

    const vfChain = buildPureStatusFilterChain(binPath, isHDR, srcShortSide, probeInfo);
    const fallbackVf = buildPureStatusFallbackVf(srcShortSide, probeInfo);
    const passLogPrefix = createPassLogPrefix('tt');
    const clipDur = maxDurationSec > 0 ? maxDurationSec : null;

    const pass1Args = buildPureStatusPass1Args({
        inputPath, videoStreamIndex, vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, clipDur, segDurationSec: effDur
    });
    const pass2Args = buildPureStatusPass2Args({
        inputPath, outputPath, videoStreamIndex,
        audioStreamIndex: hasValidAudio ? Number(audioStreamIndex) : null,
        hasAudio: hasValidAudio,
        vfStr: vfChain, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, passLogPrefix, clipDur, segDurationSec: effDur
    });
    const fallbackArgs = buildPureStatusFallbackEncodeArgs({
        inputPath, outputPath, videoStreamIndex,
        audioStreamIndex: hasValidAudio ? Number(audioStreamIndex) : null,
        hasAudio: hasValidAudio,
        vfStr: fallbackVf, fpsStr, gop, keyintMin, isHighFps, h264Level,
        targetVideoKbps, maxKbps, bufsizeKbps, clipDur, segDurationSec: effDur
    });

    const usedPath = await runFfmpegTwoPassWithFallback(binPath, pass1Args, pass2Args, fallbackArgs, outputPath, passLogPrefix, 360000, 'FFmpeg TikTok');
    incrementStat('videosProcessed');
    logEncodeStats({ mode: 'TT', usedPath, probeInfo, inputPath, outputPath, peakFps, isHighFps, targetVideoKbps, maxKbps, fpsStr, segDurationSec: effDur });
}

async function transcodeTikTokHdrVideo(inputPath, outputPath, binPath, sourceFps, sourceTransfer = '', maxDurationSec = 90, audioStreamIndex = null, probeInfo = null) {
    cleanupStaleTempMedia(15 * 60 * 1000);
    const durationSec = Number(probeInfo?.duration || 0);
    const srcShortSide = getSourceShortSide(probeInfo);
    const { peakFps, fpsStr, gop, keyintMin, isHighFps, h264Level } = resolveTargetFps(probeInfo || sourceFps, durationSec);
    const hasZscale = checkZscaleSupport(binPath);
    const cleanTransfer = String(sourceTransfer || '').toLowerCase();
    const isNativeHdr = (cleanTransfer === 'arib-std-b67' || cleanTransfer === 'smpte2084');
    const activeTransfer = isNativeHdr ? cleanTransfer : 'smpte2084';
    const videoStreamIndex = (probeInfo?.videoStreamIndex !== undefined && probeInfo?.videoStreamIndex !== null && !isNaN(Number(probeInfo.videoStreamIndex)))
        ? Number(probeInfo.videoStreamIndex)
        : 0;
    const hasValidAudio = audioStreamIndex !== null && audioStreamIndex !== undefined && !isNaN(Number(audioStreamIndex));

    const effDur = (maxDurationSec > 0 && durationSec > 0) ? Math.min(durationSec, maxDurationSec) : Math.max(durationSec || 30, 1);
    const { targetVideoKbps, maxKbps, bufsizeKbps } = computeTwoPassVbrSpec(effDur, isHighFps, hasValidAudio, false, false);

    const cHdr = analyzeVideoColor(probeInfo?.videoStream || probeInfo, srcShortSide, false);
    const filterParts = [
        `${PURE_STATUS_SPLINE_SCALE}:in_color_matrix=${cHdr.scaleInMatrix}:out_color_matrix=${isNativeHdr || !hasZscale ? cHdr.scaleInMatrix : 'bt709'}:in_range=${cHdr.scaleInRange}:out_range=tv`,
        'setsar=1'
    ];
    if (isNativeHdr || !hasZscale) {
        filterParts.push('format=yuv420p10le', 'setpts=PTS-STARTPTS');
    } else {
        filterParts.push(
            'zscale=tin=bt709:min=bt709:pin=bt709:rin=limited:t=smpte2084:m=bt2020nc:p=bt2020:r=limited:npl=300',
            'format=yuv420p10le',
            'setpts=PTS-STARTPTS'
        );
    }

    const vfChain = filterParts.join(',');
    const fallbackVf = `${PURE_STATUS_SPLINE_SCALE}:in_color_matrix=${cHdr.scaleInMatrix}:out_color_matrix=bt709:in_range=${cHdr.scaleInRange}:out_range=tv,setsar=1,format=yuv420p10le,setpts=PTS-STARTPTS`;
    const passLogPrefix = createPassLogPrefix('tthdr');
    const x265StatsPath = `${passLogPrefix}_x265.log`.replace(/\\/g, '/').replace(/:/g, '\\:');
    const hdrDeblock = targetVideoKbps < 4000 ? '0,0' : '-1,-1';
    const hdrZeroReorder = Boolean(isHighFps || effDur <= 30 || targetVideoKbps >= 4800);
    const baseX265Params = `sao=0:open-gop=0:bframes=${hdrZeroReorder ? 0 : 2}:b-pyramid=0:ref=2:rc-lookahead=32:aud=1:vbv-maxrate=${maxKbps}:vbv-bufsize=${bufsizeKbps}:vbv-init=0.75:aq-mode=3:aq-strength=0.80:qcomp=0.72:qpmin=16:deblock=${hdrDeblock}:psy-rd=1.10:psy-rdoq=1.00:rdoq-level=1:scenecut=40:keyint=${gop}:min-keyint=${keyintMin}:hdr-opt=1:repeat-headers=1:colorprim=bt2020:transfer=${activeTransfer}:colormatrix=bt2020nc:master-display=G(13250,34500)B(7500,3000)R(34000,16000)WP(15635,16450)L(10000000,1):max-cll=1000,400`;

    const buildPass1Args = () => {
        const a = [
            '-y',
            '-ignore_unknown',
            '-err_detect', 'ignore_err',
            '-i', inputPath
        ];
        if (maxDurationSec > 0) a.push('-t', String(maxDurationSec));
        a.push(
            '-map', `0:${videoStreamIndex}`,
            '-an',
            '-dn',
            '-sn',
            '-max_muxing_queue_size', '4096',
            '-vf', vfChain,
            '-fps_mode', 'cfr',
            '-r', String(fpsStr),
            '-c:v', 'libx265',
            '-preset', 'fast',
            '-level:v', h264Level,
            '-pix_fmt', 'yuv420p10le',
            '-b:v', `${targetVideoKbps}k`,
            '-maxrate', `${maxKbps}k`,
            '-bufsize', `${bufsizeKbps}k`,
            '-g', String(gop),
            '-keyint_min', String(keyintMin),
            '-sc_threshold', '40',
            '-x265-params', `${baseX265Params}:pass=1:stats=${x265StatsPath}`,
            '-threads', '0',
            '-f', 'null',
            '-'
        );
        return a;
    };

    const buildOutputArgs = (vfStr, isPass2) => {
        const a = [
            '-y',
            '-ignore_unknown',
            '-err_detect', 'ignore_err',
            '-i', inputPath
        ];
        if (maxDurationSec > 0) a.push('-t', String(maxDurationSec));
        a.push('-map', `0:${videoStreamIndex}`);
        if (hasValidAudio) {
            a.push('-map', `0:${Number(audioStreamIndex)}`);
        } else {
            a.push('-an');
        }
        a.push(
            '-dn',
            '-sn',
            '-map_metadata', '-1',
            '-map_chapters', '-1',
            '-max_muxing_queue_size', '4096',
            '-vf', vfStr,
            '-fps_mode', 'cfr',
            '-r', String(fpsStr),
            '-video_track_timescale', '120000',
            '-c:v', 'libx265',
            '-preset', 'medium',
            '-level:v', h264Level,
            '-pix_fmt', 'yuv420p10le',
            '-tag:v', 'hvc1',
            ...(isPass2 ? ['-b:v', `${targetVideoKbps}k`] : ['-crf', '16']),
            '-maxrate', `${maxKbps}k`,
            '-bufsize', `${bufsizeKbps}k`,
            '-g', String(gop),
            '-keyint_min', String(keyintMin),
            '-sc_threshold', '40',
            '-x265-params', isPass2 ? `${baseX265Params}:pass=2:stats=${x265StatsPath}` : baseX265Params,
            '-colorspace', 'bt2020nc',
            '-color_primaries', 'bt2020',
            '-color_trc', activeTransfer,
            '-color_range', 'tv'
        );
        if (hasValidAudio) {
            a.push(
                '-af', 'aresample=48000:async=1:first_pts=0',
                '-c:a', 'aac',
                '-profile:a', 'aac_low',
                '-b:a', '160k',
                '-ac', '2',
                '-ar', '48000'
            );
        }
        a.push(
            '-max_interleave_delta', '0',
            '-muxdelay', '0',
            '-muxpreload', '0',
            '-brand', 'mp42',
            '-movflags', '+faststart+write_colr',
            '-threads', '0',
            outputPath
        );
        return a;
    };

    const usedPath = await runFfmpegTwoPassWithFallback(
        binPath,
        buildPass1Args(),
        buildOutputArgs(vfChain, true),
        buildOutputArgs(fallbackVf, false),
        outputPath,
        passLogPrefix,
        360000,
        'FFmpeg TikTok HDR10+'
    );
    incrementStat('videosProcessed');
    logEncodeStats({ mode: 'TTHDR', usedPath, probeInfo, inputPath, outputPath, peakFps, isHighFps, targetVideoKbps, maxKbps, fpsStr, segDurationSec: effDur });
}

async function enhanceQhdPhoto(inputPath, outputPath, binPath, { allowPngDocument = false } = {}) {
    const MAX_COPY_PHOTO_BYTES = 18 * 1024 * 1024;
    const inputBytes = fs.existsSync(inputPath) ? fs.statSync(inputPath).size : 0;

    if (sharpLib) {
        try {
            const meta = await sharpLib(inputPath).metadata();
            const fmt = String(meta?.format || '').toLowerCase();
            const orientation = Number(meta?.orientation || 1);
            const outAsPng = Boolean(allowPngDocument && fmt === 'png');
            const isCleanSdrFormat = outAsPng || fmt === 'jpeg' || fmt === 'jpg';
            const outExt = outAsPng ? '.png' : '.jpg';
            const outMime = outAsPng ? 'image/png' : 'image/jpeg';
            const finalOutPath = outAsPng ? outputPath.replace(/\.[^.]+$/, '.png') : outputPath;

            if (isCleanSdrFormat && orientation === 1 && inputBytes > 0 && inputBytes <= MAX_COPY_PHOTO_BYTES) {
                await fs.promises.copyFile(inputPath, finalOutPath);
                const sizeBytes = fs.statSync(finalOutPath).size;
                incrementStat('imagesProcessed');
                return { outPath: finalOutPath, sizeBytes, outMime, outExt, usedQ: 'copy', engine: 'copy' };
            }

            let pipeline = sharpLib(inputPath).rotate().keepIccProfile();
            let usedQ = outAsPng ? 'lossless' : 95;
            if (outAsPng) {
                pipeline = pipeline.png({ compressionLevel: 6 });
            } else {
                pipeline = pipeline.jpeg({ quality: 95, chromaSubsampling: '4:4:4', mozjpeg: true });
            }

            let buf = await pipeline.toBuffer();
            if (!outAsPng && buf.length > MAX_COPY_PHOTO_BYTES) {
                usedQ = 92;
                buf = await sharpLib(inputPath)
                    .rotate()
                    .keepIccProfile()
                    .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
                    .toBuffer();
            }

            await fs.promises.writeFile(finalOutPath, buf);
            incrementStat('imagesProcessed');
            return { outPath: finalOutPath, sizeBytes: buf.length, outMime, outExt, usedQ, engine: 'sharp' };
        } catch (sharpErr) {
            console.warn(`[Photo Sharp Fallback -> FFmpeg]: ${sharpErr.message}`);
        }
    }

    await new Promise((resolve, reject) => {
        const args = [
            '-y',
            '-i', inputPath,
            '-q:v', '2',
            '-frames:v', '1',
            outputPath
        ];
        const proc = spawn(binPath, args);
        let stderr = '';
        proc.stderr.on('data', (d) => { stderr += d.toString(); });
        proc.on('close', (code) => {
            if (code === 0 && fs.existsSync(outputPath)) {
                incrementStat('imagesProcessed');
                resolve();
            } else {
                reject(new Error(`FFmpeg imej ralat (kod ${code}): ${stderr.slice(-400)}`));
            }
        });
        proc.on('error', reject);
    });

    const stats = fs.statSync(outputPath);
    return {
        outPath: outputPath,
        sizeBytes: stats.size,
        outMime: 'image/jpeg',
        outExt: '.jpg',
        usedQ: 2,
        engine: 'ffmpeg'
    };
}

function unwrapMessage(msg) {
    if (!msg) return null;
    let m = msg;
    for (let i = 0; i < 4; i++) {
        if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
        if (m.viewOnceMessage?.message) { m = m.viewOnceMessage.message; continue; }
        if (m.viewOnceMessageV2?.message) { m = m.viewOnceMessageV2.message; continue; }
        if (m.viewOnceMessageV2Extension?.message) { m = m.viewOnceMessageV2Extension.message; continue; }
        if (m.editedMessage?.message) { m = m.editedMessage.message; continue; }
        if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
        if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
        break;
    }
    return m;
}

// -------------------------------------------------------------
// PENJANAAN NO. INVOIS CLEAR STATUS (CS-YYYYMMDD-XXXX) & CHIP ASIA
// -------------------------------------------------------------
function generateClearStatusInvoiceRef() {
    const dateStr = new Date().toLocaleDateString('en-CA').replace(/-/g, '');
    const stats = loadStats();
    let seq = 1;
    if (stats.lastInvoiceDate === dateStr) {
        seq = (parseInt(stats.lastInvoiceSeq, 10) || 0) + 1;
    }
    stats.lastInvoiceDate = dateStr;
    stats.lastInvoiceSeq = seq;
    saveStats(stats);
    return `CS-${dateStr}-${String(seq).padStart(4, '0')}`;
}

function getBotWhatsAppNumber() {
    const rawSockId = (typeof currentSock !== 'undefined' && currentSock?.user?.id)
        ? String(currentSock.user.id)
        : '';
    const sockDigits = rawSockId.split('@')[0].split(':')[0].replace(/\D/g, '');
    if (sockDigits) {
        return sockDigits.startsWith('0') ? `60${sockDigits.slice(1)}` : sockDigits;
    }
    const fallbackDigits = String(process.env.BOT_WA_NUMBER || '60194066718').replace(/\D/g, '') || '60194066718';
    return fallbackDigits.startsWith('0') ? `60${fallbackDigits.slice(1)}` : fallbackDigits;
}

function getWhatsAppReturnUrl(status = 'success') {
    const botWaNumber = getBotWhatsAppNumber();
    if (status === 'success') {
        return `https://wa.me/${botWaNumber}?text=${encodeURIComponent('Saya sudah buat pembayaran ✅')}`;
    }
    return `https://wa.me/${botWaNumber}?text=${encodeURIComponent('Pembayaran dibatalkan')}`;
}

async function createChipCheckout({ userKey, phone, formattedName, userEmail = '', planType = 'WA', planTitle = 'WhatsApp Status HD (30 Hari)', amountRM = '11.99', days = 30, platform = 'whatsapp', appliedRefCode = '', successRedirect = '', cancelRedirect = '' }) {
    if (!CHIP_BRAND_ID || !CHIP_API_KEY) {
        throw new Error('CHIP_BRAND_ID atau CHIP_API_KEY belum dikonfigurasikan di Environment Variables.');
    }

    const nameCheck = validateCustomerFullName(formattedName);
    if (!nameCheck.valid) {
        throw new Error(nameCheck.reason || 'Nama penuh pelanggan wajib diisi sebelum ke gerbang pembayaran CHIP In Asia.');
    }

    const invoiceRef = generateClearStatusInvoiceRef();
    const numericPhone = String(phone || '').replace(/[^0-9]/g, '') || '60000000000';
    const safeEmailUser = String(phone || numericPhone).replace(/[^a-zA-Z0-9._-]/g, '') || numericPhone;
    const priceCents = Math.round((parseFloat(amountRM) || 11.99) * 100);
    const fullProductName = String(planTitle || 'WhatsApp Status HD (30 Hari)').startsWith('Wasap Clear -')
        ? String(planTitle)
        : `Wasap Clear - ${planTitle || 'WhatsApp Status HD (30 Hari)'}`;

    const cleanEmail = String(userEmail || '').trim();
    const fallbackEmail = (process.env.CHIP_FALLBACK_EMAIL || '').trim() || `${safeEmailUser}@statusclear.my`;
    const isLikelyRealPhone = /^(60\d{8,11}|[1-9]\d{8,12})$/.test(numericPhone) && !String(userKey || phone || '').startsWith('tg_');
    const clientPayload = {
        email: (cleanEmail && cleanEmail.includes('@')) ? cleanEmail : fallbackEmail,
        full_name: nameCheck.formatted,
        ...(isLikelyRealPhone ? { phone: `+${numericPhone}` } : {})
    };

    const payload = {
        brand_id: CHIP_BRAND_ID,
        reference: invoiceRef,
        send_receipt: false,
        client: clientPayload,
        purchase: {
            currency: 'MYR',
            products: [
                {
                    name: fullProductName,
                    price: priceCents,
                    quantity: 1
                }
            ],
            metadata: {
                app: 'clear_status',
                invoiceRef,
                phone: userKey || phone,
                planType,
                days,
                platform,
                referralCode: appliedRefCode || ''
            }
        },
        success_callback: `${PUBLIC_BASE_URL}/webhook/chip`,
        success_redirect: successRedirect || getWhatsAppReturnUrl('success'),
        failure_redirect: cancelRedirect || getWhatsAppReturnUrl('cancel'),
        cancel_redirect: cancelRedirect || getWhatsAppReturnUrl('cancel')
    };

    console.log(`[CHIP ASIA] Creating checkout ${invoiceRef} for ${userKey || phone} (${planType}, RM${(priceCents / 100).toFixed(2)})...`);
    const response = await fetch(CHIP_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${CHIP_API_KEY}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    const resText = await response.text();
    let resJson = {};
    try {
        resJson = JSON.parse(resText);
    } catch {
        throw new Error(`CHIP Asia API Ralat (${response.status}): ${resText.slice(0, 200)}`);
    }

    if (!response.ok || !resJson.checkout_url) {
        const errMsg = resJson.message || resJson.detail || JSON.stringify(resJson);
        throw new Error(`CHIP Asia Gateway Ralat (${response.status}): ${errMsg}`);
    }

    if (resJson.id) {
        try {
            const st = loadStats();
            if (!Array.isArray(st.pendingChipPurchases)) st.pendingChipPurchases = [];
            st.pendingChipPurchases.unshift({
                id: resJson.id,
                invoiceRef,
                phone: userKey || phone,
                planType,
                days,
                createdAt: new Date().toISOString()
            });
            if (st.pendingChipPurchases.length > 200) {
                st.pendingChipPurchases = st.pendingChipPurchases.slice(0, 200);
            }
            saveStats(st);
        } catch {}
    }

    return {
        ...resJson,
        invoiceRef,
        checkout_url: resJson.checkout_url
    };
}

function buildChipCheckoutMessage({ checkoutUrl, customerName, isMarkdown = true }) {
    const b = isMarkdown ? '*' : '';
    const tipIcon = isMarkdown ? '💡 ' : '';
    return (
        `Terima kasih${customerName ? ` ${b}${customerName}${b}` : ''}. Sila lengkapkan pembayaran ${b}RM11.99${b} untuk mengaktifkan akses ${b}unlimited usage${b} selama 30 hari melalui pautan di bawah:\n\n` +
        `${checkoutUrl}\n\n` +
        `${tipIcon}${b}Tip:${b} Disarankan bayar menggunakan ${b}Touch 'n Go eWallet${b} atau ${b}DuitNow QR${b} untuk pengesahan pantas.\n` +
        `Akaun anda akan diaktifkan secara automatik sejurus pembayaran selesai.`
    );
}

function buildRequireNameForPaymentPrompt(isMarkdown = true) {
    const b = isMarkdown ? '*' : '';
    return (
        `${isMarkdown ? '📝 ' : ''}${b}NAMA PENUH DIPERLUKAN SEBELUM BAYARAN${b}\n\n` +
        `Sebelum masuk ke gerbang pembayaran ${b}CHIP In Asia (RM11.99 / 30 Hari)${b}, sila balas dengan ${b}Nama Penuh${b} anda terlebih dahulu (contoh: ${b}Ahmad Bin Ali${b}).\n\n` +
        `• Nama ini wajib diisi untuk rekod langganan & resit rasmi anda.\n` +
        `• Taip ${b}batal${b} untuk membatalkan permintaan langganan.`
    );
}

// -------------------------------------------------------------
// PANGGILAN HITPAY PAYMENT REQUEST API (ASLI FETCH)
// -------------------------------------------------------------
async function createHitPayPaymentRequest({ userKey, phone, pushName, planCode = 'WA', days = 30, amount = '11.99', purpose, redirectUrl }) {
    if (!HITPAY_API_KEY) {
        throw new Error('HITPAY_API_KEY belum dikonfigurasikan di persekitaran (Environment Variables).');
    }

    const refKey = userKey || phone;
    console.log(`[HITPAY] Creating payment request for ${refKey} (${planCode}, ${days} days)...`);

    const cleanAmount = parseFloat(amount).toFixed(2);
    const payload = {
        amount: cleanAmount,
        currency: 'MYR',
        name: (pushName || refKey || 'Ahli Wasap Clear').slice(0, 50),
        purpose: purpose || `Wasap Clear ${planCode} (${days} Hari)`,
        reference_number: `${refKey}|${planCode}|${days}`,
        redirect_url: getWhatsAppReturnUrl('success'),
        send_email: false,
        send_sms: false
    };

    if (WEBHOOK_PUBLIC_URL) {
        payload.webhook = `${WEBHOOK_PUBLIC_URL.replace(/\/+$/, '')}/webhook/hitpay`;
    }

    const response = await fetch(HITPAY_API_URL, {
        method: 'POST',
        headers: {
            'X-BUSINESS-API-KEY': HITPAY_API_KEY,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify(payload)
    });

    console.log(`[HITPAY] Response status: ${response.status} ${response.statusText}`);

    const resText = await response.text();
    let resJson = {};
    try {
        resJson = JSON.parse(resText);
    } catch {
        throw new Error(`HitPay API Ralat (${response.status}): ${resText.slice(0, 200)}`);
    }

    if (!response.ok) {
        const errMsg = resJson.message || resJson.error || JSON.stringify(resJson);
        throw new Error(`HitPay Gateway Ralat (${response.status}): ${errMsg}`);
    }

    return resJson;
}

// -------------------------------------------------------------
// PENGESAHAN KESELAMATAN HMAC WEBHOOK HITPAY
// -------------------------------------------------------------
function safeCompareHex(a, b) {
    if (!a || !b) return false;
    const cleanA = a.toLowerCase().trim();
    const cleanB = b.toLowerCase().trim();
    const bufA = Buffer.from(cleanA, 'utf8');
    const bufB = Buffer.from(cleanB, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

function verifyHitPaySignature(rawBuffer, headers, parsedBody) {
    if (!HITPAY_SALT) {
        console.warn('[HitPay Webhook] HITPAY_SALT tidak diset; mengabaikan pengesahan tandatangan.');
        return true;
    }

    const hmacInPayload = parsedBody?.hmac || parsedBody?.data?.hmac;
    if (hmacInPayload) {
        const dataToSign = { ...(parsedBody?.data || parsedBody) };
        delete dataToSign.hmac;

        const sortedKeys = Object.keys(dataToSign).sort();
        const concatenated = sortedKeys.map(k => `${k}${dataToSign[k]}`).join('');

        const computedBodyHmac = crypto
            .createHmac('sha256', HITPAY_SALT)
            .update(concatenated)
            .digest('hex');

        if (safeCompareHex(computedBodyHmac, hmacInPayload)) {
            return true;
        }
    }

    const hitpaySignatureHeader = headers['hitpay-signature'] || headers['x-hitpay-signature'] || headers['Hitpay-Signature'];
    if (hitpaySignatureHeader) {
        const cleanHeader = hitpaySignatureHeader.replace(/^sha256=/i, '').trim();
        const computedHeaderHmac = crypto
            .createHmac('sha256', HITPAY_SALT)
            .update(rawBuffer)
            .digest('hex');

        if (safeCompareHex(computedHeaderHmac, cleanHeader)) {
            return true;
        }
    }

    return false;
}

// -------------------------------------------------------------
// FUNGSI PUSAT PENGAKTIFAN BAYARAN BERJAYA (WEBHOOK & AUTO-SYNC)
// -------------------------------------------------------------
async function processCompletedPayment({ paymentId, referenceNumber, customerName, realName = '', paymentType, amountPaid, feeAmount = null, invoiceRef = '' }) {
    if (!referenceNumber || !referenceNumber.includes('|')) {
        return { success: false, reason: 'invalid_reference' };
    }

    const processed = loadProcessedPayments();
    if (paymentId && processed.has(paymentId)) {
        return { success: false, reason: 'already_processed' };
    }

    if (paymentId) recordProcessedPayment(paymentId);

    const refParts = referenceNumber.split('|');
    const rawKey = (refParts[0] || '').trim();
    let planCode = 'WA';
    let days = 30;
    if (refParts.length >= 3) {
        planCode = (refParts[1] || 'WA').trim().toUpperCase();
        days = parseInt(refParts[2], 10) || 30;
    } else {
        days = parseInt(refParts[1], 10) || 30;
    }

    const isTgUser = rawKey.startsWith('tg_');
    const targetKey = isTgUser ? rawKey : normalizeIdentifier(rawKey);
    if (!targetKey) return { success: false, reason: 'no_target_phone' };

    try {
        const users = loadUsers();
        let targetUser = users[targetKey];
        if (!targetUser) {
            for (const u of Object.values(users)) {
                if (u.phone === targetKey || u.lid === targetKey || (isTgUser && u.telegramChatId === targetKey.slice(3))) {
                    targetUser = u;
                    break;
                }
            }
        }

        const cleanReal = realName && !isGenericDisplayName(realName) ? formatTitleCaseName(realName, targetKey) : null;
        const rawCandidateName = cleanReal || customerName || targetUser?.name || '';
        const finalName = formatTitleCaseName(rawCandidateName, targetKey);
        const now = Date.now();
        const addMs = days * 24 * 60 * 60 * 1000;
        const addedMonths = Math.max(1, Math.round(days / 30));

        if (!targetUser) {
            targetUser = normalizeUserTiers({
                phone: targetKey,
                name: finalName,
                realName: cleanReal,
                waName: (!cleanReal && customerName && !isGenericDisplayName(customerName)) ? formatTitleCaseName(customerName, targetKey) : null,
                status: 'ACTIVE',
                createdAt: now,
                registeredAt: new Date().toISOString(),
                subscribedAt: new Date().toISOString(),
                subscribedMonths: addedMonths,
                waExpiredAt: (planCode === 'WA' || planCode === 'COMBO') ? (now + addMs) : null,
                ttExpiredAt: (planCode === 'TT' || planCode === 'UPGRADE_TT' || planCode === 'COMBO') ? (now + addMs) : null,
                preferredMode: (planCode === 'TT') ? 'TT' : 'WA',
                telegramChatId: isTgUser ? targetKey.slice(3) : null,
                refCode: generateReferralCode(finalName, users),
                referredBy: null,
                paidReferrals: 0,
                totalPaidReferrals: 0,
                refSentToExisting: true,
                reminded3Days: false,
                jid: null,
                altJid: null
            });
            users[targetKey] = targetUser;
        } else {
            normalizeUserTiers(targetUser);
            if (cleanReal) {
                if (!targetUser.waName && targetUser.name && !isGenericDisplayName(targetUser.name) && targetUser.name.toLowerCase() !== cleanReal.toLowerCase()) {
                    targetUser.waName = targetUser.name;
                }
                targetUser.realName = cleanReal;
                targetUser.name = cleanReal;
            } else if (customerName && (!targetUser.name || isGenericDisplayName(targetUser.name))) {
                targetUser.name = formatTitleCaseName(customerName, targetKey);
            }
            targetUser.registeredAt = targetUser.registeredAt || new Date().toISOString();
            targetUser.subscribedAt = new Date().toISOString();
            if (planCode !== 'UPGRADE_TT') {
                targetUser.subscribedMonths = (targetUser.subscribedMonths || 0) + addedMonths;
            }

            if (planCode === 'WA' || planCode === 'COMBO') {
                const waBase = (targetUser.waExpiredAt && targetUser.waExpiredAt > now) ? targetUser.waExpiredAt : now;
                targetUser.waExpiredAt = waBase + addMs;
            }
            if (planCode === 'UPGRADE_TT') {
                targetUser.ttExpiredAt = (targetUser.waExpiredAt && targetUser.waExpiredAt > now)
                    ? targetUser.waExpiredAt
                    : (now + addMs);
            } else if (planCode === 'TT' || planCode === 'COMBO') {
                const ttBase = (targetUser.ttExpiredAt && targetUser.ttExpiredAt > now) ? targetUser.ttExpiredAt : now;
                targetUser.ttExpiredAt = ttBase + addMs;
            }
            if (planCode === 'TT' && (!targetUser.waExpiredAt || targetUser.waExpiredAt <= now)) {
                targetUser.preferredMode = 'TT';
            }
            if (isTgUser && !targetUser.telegramChatId) {
                targetUser.telegramChatId = targetKey.slice(3);
            }

            normalizeUserTiers(targetUser);
            targetUser.status = 'ACTIVE';
            targetUser.reminded3Days = false;
            targetUser.reminded1DayForExp = null;
            targetUser.renewalLinkSentForExp = null;
            targetUser.refSentToExisting = true;
            if (!targetUser.refCode) {
                targetUser.refCode = generateReferralCode(targetUser.name, users);
            }
            users[targetUser.phone] = targetUser;
        }

        if (!isTgUser && currentSock) {
            try {
                const checkJid = targetUser.phone.includes('@') ? targetUser.phone : `${targetUser.phone}@s.whatsapp.net`;
                const [waUser] = await currentSock.onWhatsApp(checkJid);
                if (waUser && waUser.lid) {
                    const cleanLid = normalizeIdentifier(waUser.lid);
                    targetUser.lid = cleanLid;
                    users[cleanLid] = targetUser;
                }
            } catch {}
        }

        let referralRewardMsg = '';
        if (targetUser.referredBy && !targetUser.referralCredited) {
            targetUser.referralCredited = true;
            const referrer = users[targetUser.referredBy] || Object.values(users).find(u => u.phone === targetUser.referredBy);
            if (referrer) {
                normalizeUserTiers(referrer);
                referrer.paidReferrals = (referrer.paidReferrals || 0) + 1;
                referrer.totalPaidReferrals = (referrer.totalPaidReferrals || 0) + 1;
                referralRewardMsg = `\n• Penaja: ${referrer.name} (${referrer.phone}) [+1 Tajaan, Baki: ${referrer.paidReferrals}/3]`;

                const refJid = (!String(referrer.phone).startsWith('tg_'))
                    ? (referrer.jid || referrer.altJid || `${referrer.phone}@s.whatsapp.net`)
                    : null;
                const friendDisplayName = targetUser.name || finalName || targetUser.phone;

                if (referrer.paidReferrals >= 3) {
                    referrer.paidReferrals -= 3;
                    const refNow = Date.now();
                    const bonusMs = 30 * 24 * 60 * 60 * 1000;
                    const refHasWa = !!(referrer.waExpiredAt && referrer.waExpiredAt > refNow);
                    const refHasTt = !!(referrer.ttExpiredAt && referrer.ttExpiredAt > refNow);
                    if (refHasTt && !refHasWa) {
                        referrer.ttExpiredAt = referrer.ttExpiredAt + bonusMs;
                    } else if (refHasWa && refHasTt) {
                        referrer.waExpiredAt = referrer.waExpiredAt + bonusMs;
                        referrer.ttExpiredAt = referrer.ttExpiredAt + bonusMs;
                    } else {
                        const refBase = refHasWa ? referrer.waExpiredAt : refNow;
                        referrer.waExpiredAt = refBase + bonusMs;
                    }
                    normalizeUserTiers(referrer);
                    referrer.status = 'ACTIVE';

                    const newExpiryStr = new Date(referrer.expiredAt).toLocaleDateString('ms-MY', {
                        day: '2-digit', month: '2-digit', year: 'numeric'
                    });

                    const bonusMsg =
                        `✓ *Tahniah, anda terima +30 hari percuma!*\n\n` +
                        `Hai *${referrer.name}*, rakan anda *${friendDisplayName}* telah melengkapkan *3/3 tajaan* menggunakan code referral anda (*${referrer.refCode}*).\n\n` +
                        `• Ganjaran: *+30 Hari* pada pelan active anda\n` +
                        `• Tarikh tamat baru: *${newExpiryStr}*`;

                    if (currentSock && refJid) {
                        try {
                            await sendHumanReply(currentSock, refJid, { text: bonusMsg });
                            console.log(`[REFERRAL BONUS] Berjaya hantar notifikasi +30 hari ke ${refJid}`);
                        } catch (refErr) {
                            console.error(`[REFERRAL BONUS] Gagal hantar notifikasi bonus ke ${refJid}:`, refErr.message);
                        }
                    }
                    if (referrer.telegramChatId && TELEGRAM_BOT_TOKEN) {
                        await sendTelegramMessage(referrer.telegramChatId, bonusMsg.replace(/\*/g, '')).catch(() => {});
                    }
                    referralRewardMsg += ` -> BONUS +30 HARI TELAH DIBERIKAN!`;
                } else {
                    const remaining = 3 - referrer.paidReferrals;
                    const progressMsg =
                        `✓ *Tajaan berjaya (+1 rakan)*\n\n` +
                        `Hai *${referrer.name}*, rakan anda *${friendDisplayName}* telah melanggan menggunakan code referral anda (*${referrer.refCode}*).\n\n` +
                        `• Kemajuan: *${referrer.paidReferrals}/3 rakan*\n` +
                        `• Baki: *${remaining} rakan* lagi untuk terima +30 hari percuma.`;

                    if (currentSock && refJid) {
                        try {
                            await sendHumanReply(currentSock, refJid, { text: progressMsg });
                            console.log(`[REFERRAL PROGRESS] Berjaya hantar notifikasi kemajuan (${referrer.paidReferrals}/3) ke ${refJid}`);
                        } catch (refErr) {
                            console.error(`[REFERRAL PROGRESS] Gagal hantar notifikasi kemajuan ke ${refJid}:`, refErr.message);
                        }
                    }
                    if (referrer.telegramChatId && TELEGRAM_BOT_TOKEN) {
                        await sendTelegramMessage(referrer.telegramChatId, progressMsg.replace(/\*/g, '')).catch(() => {});
                    }
                }
            }
        }

        saveUsers(users);

        // Rekod transaksi untuk paparan PWA Monitor
        const planPrices = { WA: '11.99', TT: '15.99', UPGRADE_TT: '12.99', COMBO: '20.99' };
        const pkgPrices = { 30: '11.99', 90: '32.00', 180: '60.00', 365: '110.00' };
        const txAmount = amountPaid != null && !isNaN(parseFloat(amountPaid))
            ? parseFloat(amountPaid).toFixed(2)
            : (planPrices[planCode] || pkgPrices[days] || '11.99');

        const fin = computeHitPayFeeAndNet(txAmount, feeAmount);
        recordTransaction({
            paymentId: paymentId || `PAY_${Date.now()}`,
            invoiceRef: invoiceRef || '',
            buyerName: formatTitleCaseName(targetUser.name || finalName, targetUser.phone),
            buyerPhone: targetUser.phone,
            planCode,
            packageDays: days,
            amount: fin.gross,
            feeAmount: fin.fee,
            netAmount: fin.net,
            timestamp: Date.now(),
            method: paymentType || 'CHIP Asia Gateway'
        });

        const activePlanExpiry = targetUser.waExpiredAt || targetUser.expiredAt;
        const formattedExpiryDate = new Date(activePlanExpiry).toLocaleDateString('ms-MY', {
            day: '2-digit', month: '2-digit', year: 'numeric'
        });
        const planLabel = 'WhatsApp Status HD';

        const welcomeTutorialMessage =
`Pembayaran disahkan. Akaun *Wasap Clear* anda kini aktif selama ${days} hari dengan akses *unlimited usage* untuk video dan photo.

Sila hantar fail anda menggunakan *Document*, tunggu proses selesai, dan terus *Forward* ke *Status*.`;

        if (!isTgUser && currentSock) {
            const targetJid = targetUser.jid || targetUser.altJid || `${targetUser.phone}@s.whatsapp.net`;
            try {
                await sendHumanReply(currentSock, targetJid, { text: welcomeTutorialMessage });
                console.log(`[CHIP -> WA] Sent activation & 3-step guide to ${targetJid}`);
            } catch (waErr) {
                console.error(`[CHIP -> WA] Ralat penghantaran ke ${targetJid}:`, waErr.message);
                if (targetJid !== `${targetUser.phone}@s.whatsapp.net`) {
                    try {
                        await sendHumanReply(currentSock, `${targetUser.phone}@s.whatsapp.net`, { text: welcomeTutorialMessage });
                        console.log(`[CHIP -> WA] Sent activation & 3-step guide fallback to ${targetUser.phone}@s.whatsapp.net`);
                    } catch (fallbackErr) {
                        console.error(`[CHIP -> WA] Fallback juga gagal:`, fallbackErr.message);
                    }
                }
            }
        }

        if (targetUser.telegramChatId && TELEGRAM_BOT_TOKEN) {
            await sendTelegramMessage(targetUser.telegramChatId, welcomeTutorialMessage.replace(/\*/g, '')).catch(() => {});
        }

        if (currentSock) {
            await notifyAdmins(
                currentSock,
                `✓ *Notifikasi Jualan Wasap Clear*\n\n` +
                `• Pelanggan: *${targetUser.name}* (${targetUser.phone})\n` +
                `• Pelan: *${planLabel}* (+${days} Hari)\n` +
                `• Jumlah: *RM ${txAmount}*\n` +
                `• Kaedah: ${paymentType || 'CHIP In Asia'}\n` +
                `• Tamat tempoh: ${formattedExpiryDate}\n` +
                `• Code referral: *${targetUser.refCode}*${referralRewardMsg}`
            );
        }

        return { success: true, user: targetUser, planCode, days, formattedExpiryDate };
    } catch (err) {
        console.error('[processCompletedPayment] Ralat pemprosesan:', err);
        return { success: false, error: err.message };
    }
}

// -------------------------------------------------------------
// SISTEM PENYELARASAN AUTO-SYNC TRANSAKSI HITPAY DARI API
// -------------------------------------------------------------
async function syncHitPayPayments() {
    if (!HITPAY_API_KEY) return { checked: 0, activated: 0 };
    try {
        console.log('[HitPay Auto-Sync] Menyemak transaksi completed di pelayan HitPay...');
        const response = await fetch(`${HITPAY_API_URL}?per_page=15`, {
            method: 'GET',
            headers: {
                'X-BUSINESS-API-KEY': HITPAY_API_KEY,
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        if (!response.ok) {
            console.error(`[HitPay Auto-Sync] Ralat status API: ${response.status}`);
            return { checked: 0, activated: 0 };
        }

        const resData = await response.json();
        const items = Array.isArray(resData) ? resData : (resData.data || []);
        let activatedCount = 0;
        let activatedList = [];

        for (const item of items) {
            const status = (item.status || '').toLowerCase();
            const paymentId = item.id || item.payment_id;
            const ref = item.reference_number || '';

            if (status === 'completed' && ref && ref.includes('|')) {
                const processed = loadProcessedPayments();
                if (!processed.has(paymentId)) {
                    console.log(`[HitPay Auto-Sync] Menemui pembayaran berjaya tertunggak: ${paymentId} (${ref})`);
                    const result = await processCompletedPayment({
                        paymentId,
                        referenceNumber: ref,
                        customerName: item.name || '',
                        paymentType: (item.payment_methods && item.payment_methods[0]) || 'HitPay Gateway',
                        amountPaid: item.amount
                    });
                    if (result.success) {
                        activatedCount++;
                        activatedList.push(`${result.user.name} (${result.user.phone}) +${result.days}H`);
                    }
                }
            }
        }

        if (activatedCount > 0) {
            hitpayDashboardCache.fetchedAt = 0;
            console.log(`[HitPay Auto-Sync Selesai] Berjaya mengaktifkan ${activatedCount} bayaran.`);
        }
        return { checked: items.length, activated: activatedCount, list: activatedList };
    } catch (err) {
        console.error('[HitPay Auto-Sync Error]:', err.message);
        return { checked: 0, activated: 0, error: err.message };
    }
}

// -------------------------------------------------------------
// ONE-TIME USER DATA ADJUSTMENTS (ALIF, NAZHAN, IRFAN ANUAR)
// -------------------------------------------------------------
function applyPendingUserMigrations() {
    try {
        const cfg = loadConfig();
        if (!cfg.migrations) cfg.migrations = {};
        if (cfg.migrations.alifRef1_v1 && cfg.migrations.nazhanRefAlif_v1 && cfg.migrations.irfanAnuarPlus2Months_v1 && cfg.migrations.faris166RefCode_v1 && cfg.migrations.adzminNov24Fix_v1) {
            return false;
        }

        const users = loadUsers();
        const uniqueUsers = Object.values(users).filter((u, i, arr) => u && u.phone && arr.findIndex(x => x.phone === u.phone) === i);
        let usersChanged = false;
        let cfgChanged = false;

        const alif = uniqueUsers.find(u => (u.name || '').toLowerCase().includes('alif')) || users['601164552773'];
        if (alif && !cfg.migrations.alifRef1_v1) {
            alif.paidReferrals = (alif.paidReferrals || 0) + 1;
            alif.totalPaidReferrals = (alif.totalPaidReferrals || 0) + 1;
            if (!alif.refCode) alif.refCode = generateReferralCode(alif.name || 'ALIF', users);
            users[alif.phone] = alif;
            if (alif.lid) users[alif.lid] = alif;
            cfg.migrations.alifRef1_v1 = true;
            usersChanged = true;
            cfgChanged = true;
            console.log(`[Migration] Added +1 referral to Alif (${alif.phone}).`);
        }

        const nazhan = uniqueUsers.find(u => (u.name || '').toLowerCase().includes('nazhan'));
        if (nazhan && alif && !cfg.migrations.nazhanRefAlif_v1) {
            nazhan.referredBy = alif.phone;
            nazhan.referredByCode = alif.refCode || 'ALIF';
            nazhan.referralCredited = true;
            users[nazhan.phone] = nazhan;
            if (nazhan.lid) users[nazhan.lid] = nazhan;
            cfg.migrations.nazhanRefAlif_v1 = true;
            usersChanged = true;
            cfgChanged = true;
            console.log(`[Migration] Linked Nazhan (${nazhan.phone}) to Alif referral code (${alif.refCode}).`);
        }

        const irfan = uniqueUsers.find(u => (u.name || '').toLowerCase().includes('irfan anuar'))
            || uniqueUsers.find(u => (u.name || '').toLowerCase().includes('irfan'));
        if (irfan && !cfg.migrations.irfanAnuarPlus2Months_v1) {
            normalizeUserTiers(irfan);
            const baseExpiry = (irfan.waExpiredAt && irfan.waExpiredAt > 0) ? irfan.waExpiredAt : ((irfan.expiredAt && irfan.expiredAt > 0) ? irfan.expiredAt : Date.now());
            const existingMonths = irfan.subscribedMonths || Math.max(1, Math.round(Math.max(0, baseExpiry - (irfan.registeredAt ? new Date(irfan.registeredAt).getTime() : Date.now())) / (30 * 24 * 60 * 60 * 1000)) || 1);
            irfan.waExpiredAt = baseExpiry + (60 * 24 * 60 * 60 * 1000);
            normalizeUserTiers(irfan);
            irfan.status = irfan.expiredAt > Date.now() ? 'ACTIVE' : irfan.status;
            irfan.subscribedMonths = existingMonths + 2;
            irfan.reminded3Days = false;
            users[irfan.phone] = irfan;
            if (irfan.lid) users[irfan.lid] = irfan;
            cfg.migrations.irfanAnuarPlus2Months_v1 = true;
            usersChanged = true;
            cfgChanged = true;
            console.log(`[Migration] Extended Irfan Anuar (${irfan.phone}) by +2 months (+60 days).`);
        }

        const faris = uniqueUsers.find(u => u.phone === '25752791736343')
            || uniqueUsers.find(u => (u.name || '').toLowerCase().includes('faris ramlan'))
            || uniqueUsers.find(u => (u.name || '').toLowerCase().includes('faris'));
        if (faris && !cfg.migrations.faris166RefCode_v1) {
            const oldCode = faris.refCode;
            if (oldCode && oldCode.toUpperCase() !== 'FARIS166') {
                if (!Array.isArray(faris.altRefCodes)) faris.altRefCodes = [];
                if (!faris.altRefCodes.includes(oldCode)) faris.altRefCodes.push(oldCode);
            }
            faris.refCode = 'FARIS166';
            users[faris.phone] = faris;
            if (faris.lid) users[faris.lid] = faris;
            cfg.migrations.faris166RefCode_v1 = true;
            usersChanged = true;
            cfgChanged = true;
            console.log(`[Migration] Restored Faris Ramlan (${faris.phone}) referral code to FARIS166 (prev: ${oldCode || 'none'}).`);
        }

        const adzmin = users['601137126784']
            || uniqueUsers.find(u => u.phone === '601137126784')
            || uniqueUsers.find(u => String(u.name || '').trim().toLowerCase() === 'adzmin' && u.phone !== '60');
        if (!cfg.migrations.adzminNov24Fix_v1) {
            if (adzmin) {
                const targetExpMs = new Date('2026-12-24T15:59:59.000Z').getTime(); // 24/12/2026 23:59:59 MYT (30 hari dari 24 Nov 2026)
                normalizeUserTiers(adzmin);
                adzmin.waExpiredAt = targetExpMs;
                adzmin.expiredAt = Math.max(targetExpMs, adzmin.ttExpiredAt || 0);
                adzmin.subscriptionExpiry = targetExpMs;
                adzmin.subscribedAt = '2026-11-24T00:00:00.000Z';
                adzmin.status = 'ACTIVE';
                adzmin.reminded3Days = false;
                adzmin.reminded1DayForExp = null;
                users[adzmin.phone] = adzmin;
                if (adzmin.lid) users[adzmin.lid] = adzmin;
                usersChanged = true;
                console.log(`[Migration] Updated Adzmin (${adzmin.phone}) to 24 Nov 2026 start -> expiry 24/12/2026.`);
            }
            for (const k of Object.keys(users)) {
                if (k === '60' || users[k]?.phone === '60') {
                    delete users[k];
                    usersChanged = true;
                    console.log(`[Migration] Removed malformed stray user key '${k}'.`);
                }
            }
            cfg.migrations.adzminNov24Fix_v1 = true;
            cfgChanged = true;
        }

        if (usersChanged) saveUsers(users);
        if (cfgChanged) saveConfig(cfg);
        return usersChanged;
    } catch (e) {
        console.error('[Migration Error]:', e.message);
        return false;
    }
}

// -------------------------------------------------------------
// HITPAY LIVE DASHBOARD DATA ENGINE (PAYMENTS + CHARGES + PAYOUTS)
// -------------------------------------------------------------
let hitpayDashboardCache = {
    fetchedAt: 0,
    data: null,
    inFlight: null
};

async function fetchHitPayAllPages(endpoint, maxPages = 10) {
    if (!HITPAY_API_KEY) return [];
    const collected = [];
    for (let page = 1; page <= maxPages; page++) {
        const sep = endpoint.includes('?') ? '&' : '?';
        const url = `${HITPAY_BASE_URL}${endpoint}${sep}per_page=100&page=${page}`;
        const res = await fetch(url, {
            method: 'GET',
            headers: {
                'X-BUSINESS-API-KEY': HITPAY_API_KEY,
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            }
        });
        if (!res.ok) {
            if (page === 1) {
                throw new Error(`HitPay ${endpoint} HTTP ${res.status}`);
            }
            break;
        }
        const json = await res.json();
        const items = Array.isArray(json) ? json : (json.data || []);
        if (!Array.isArray(items) || items.length === 0) break;
        collected.push(...items);

        const lastPage = json.meta?.last_page || json.last_page;
        const nextUrl = json.links?.next || json.next_page_url;
        if ((lastPage && page >= lastPage) || (nextUrl === null) || (!lastPage && !nextUrl && items.length < 100)) {
            break;
        }
    }
    return collected;
}

function syncRealNamesFromHitPay(payments) {
    if (!Array.isArray(payments) || payments.length === 0) return false;
    try {
        const users = loadUsers();
        let changed = false;
        const seenPhones = new Set();

        for (const tx of payments) {
            if (!tx || !tx.realName || isGenericDisplayName(tx.realName)) continue;
            const rawPhone = tx.buyerPhone || '';
            if (!rawPhone || rawPhone === '-') continue;
            const phoneKey = rawPhone.startsWith('tg_') ? rawPhone : normalizeIdentifier(rawPhone);
            if (!phoneKey || seenPhones.has(phoneKey)) continue;
            seenPhones.add(phoneKey);

            const target = users[phoneKey] || Object.values(users).find(u => u.phone === phoneKey || u.lid === phoneKey);
            if (!target) continue;

            const realFormatted = formatTitleCaseName(tx.realName, phoneKey);
            if (!target.waName && target.name && !isGenericDisplayName(target.name) && target.name.toLowerCase() !== realFormatted.toLowerCase()) {
                target.waName = formatTitleCaseName(target.name, phoneKey);
                changed = true;
            }
            if (target.realName !== realFormatted || target.name !== realFormatted) {
                target.realName = realFormatted;
                target.name = realFormatted;
                changed = true;
            }
        }

        if (changed) {
            saveUsers(users);
            console.log('[HitPay Real Name Sync] Nama sebenar pembayar dari HitPay diselaraskan ke users.json.');
        }
        return changed;
    } catch (err) {
        console.error('[HitPay Real Name Sync Error]:', err.message);
        return false;
    }
}

async function fetchHitPayDashboardData(force = false) {
    if (!HITPAY_API_KEY) {
        return {
            configured: false,
            payments: [],
            payouts: [],
            totalCollectedRM: null,
            totalNetRM: null,
            totalFeesRM: null,
            totalPaidOutRM: 0,
            totalPendingPayoutRM: 0,
            paymentsCount: 0,
            payoutsCount: 0,
            lastSyncedAt: null
        };
    }

    const now = Date.now();
    if (!force && hitpayDashboardCache.data && (now - hitpayDashboardCache.fetchedAt) < 60000) {
        return hitpayDashboardCache.data;
    }

    if (hitpayDashboardCache.inFlight) {
        return hitpayDashboardCache.inFlight;
    }

    hitpayDashboardCache.inFlight = (async () => {
        try {
            const [prRes, chRes, poRes] = await Promise.allSettled([
                fetchHitPayAllPages('/payment-requests'),
                fetchHitPayAllPages('/charges'),
                fetchHitPayAllPages('/payouts')
            ]);

            const paymentRequests = prRes.status === 'fulfilled' ? prRes.value : [];
            const charges = chRes.status === 'fulfilled' ? chRes.value : [];
            const rawPayouts = poRes.status === 'fulfilled' ? poRes.value : [];

            const chargesSucceeded = charges.filter(c => ['succeeded', 'completed', 'paid'].includes((c.status || '').toLowerCase()));
            const chargeById = new Map();
            const chargeByReqId = new Map();
            for (const c of chargesSucceeded) {
                if (c.id) chargeById.set(c.id, c);
                if (c.payment_request_id) chargeByReqId.set(c.payment_request_id, c);
            }

            const usedChargeIds = new Set();
            const payments = [];

            const prCompleted = paymentRequests.filter(pr => ['completed', 'succeeded'].includes((pr.status || '').toLowerCase()));
            for (const pr of prCompleted) {
                const subPayment = (Array.isArray(pr.payments) && pr.payments[0]) || null;
                const matchedCharge = (subPayment && subPayment.id && chargeById.get(subPayment.id)) || chargeByReqId.get(pr.id) || null;
                if (matchedCharge && matchedCharge.id) usedChargeIds.add(matchedCharge.id);
                if (subPayment && subPayment.id) usedChargeIds.add(subPayment.id);

                const refParts = (pr.reference_number || '').split('|');
                const rawPhone = pr.phone || (refParts.length >= 2 ? refParts[0] : '') || matchedCharge?.customer_phone || '';
                const cleanPhone = rawPhone ? (normalizeIdentifier(rawPhone) || String(rawPhone).trim()) : '-';
                const daysFromRef = refParts.length >= 2 ? parseInt(refParts[1], 10) : null;
                const amountNum = parseFloat((matchedCharge && matchedCharge.amount) ?? (subPayment && subPayment.amount) ?? pr.amount) || 0;
                const feeNum = matchedCharge
                    ? ((parseFloat(matchedCharge.fixed_fee) || 0) + (parseFloat(matchedCharge.discount_fee) || 0))
                    : (subPayment && subPayment.fees != null ? parseFloat(subPayment.fees) : null);
                const netNum = matchedCharge && matchedCharge.amount_without_fees != null
                    ? parseFloat(matchedCharge.amount_without_fees)
                    : (feeNum != null ? Math.max(0, amountNum - feeNum) : null);

                const tsRaw = (matchedCharge && matchedCharge.created_at) || (subPayment && subPayment.created_at) || pr.updated_at || pr.created_at;
                const ts = tsRaw ? new Date(tsRaw).getTime() : Date.now();

                const rawRealName =
                    matchedCharge?.customer_name ||
                    matchedCharge?.buyer_name ||
                    matchedCharge?.payer_name ||
                    subPayment?.buyer_name ||
                    subPayment?.customer_name ||
                    '';
                const formattedRealName = rawRealName && !isGenericDisplayName(rawRealName)
                    ? formatTitleCaseName(rawRealName, cleanPhone)
                    : null;
                const fallbackTxName = formatTitleCaseName(pr.name || pr.email || 'Customer', cleanPhone);

                payments.push({
                    paymentId: (matchedCharge && matchedCharge.id) || (subPayment && subPayment.id) || pr.id,
                    realName: formattedRealName,
                    buyerName: formattedRealName || fallbackTxName,
                    buyerPhone: cleanPhone,
                    packageDays: Number.isFinite(daysFromRef) ? daysFromRef : 0,
                    amount: amountNum.toFixed(2),
                    fee: feeNum != null ? feeNum.toFixed(2) : null,
                    netAmount: netNum != null ? netNum.toFixed(2) : null,
                    currency: (pr.currency || matchedCharge?.currency || 'MYR').toUpperCase(),
                    timestamp: Number.isFinite(ts) ? ts : Date.now(),
                    method: (matchedCharge?.payment_method?.name) || (subPayment && subPayment.payment_method) || (pr.payment_methods && pr.payment_methods[0]) || 'HitPay'
                });
            }

            // Include any succeeded charges not tied to payment-requests so total matches HitPay 100%
            for (const c of chargesSucceeded) {
                if (c.id && usedChargeIds.has(c.id)) continue;
                const amountNum = parseFloat(c.amount) || 0;
                const feeNum = (parseFloat(c.fixed_fee) || 0) + (parseFloat(c.discount_fee) || 0);
                const netNum = c.amount_without_fees != null ? (parseFloat(c.amount_without_fees) || 0) : Math.max(0, amountNum - feeNum);
                const ts = c.created_at ? new Date(c.created_at).getTime() : Date.now();
                const cleanChargePhone = c.customer_phone ? (normalizeIdentifier(c.customer_phone) || c.customer_phone) : '-';
                const rawChargeRealName = c.customer_name || c.buyer_name || c.payer_name || '';
                const formattedChargeReal = rawChargeRealName && !isGenericDisplayName(rawChargeRealName)
                    ? formatTitleCaseName(rawChargeRealName, cleanChargePhone)
                    : null;
                payments.push({
                    paymentId: c.id || `CHG_${ts}`,
                    realName: formattedChargeReal,
                    buyerName: formattedChargeReal || formatTitleCaseName(c.remark || c.customer_email || 'HitPay Payment', cleanChargePhone),
                    buyerPhone: cleanChargePhone,
                    packageDays: 0,
                    amount: amountNum.toFixed(2),
                    fee: feeNum.toFixed(2),
                    netAmount: netNum.toFixed(2),
                    currency: (c.currency || 'MYR').toUpperCase(),
                    timestamp: Number.isFinite(ts) ? ts : Date.now(),
                    method: c.payment_method?.name || 'HitPay'
                });
            }

            payments.sort((a, b) => b.timestamp - a.timestamp);
            syncRealNamesFromHitPay(payments);

            let totalCollectedRM = 0;
            let totalNetRM = null;
            let totalFeesRM = null;
            if (chargesSucceeded.length > 0) {
                totalCollectedRM = chargesSucceeded.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);
                totalNetRM = chargesSucceeded.reduce((sum, c) => {
                    const gross = parseFloat(c.amount) || 0;
                    const fees = (parseFloat(c.fixed_fee) || 0) + (parseFloat(c.discount_fee) || 0);
                    return sum + (c.amount_without_fees != null ? (parseFloat(c.amount_without_fees) || 0) : Math.max(0, gross - fees));
                }, 0);
                totalFeesRM = Math.max(0, totalCollectedRM - totalNetRM);
            } else {
                totalCollectedRM = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
            }

            const payouts = rawPayouts.map(p => {
                const tsRaw = p.arrival_date || p.created_at;
                const ts = tsRaw ? new Date(tsRaw).getTime() : Date.now();
                return {
                    id: p.id || '',
                    amount: (parseFloat(p.amount) || 0).toFixed(2),
                    currency: (p.currency || 'MYR').toUpperCase(),
                    status: (p.status || 'paid').toLowerCase(),
                    bankName: p.bank_name || 'Bank Account',
                    bankAccount: p.bank_account || '',
                    reference: p.reference || p.id || '-',
                    arrivalDate: p.arrival_date || p.created_at || '',
                    timestamp: Number.isFinite(ts) ? ts : Date.now()
                };
            }).sort((a, b) => b.timestamp - a.timestamp);

            const totalPaidOutRM = payouts
                .filter(p => p.status === 'paid')
                .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
            const totalPendingPayoutRM = payouts
                .filter(p => ['processing', 'scheduled', 'pending'].includes(p.status))
                .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

            const result = {
                configured: true,
                payments,
                payouts,
                totalCollectedRM: totalCollectedRM.toFixed(2),
                totalNetRM: totalNetRM != null ? totalNetRM.toFixed(2) : null,
                totalFeesRM: totalFeesRM != null ? totalFeesRM.toFixed(2) : null,
                totalPaidOutRM: totalPaidOutRM.toFixed(2),
                totalPendingPayoutRM: totalPendingPayoutRM.toFixed(2),
                paymentsCount: chargesSucceeded.length > 0 ? chargesSucceeded.length : payments.length,
                payoutsCount: payouts.length,
                lastSyncedAt: Date.now()
            };

            hitpayDashboardCache.data = result;
            hitpayDashboardCache.fetchedAt = Date.now();
            return result;
        } catch (err) {
            console.error('[HitPay Dashboard Fetch Error]:', err.message);
            return hitpayDashboardCache.data || {
                configured: true,
                error: err.message,
                payments: [],
                payouts: [],
                totalCollectedRM: null,
                totalNetRM: null,
                totalFeesRM: null,
                totalPaidOutRM: '0.00',
                totalPendingPayoutRM: '0.00',
                paymentsCount: 0,
                payoutsCount: 0,
                lastSyncedAt: null
            };
        } finally {
            hitpayDashboardCache.inFlight = null;
        }
    })();

    return hitpayDashboardCache.inFlight;
}

// -------------------------------------------------------------
// PWA ASSETS & TEMPLATES (DARK OBSIDIAN + ELECTRIC LIME TELEMETRY)
// -------------------------------------------------------------
const PWA_MANIFEST = {
    name: "Wasap Clear Monitor",
    short_name: "Wasap Clear",
    description: "Dark Obsidian & Electric Lime Telemetry Dashboard for Wasap Clear Bot",
    start_url: "/",
    display: "standalone",
    background_color: "#0A0B08",
    theme_color: "#0A0B08",
    orientation: "portrait",
    icons: [
        {
            src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' rx='128' fill='%230A0B08'/%3E%3Ccircle cx='256' cy='256' r='180' fill='none' stroke='%23C6FF00' stroke-width='36' stroke-dasharray='800' stroke-dashoffset='120'/%3E%3Cpath d='M190 260 L240 310 L330 200' fill='none' stroke='%23C6FF00' stroke-width='40' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E",
            sizes: "192x192 512x512",
            type: "image/svg+xml",
            purpose: "any maskable"
        }
    ]
};

const ADMIN_PWA_MANIFEST = {
    name: "Wasap Clear Admin",
    short_name: "WC Admin",
    description: "Real-Time SaaS Admin Console for Wasap Clear",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    background_color: "#0A0B08",
    theme_color: "#0A0B08",
    orientation: "portrait",
    icons: [
        {
            src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' rx='128' fill='%230A0B08'/%3E%3Ccircle cx='256' cy='256' r='180' fill='none' stroke='%23C6FF00' stroke-width='36' stroke-dasharray='800' stroke-dashoffset='120'/%3E%3Cpath d='M190 260 L240 310 L330 200' fill='none' stroke='%23C6FF00' stroke-width='40' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E",
            sizes: "192x192 512x512",
            type: "image/svg+xml",
            purpose: "any maskable"
        }
    ]
};

const PWA_SW = `
const CACHE_NAME = 'statusclear-pwa-v9';
const ASSETS = ['/', '/admin', '/manifest.json', '/admin-manifest.json'];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
    self.skipWaiting();
});

self.addEventListener('activate', (e) => {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
    self.clients.claim();
});

self.addEventListener('fetch', (e) => {
    if (e.request.url.includes('/api/')) {
        return; // Always network for API
    }
    e.respondWith(
        fetch(e.request).catch(() => caches.match(e.request))
    );
});
`;

const { FRONT_WEB_HTML, ADMIN_WEB_HTML, PRIVACY_HTML, TERMS_HTML } = require('./web_views');

// -------------------------------------------------------------
// OWASP TOP 10 SECURITY, OTP, SESSION & UPLOAD HELPERS
// -------------------------------------------------------------
let waConnectionState = {
    status: 'connecting',
    qr: null,
    pairingCode: null,
    phone: null,
    connectedAt: null,
    lastError: null
};
const waDebugLogs = [];
function pushWaDebugLog(event, detail = '') {
    try {
        waDebugLogs.unshift({
            ts: new Date().toISOString(),
            event: String(event || ''),
            detail: String(detail || '').slice(0, 300)
        });
        if (waDebugLogs.length > 50) waDebugLogs.length = 50;
    } catch {}
}

const WEB_UPLOAD_DIR = path.join(TEMP_DIR, 'web_uploads');
if (!fs.existsSync(WEB_UPLOAD_DIR)) {
    fs.mkdirSync(WEB_UPLOAD_DIR, { recursive: true });
}

const SESSION_SECRET = (process.env.SESSION_SECRET || '').trim() || crypto
    .createHash('sha256')
    .update(`${ADMIN_PIN}|${CHIP_API_KEY || 'statusclear_key'}|${DATA_DIR}`)
    .digest('hex');

const WEB_COOKIE_NAME = 'cs_web_session';
const ADMIN_COOKIE_NAME = 'cs_admin_session';

const webOtpStore = new Map();        // phone -> { otp, expiresAt, lastSentAt, attempts }
const otpIpRateLimit = new Map();     // ip -> [timestamps]
const adminLoginAttempts = new Map(); // ip -> { count, lockedUntil }

function escapeHtml(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function sanitizeObject(obj, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 8) return obj;
    if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; i++) {
            obj[i] = sanitizeObject(obj[i], depth + 1);
        }
        return obj;
    }
    const clean = {};
    for (const key of Object.keys(obj)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        clean[key] = sanitizeObject(obj[key], depth + 1);
    }
    return clean;
}

function normalizeMalaysianWebPhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('01')) {
        digits = '60' + digits.slice(1);
    }
    if (!/^601[0-9]{8,9}$/.test(digits)) return null;
    return digits;
}

function parseCookies(req) {
    const out = {};
    const header = req.headers.cookie || '';
    if (!header) return out;
    header.split(';').forEach(part => {
        const idx = part.indexOf('=');
        if (idx <= 0) return;
        const k = part.slice(0, idx).trim();
        const v = part.slice(idx + 1).trim();
        if (k && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
            try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
        }
    });
    return out;
}

function signSessionToken(payloadObj) {
    const nonce = crypto.randomBytes(32).toString('hex');
    const b64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const data = `${nonce}.${b64}`;
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    return `${data}.${sig}`;
}

function verifySessionToken(token) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [nonce, b64, sig] = parts;
    if (!nonce || !b64 || !sig) return null;
    const data = `${nonce}.${b64}`;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
        const parsed = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
        if (!parsed || typeof parsed !== 'object') return null;
        if (parsed.exp && Date.now() > parsed.exp) return null;
        return parsed;
    } catch {
        return null;
    }
}

function isHttpsRequest(req) {
    return !!(req.secure || String(req.headers['x-forwarded-proto'] || '').toLowerCase().includes('https'));
}

function setSessionCookie(req, res, name, token, maxAgeSec) {
    const parts = [
        `${name}=${encodeURIComponent(token)}`,
        'HttpOnly',
        'SameSite=Strict',
        'Path=/',
        `Max-Age=${maxAgeSec}`
    ];
    if (isHttpsRequest(req)) parts.push('Secure');
    res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res, name) {
    const parts = [
        `${name}=`,
        'HttpOnly',
        'SameSite=Strict',
        'Path=/',
        'Max-Age=0'
    ];
    if (isHttpsRequest(req)) parts.push('Secure');
    res.append('Set-Cookie', parts.join('; '));
}

function getClientIp(req) {
    return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

function verifyCsrf(req, res, next) {
    const xrw = String(req.get('X-Requested-With') || '');
    if (xrw !== 'XMLHttpRequest') {
        return res.status(403).json({ error: 'Permintaan ditolak (CSRF header tidak sah).' });
    }
    const host = String(req.headers.host || '').toLowerCase();
    const origin = req.get('Origin') || '';
    const referer = req.get('Referer') || '';
    const checkHeader = origin || referer;
    if (checkHeader && host) {
        try {
            const parsedHost = new URL(checkHeader).host.toLowerCase();
            if (parsedHost !== host) {
                return res.status(403).json({ error: 'Permintaan ditolak (Origin tidak sepadan).' });
            }
        } catch {
            return res.status(403).json({ error: 'Permintaan ditolak (Origin tidak sah).' });
        }
    }
    return next();
}

function verifyAdminCodeTimingSafe(inputCode) {
    const a = crypto.createHash('sha256').update(String(inputCode || '').trim()).digest();
    const b = crypto.createHash('sha256').update(String(ADMIN_PIN || '').trim()).digest();
    return crypto.timingSafeEqual(a, b);
}

function detectMagicBytesMedia(filePath) {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(16);
    try {
        const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
        if (bytesRead < 8) return null;

        // JPEG: FF D8 FF
        if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) {
            return { mediaType: 'photo', isHeic: false, ext: '.jpg' };
        }
        // PNG: 89 50 4E 47
        if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) {
            return { mediaType: 'photo', isHeic: false, ext: '.png' };
        }
        // RIFF: WebP or AVI
        if (buf.toString('ascii', 0, 4) === 'RIFF' && bytesRead >= 12) {
            const riffType = buf.toString('ascii', 8, 12);
            if (riffType === 'WEBP') return { mediaType: 'photo', isHeic: false, ext: '.webp' };
            if (riffType === 'AVI ') return { mediaType: 'video', isHeic: false, ext: '.avi' };
        }
        // Matroska / WebM: 1A 45 DF A3
        if (buf[0] === 0x1A && buf[1] === 0x45 && buf[2] === 0xDF && buf[3] === 0xA3) {
            return { mediaType: 'video', isHeic: false, ext: '.mkv' };
        }
        // ISO Base Media (MP4 / MOV / M4V / 3GP / HEIC / AVIF): bytes 4..7 == 'ftyp'
        if (buf.toString('ascii', 4, 8) === 'ftyp' && bytesRead >= 12) {
            const brand = buf.toString('ascii', 8, 12).toLowerCase();
            if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand)) {
                return { mediaType: 'photo', isHeic: true, ext: '.heic' };
            }
            if (['avif', 'avis'].includes(brand)) {
                return { mediaType: 'photo', isHeic: false, ext: '.avif' };
            }
            return { mediaType: 'video', isHeic: false, ext: '.mp4' };
        }
        return null;
    } finally {
        fs.closeSync(fd);
    }
}

const webUploadMulter = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, WEB_UPLOAD_DIR),
        filename: (req, file, cb) => cb(null, crypto.randomUUID())
    }),
    limits: {
        fileSize: 250 * 1024 * 1024,
        files: 1
    }
});

function buildWebUserProfile(phone) {
    const users = loadUsers();
    const u = users[phone] || Object.values(users).find(rec => rec && rec.phone === phone) || null;
    if (u) normalizeUserTiers(u);
    const isSuper = isSuperAdminSender(null, `${phone}@s.whatsapp.net`, u);
    const isSub = hasWaAccess(u, isSuper) || hasTtAccess(u, isSuper) || isSuper;
    const daily = u ? ensureDailyFreeUsage(u) : { date: getTodayMalaysiaDate(), videos: 0, photos: 0 };
    const expMs = u ? (u.waExpiredAt || u.expiredAt || null) : null;
    const confirmedName = (u?.realName && validateCustomerFullName(u.realName).valid) ? u.realName : '';
    return {
        phone,
        name: u?.name || phone,
        realName: confirmedName,
        hasRealName: !!confirmedName,
        isSubscribed: isSub,
        isSuperAdmin: isSuper,
        expiryDate: (isSub && expMs && !isSuper) ? new Date(expMs).toLocaleDateString('ms-MY') : (isSuper ? 'Tanpa Had (Superadmin)' : null),
        freeRemaining: {
            videos: isSub ? 999 : Math.max(0, 1 - (daily.videos || 0)),
            photos: isSub ? 999 : Math.max(0, 1 - (daily.photos || 0))
        },
        webUploads: u?.webUploads || 0
    };
}

async function verifyChipWebhookIntegrity(req, purchaseId) {
    const pubKey = (process.env.CHIP_WEBHOOK_PUBLIC_KEY || '').trim();
    const sigHeader = req.get('X-Signature') || req.get('x-signature') || '';
    if (pubKey && sigHeader && req.rawBody) {
        try {
            const verifier = crypto.createVerify('RSA-SHA256');
            verifier.update(req.rawBody);
            verifier.end();
            const isValidSig = verifier.verify(pubKey, sigHeader, 'base64');
            if (!isValidSig) {
                console.error('[CHIP Webhook Security] Tandatangan RSA-SHA256 tidak sah!');
                return { verified: false, reason: 'invalid_signature' };
            }
        } catch (sigErr) {
            console.error('[CHIP Webhook Security] Ralat pengesahan tandatangan:', sigErr.message);
            return { verified: false, reason: 'signature_error' };
        }
    }

    if (!CHIP_API_KEY || !purchaseId) {
        return { verified: false, reason: 'missing_api_key_or_id' };
    }

    try {
        const resp = await fetch(`${CHIP_API_URL}${encodeURIComponent(String(purchaseId))}/`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${CHIP_API_KEY}`,
                'Accept': 'application/json'
            }
        });
        if (!resp.ok) {
            console.error(`[CHIP Webhook Security] Semakan API CHIP gagal (${resp.status}) untuk ${purchaseId}`);
            return { verified: false, reason: 'chip_api_error' };
        }
        const verifiedPurchase = await resp.json();
        const apiStatus = String(verifiedPurchase.status || '').toLowerCase();
        const apiTotal = Number(verifiedPurchase.purchase?.total ?? verifiedPurchase.payment?.amount ?? 0);
        if (apiStatus !== 'paid' || apiTotal < 1199) {
            console.error(`[CHIP Webhook Security] Status/jumlah tidak sah dari CHIP API: status=${apiStatus}, total=${apiTotal}`);
            return { verified: false, reason: 'unpaid_or_underpaid' };
        }
        return { verified: true, purchase: verifiedPurchase };
    } catch (err) {
        console.error('[CHIP Webhook Security] Ralat rangkaian semakan CHIP API:', err.message);
        return { verified: false, reason: 'network_error' };
    }
}


const adminSseClients = new Set();
let adminSseThrottleTimer = null;

function notifyAdminStream(reason = 'update') {
    if (adminSseClients.size === 0) return;
    if (adminSseThrottleTimer) return;
    adminSseThrottleTimer = setTimeout(() => {
        adminSseThrottleTimer = null;
        const payload = `event: update\ndata: ${JSON.stringify({ reason, ts: Date.now() })}\n\n`;
        for (const clientRes of adminSseClients) {
            try {
                clientRes.write(payload);
            } catch {
                adminSseClients.delete(clientRes);
            }
        }
    }, 350);
    if (adminSseThrottleTimer.unref) adminSseThrottleTimer.unref();
}

const chipDashboardCache = { data: null, fetchedAt: 0, inFlight: null };

async function fetchChipDashboardData(force = false) {
    if (!CHIP_API_KEY || !CHIP_BRAND_ID) {
        return { configured: false, transactions: [], newlyActivated: 0, lastSyncedAt: null };
    }
    const now = Date.now();
    if (!force && chipDashboardCache.data && (now - chipDashboardCache.fetchedAt) < 30000) {
        return chipDashboardCache.data;
    }
    if (chipDashboardCache.inFlight && !force) {
        return chipDashboardCache.inFlight;
    }

    const runner = (async () => {
        const transactions = [];
        let newlyActivated = 0;
        let chipClientsCount = 0;
        let lastApiError = null;
        try {
            const processed = loadProcessedPayments();
            const st = loadStats();
            const pendingList = Array.isArray(st.pendingChipPurchases) ? st.pendingChipPurchases : [];
            const stillPending = [];

            // 1. Semak setiap pending purchase ID melalui GET /api/v1/purchases/{id}/ (endpoint rasmi CHIP)
            for (const item of pendingList.slice(0, 40)) {
                if (!item || !item.id) continue;
                if (processed.has(item.id)) continue;
                try {
                    const resp = await fetch(`${CHIP_API_URL}${encodeURIComponent(String(item.id))}/`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${CHIP_API_KEY}`,
                            'Accept': 'application/json'
                        }
                    });
                    if (!resp.ok) {
                        stillPending.push(item);
                        continue;
                    }
                    const p = await resp.json();
                    const status = String(p.status || '').toLowerCase();
                    if (status === 'paid') {
                        const totalCents = p.purchase?.total ?? p.payment?.amount ?? 1199;
                        const grossAmount = Number(((Number(totalCents) || 0) / 100).toFixed(2));
                        const paymentMethod = String(p.transaction_data?.payment_method || p.payment?.payment_method || 'CHIP Asia');
                        const rawFee = p.payment?.fee_amount ?? p.transaction_data?.fee_amount ?? null;
                        const chipFee = (rawFee != null && !isNaN(Number(rawFee)))
                            ? Number((Number(rawFee) / 100).toFixed(2))
                            : (/fpx/i.test(paymentMethod) ? 1.00 : Number((grossAmount * 0.01).toFixed(2)));
                        const netAmount = Number(Math.max(0, grossAmount - chipFee).toFixed(2));
                        const paidAtSec = p.payment?.paid_on || p.updated_on || p.created_on;
                        const tsIso = paidAtSec ? new Date(Number(paidAtSec) * 1000).toISOString() : new Date().toISOString();
                        const phone = String(item.phone || p.purchase?.metadata?.phone || p.client?.phone || '').replace(/[^0-9tg_]/g, '');

                        transactions.push({
                            paymentId: item.id,
                            invoiceRef: item.invoiceRef || p.reference || '',
                            buyerName: formatTitleCaseName(p.client?.full_name || 'Pelanggan', phone),
                            buyerPhone: phone || '-',
                            amount: grossAmount.toFixed(2),
                            feeAmount: chipFee.toFixed(2),
                            netAmount: netAmount.toFixed(2),
                            paymentType: `CHIP Asia (${paymentMethod})`,
                            timestamp: tsIso
                        });

                        if (phone) {
                            await processCompletedPayment({
                                paymentId: item.id,
                                referenceNumber: `${phone}|${item.planType || 'WA'}|${item.days || 30}`,
                                customerName: p.client?.full_name || '',
                                realName: p.client?.full_name || '',
                                paymentType: `CHIP Asia (${paymentMethod})`,
                                amountPaid: grossAmount,
                                feeAmount: chipFee,
                                invoiceRef: item.invoiceRef || p.reference || ''
                            });
                            processed.add(item.id);
                            newlyActivated += 1;
                        }
                    } else if (status === 'created' || status === 'pending_execute' || status === 'viewed') {
                        stillPending.push(item);
                    }
                } catch {
                    stillPending.push(item);
                }
            }

            if (pendingList.length !== stillPending.length) {
                const stFresh = loadStats();
                stFresh.pendingChipPurchases = stillPending;
                saveStats(stFresh);
            }

            // 2. Semak senarai pelanggan CHIP melalui GET /api/v1/clients/ (endpoint rasmi CHIP)
            try {
                const cResp = await fetch('https://gate.chip-in.asia/api/v1/clients/', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${CHIP_API_KEY}`,
                        'Accept': 'application/json'
                    }
                });
                if (cResp.ok) {
                    const cJson = await cResp.json();
                    const cResults = Array.isArray(cJson.results) ? cJson.results : (Array.isArray(cJson) ? cJson : []);
                    chipClientsCount = cResults.length;
                } else {
                    const errTxt = await cResp.text().catch(() => '');
                    lastApiError = `CHIP Clients API ${cResp.status}: ${errTxt.slice(0, 140)}`;
                }
            } catch (cErr) {
                lastApiError = cErr.message;
            }

            const result = {
                configured: true,
                transactions,
                newlyActivated,
                chipClientsCount,
                lastSyncedAt: new Date().toISOString(),
                error: lastApiError
            };
            chipDashboardCache.data = result;
            chipDashboardCache.fetchedAt = Date.now();
            return result;
        } catch (err) {
            console.error('[CHIP Dashboard Sync Error]:', err.message);
            return chipDashboardCache.data || { configured: true, transactions: [], newlyActivated: 0, chipClientsCount: 0, lastSyncedAt: null, error: err.message };
        } finally {
            chipDashboardCache.inFlight = null;
        }
    })();

    if (!force) chipDashboardCache.inFlight = runner;
    return runner;
}

async function recoverSubscribersFromHitPay(force = false) {
    if (!HITPAY_API_KEY) {
        return { configured: false, totalPayments: 0, restored: 0, updatedTx: 0 };
    }
    try {
        const hitpayData = await fetchHitPayDashboardData(force);
        const payments = Array.isArray(hitpayData.payments) ? hitpayData.payments : [];
        const users = loadUsers();
        const stats = loadStats();
        if (!Array.isArray(stats.transactions)) stats.transactions = [];
        const txSeen = new Set(stats.transactions.map(t => t.paymentId || t.invoiceRef || `${t.buyerPhone}_${t.timestamp}_${t.amount}`));

        let restored = 0;
        let usersChanged = false;
        let txAdded = 0;

        for (const p of payments) {
            const txKey = p.paymentId || p.id || `${p.buyerPhone}_${p.timestamp}_${p.amount}`;
            if (!txSeen.has(txKey)) {
                txSeen.add(txKey);
                stats.transactions.push({
                    paymentId: p.paymentId || p.id || txKey,
                    buyerName: formatTitleCaseName(p.buyerName, p.buyerPhone),
                    buyerPhone: p.buyerPhone || '-',
                    amount: p.amount,
                    feeAmount: p.feeAmount,
                    netAmount: p.netAmount,
                    paymentType: p.paymentType || 'HitPay',
                    timestamp: p.timestamp,
                    referenceNumber: p.referenceNumber || ''
                });
                txAdded += 1;
            }

            const rawPhone = String(p.buyerPhone || '').trim();
            if (!rawPhone || rawPhone === '-') continue;
            const phone = rawPhone.startsWith('tg_') ? rawPhone : normalizeIdentifier(rawPhone);
            if (!phone || phone.length < 6) continue;

            const paidMs = p.timestamp ? new Date(p.timestamp).getTime() : 0;
            if (!paidMs || isNaN(paidMs)) continue;

            const refParts = String(p.referenceNumber || '').split('|');
            const days = (refParts.length >= 3 ? parseInt(refParts[2], 10) : parseInt(refParts[1], 10)) || 30;
            const targetExpiry = paidMs + days * 24 * 60 * 60 * 1000;
            const cleanName = p.buyerName && !isGenericDisplayName(p.buyerName) ? formatTitleCaseName(p.buyerName, phone) : '';

            let u = users[phone] || Object.values(users).find(rec => rec && rec.phone === phone);
            if (!u) {
                const finalName = cleanName || phone;
                u = normalizeUserTiers({
                    phone,
                    name: finalName,
                    realName: cleanName || null,
                    source: phone.startsWith('tg_') ? 'telegram' : 'whatsapp',
                    status: targetExpiry > Date.now() ? 'ACTIVE' : 'EXPIRED',
                    createdAt: paidMs,
                    registeredAt: new Date(paidMs).toISOString(),
                    subscribedAt: new Date(paidMs).toISOString(),
                    waExpiredAt: targetExpiry,
                    expiredAt: targetExpiry,
                    subscriptionExpiry: targetExpiry,
                    refCode: generateReferralCode(finalName, users),
                    paidReferrals: 0,
                    totalPaidReferrals: 0,
                    refSentToExisting: true
                });
                users[phone] = u;
                restored += 1;
                usersChanged = true;
            } else {
                normalizeUserTiers(u);
                if (cleanName && (!u.realName || isGenericDisplayName(u.name))) {
                    u.realName = cleanName;
                    u.name = cleanName;
                    usersChanged = true;
                }
                const curExp = Math.max(u.waExpiredAt || 0, u.expiredAt || 0, u.subscriptionExpiry || 0);
                if (targetExpiry > curExp) {
                    u.waExpiredAt = targetExpiry;
                    u.expiredAt = Math.max(targetExpiry, u.ttExpiredAt || 0);
                    u.subscriptionExpiry = targetExpiry;
                    u.subscribedAt = u.subscribedAt || new Date(paidMs).toISOString();
                    if (targetExpiry > Date.now()) u.status = 'ACTIVE';
                    restored += 1;
                    usersChanged = true;
                }
            }
        }

        if (usersChanged) saveUsers(users);
        if (txAdded > 0) saveStats(stats);
        console.log(`[HitPay Recovery] Disemak ${payments.length} transaksi HitPay -> ${restored} ahli dipulihkan/dikemaskini, ${txAdded} transaksi disimpan.`);
        return { configured: true, totalPayments: payments.length, restored, updatedTx: txAdded };
    } catch (err) {
        console.error('[HitPay Recovery Error]:', err.message);
        return { configured: true, totalPayments: 0, restored: 0, updatedTx: 0, error: err.message };
    }
}

async function syncChipInAsiaPurchases() {
    if (!CHIP_API_KEY) {
        return { success: false, synced: 0, restored: 0, message: 'CHIP_API_KEY belum dikonfigurasikan.' };
    }
    let restored = 0;
    let checked = 0;
    const cutoffMs = Date.now() - 35 * 24 * 60 * 60 * 1000;

    try {
        const resp = await fetch(CHIP_API_URL, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${CHIP_API_KEY}`,
                'Accept': 'application/json'
            }
        });

        if (resp.ok) {
            const json = await resp.json();
            const results = Array.isArray(json.results) ? json.results : (Array.isArray(json) ? json : []);
            const users = loadUsers();
            let changed = false;

            for (const p of results) {
                if (String(p.status || '').toLowerCase() !== 'paid') continue;
                checked += 1;
                const paidSec = p.payment?.paid_on || p.updated_on || p.created_on;
                const paidMs = paidSec ? Number(paidSec) * 1000 : Date.now();
                if (paidMs < cutoffMs) continue;

                const meta = p.purchase?.metadata || p.metadata || {};
                const rawPhone = meta.phone || p.client?.phone || (String(p.reference || '').split('|')[0]) || '';
                const phone = String(rawPhone).startsWith('tg_') ? String(rawPhone) : normalizeIdentifier(rawPhone);
                if (!phone || phone.length < 6) continue;

                const targetExpiry = paidMs + 30 * 24 * 60 * 60 * 1000;
                let u = users[phone] || Object.values(users).find(rec => rec && rec.phone === phone);
                if (!u) {
                    const name = formatTitleCaseName(p.client?.full_name || 'Pelanggan', phone);
                    u = normalizeUserTiers({
                        phone,
                        name,
                        source: meta.platform === 'web' ? 'web' : 'whatsapp',
                        status: targetExpiry > Date.now() ? 'ACTIVE' : 'NEW',
                        createdAt: paidMs,
                        registeredAt: new Date(paidMs).toISOString(),
                        subscribedAt: new Date(paidMs).toISOString(),
                        waExpiredAt: targetExpiry,
                        expiredAt: targetExpiry,
                        subscriptionExpiry: targetExpiry,
                        refCode: generateReferralCode(name, users)
                    });
                    users[phone] = u;
                    restored += 1;
                    changed = true;
                } else {
                    normalizeUserTiers(u);
                    const curExp = Math.max(u.waExpiredAt || 0, u.expiredAt || 0, u.subscriptionExpiry || 0);
                    if (targetExpiry > curExp) {
                        u.waExpiredAt = targetExpiry;
                        u.expiredAt = Math.max(targetExpiry, u.ttExpiredAt || 0);
                        u.subscriptionExpiry = targetExpiry;
                        if (targetExpiry > Date.now()) u.status = 'ACTIVE';
                        restored += 1;
                        changed = true;
                        const processed = loadProcessedPayments();
                        if (p.id && !processed.has(p.id) && currentSock) {
                            markPaymentProcessed(p.id);
                            const amtStr = ((Number(p.purchase?.total ?? p.payment?.amount ?? 1199)) / 100).toFixed(2);
                            const expStr = new Date(targetExpiry).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
                            notifyAdmins(
                                currentSock,
                                `✓ *Notifikasi Jualan Wasap Clear (CHIP Sync)*\n\n` +
                                `• Pelanggan: *${u.name}* (${u.phone})\n` +
                                `• Pelan: *WhatsApp Status HD* (+30 Hari)\n` +
                                `• Jumlah: *RM ${amtStr}*\n` +
                                `• Tamat tempoh: ${expStr}`
                            ).catch(() => {});
                        }
                    }
                }
            }

            if (changed) saveUsers(users);
        }
    } catch (err) {
        console.error('[syncChipInAsiaPurchases Error]:', err.message);
    }

    const dashSync = await fetchChipDashboardData(true);
    restored += dashSync.newlyActivated || 0;
    return {
        success: true,
        checked,
        restored,
        chipClientsCount: dashSync.chipClientsCount || 0,
        transactionsCount: dashSync.transactions?.length || 0,
        lastSyncedAt: dashSync.lastSyncedAt || new Date().toISOString()
    };
}

// -------------------------------------------------------------
// PELAYAN WEB RAILWAY & PENGENDALI WEBHOOK HITPAY
// -------------------------------------------------------------
const PORT = process.env.PORT || process.env.WEBHOOK_PORT || 3000;
let currentSock = null;
let httpServer = null;
let broadcastState = {
    running: false,
    sent: 0,
    failed: 0,
    total: 0,
    lastCompletedAt: null
};

const BROADCAST_DELAY_MS = 30000;

function startBackgroundBroadcast({ recipients, buildMessage, onComplete }) {
    if (broadcastState.running) {
        return { started: false, reason: 'already_running' };
    }
    broadcastState = {
        running: true,
        sent: 0,
        failed: 0,
        total: recipients.length,
        lastCompletedAt: null
    };

    (async () => {
        for (let i = 0; i < recipients.length; i++) {
            const u = recipients[i];
            try {
                const text = typeof buildMessage === 'function' ? buildMessage(u) : '';
                if (text) {
                    const isTgOnly = String(u.phone || '').startsWith('tg_');
                    if (!isTgOnly && currentSock && currentSock.user) {
                        const targetJid = u.jid || u.altJid || (String(u.phone).includes('@') ? u.phone : `${u.phone}@s.whatsapp.net`);
                        await sendCachedMessage(currentSock, targetJid, { text });
                        broadcastState.sent++;
                    } else if (u.telegramChatId && TELEGRAM_BOT_TOKEN) {
                        await sendTelegramMessage(u.telegramChatId, text.replace(/\*/g, ''));
                        broadcastState.sent++;
                    } else {
                        broadcastState.failed++;
                    }
                }
            } catch (sendErr) {
                broadcastState.failed++;
                console.error(`[Broadcast Queue] Gagal hantar ke ${u.phone}:`, sendErr.message);
            }
            if (i < recipients.length - 1) {
                await new Promise(r => setTimeout(r, BROADCAST_DELAY_MS));
            }
        }
        broadcastState.running = false;
        broadcastState.lastCompletedAt = Date.now();
        if (typeof onComplete === 'function') {
            try { await onComplete(broadcastState); } catch {}
        }
    })().catch(err => {
        console.error('[Broadcast Queue Error]:', err);
        broadcastState.running = false;
    });

    return { started: true, total: recipients.length };
}

function ensureHttpServer() {
    if (httpServer) return httpServer;

    const app = express();
    app.set('trust proxy', 1);
    app.disable('x-powered-by');

    // Global OWASP defensive HTTP headers
    app.use((req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        if (isHttpsRequest(req)) {
            res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }
        res.setHeader(
            'Content-Security-Policy',
            "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
        );
        next();
    });

    // Strict body limits + preserve rawBody for webhook signature verification
    app.use(express.json({
        limit: '64kb',
        verify: (req, res, buf) => { req.rawBody = buf; }
    }));
    app.use(express.urlencoded({
        extended: false,
        limit: '64kb',
        verify: (req, res, buf) => { req.rawBody = buf; }
    }));

    // Prototype pollution guard
    app.use((req, res, next) => {
        if (req.body && typeof req.body === 'object') req.body = sanitizeObject(req.body);
        if (req.query && typeof req.query === 'object') req.query = sanitizeObject(req.query);
        next();
    });

    // Legacy WhatsApp payment return redirects
    const paymentReturnPaths = [
        '/payment-success', '/payment/success', '/success',
        '/payment-cancel', '/payment/cancel', '/cancel',
        '/payment-failure', '/payment/failure', '/failure',
        '/redirect', '/webhook/chip', '/webhook/hitpay'
    ];
    app.get(paymentReturnPaths, (req, res) => {
        const statusParam = String(req.query.status || '').toLowerCase();
        const paidParam = String(req.query.paid || '');
        const isCancelOrFail = /(cancel|fail)/i.test(req.path) || paidParam === '0' || /(cancel|fail|error)/i.test(statusParam);
        return res.redirect(302, getWhatsAppReturnUrl(isCancelOrFail ? 'cancel' : 'success'));
    });

    // Public Front Web Portal (/)
    app.get('/', (req, res) => {
        if (req.query && Object.prototype.hasOwnProperty.call(req.query, 'paid')) {
            const isCancel = String(req.query.paid) === '0';
            return res.redirect(302, getWhatsAppReturnUrl(isCancel ? 'cancel' : 'success'));
        }
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).type('html').send(FRONT_WEB_HTML);
    });

    // Dedicated Admin Panel (/admin)
    app.get('/admin', (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).type('html').send(ADMIN_WEB_HTML);
    });

    // Malaysian PDPA 2010 Privacy & Terms Standalone Routes
    app.get('/privacy', (req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.status(200).type('html').send(PRIVACY_HTML);
    });
    app.get('/terms', (req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.status(200).type('html').send(TERMS_HTML);
    });

    // PWA Manifest, Service Worker & Health Check
    app.get('/manifest.json', (req, res) => res.type('application/manifest+json').send(JSON.stringify(PWA_MANIFEST)));
    app.get('/admin-manifest.json', (req, res) => res.type('application/manifest+json').send(JSON.stringify(ADMIN_PWA_MANIFEST)));
    app.get('/sw.js', (req, res) => res.type('application/javascript').send(PWA_SW));
    app.get('/health', (req, res) => {
        res.json({
            status: 'ok',
            bot: BOT_NAME,
            uptime: Math.floor(process.uptime()),
            botConnected: !!(currentSock && currentSock.user && waConnectionState.status === 'connected'),
            chipConfigured: !!(CHIP_API_KEY && CHIP_BRAND_ID),
            webhookUrl: `${PUBLIC_BASE_URL}/webhook/chip`
        });
    });

    // ---------------------------------------------------------
    // AUTH MIDDLEWARE (WEB USER & ADMIN)
    // ---------------------------------------------------------
    const requireWebAuth = (req, res, next) => {
        const cookies = parseCookies(req);
        const session = verifySessionToken(cookies[WEB_COOKIE_NAME]);
        if (!session || session.role !== 'web' || !/^601[0-9]{8,9}$/.test(String(session.phone || ''))) {
            return res.status(401).json({ error: 'Sesi tamat. Sila log masuk semula menggunakan WhatsApp OTP.' });
        }
        req.webUser = { phone: session.phone };
        return next();
    };

    const requireAdminAuth = (req, res, next) => {
        const cookies = parseCookies(req);
        const session = verifySessionToken(cookies[ADMIN_COOKIE_NAME]);
        if (!session || session.role !== 'admin') {
            return res.status(401).json({ error: 'Akses admin diperlukan.' });
        }
        req.adminSession = session;
        return next();
    };

    // ---------------------------------------------------------
    // FRONT WEB API (/api/web/*)
    // ---------------------------------------------------------
    app.post('/api/web/request-otp', verifyCsrf, async (req, res) => {
        try {
            const ip = getClientIp(req);
            const now = Date.now();
            const recentIpReqs = (otpIpRateLimit.get(ip) || []).filter(ts => now - ts < 10 * 60 * 1000);
            if (recentIpReqs.length >= 5) {
                return res.status(429).json({ error: 'Terlalu banyak permintaan kod OTP. Sila cuba lagi selepas 10 minit.' });
            }

            const phone = normalizeMalaysianWebPhone(req.body?.phone);
            if (!phone) {
                return res.status(400).json({ error: 'Nombor WhatsApp Malaysia tidak sah. Contoh: 0123456789 atau 60123456789.' });
            }

            const existingOtp = webOtpStore.get(phone);
            if (existingOtp && (now - existingOtp.lastSentAt) < 60 * 1000) {
                const waitSec = Math.ceil((60 * 1000 - (now - existingOtp.lastSentAt)) / 1000);
                return res.status(429).json({ error: `Sila tunggu ${waitSec} saat sebelum meminta kod baharu.` });
            }

            if (!currentSock || !currentSock.user) {
                return res.status(503).json({ error: 'Bot WhatsApp sedang menyambung. Sila cuba sebentar lagi.' });
            }

            const otp = String(crypto.randomInt(100000, 1000000));
            const targetJid = `${phone}@s.whatsapp.net`;
            const otpMsg =
                `🔐 *Kod Pengesahan Wasap Clear Web:* *${otp}*\n\n` +
                `Masukkan kod ini di laman web untuk log masuk (sah selama 5 minit). Jangan kongsi kod ini dengan sesiapa.`;

            await sendCachedMessage(currentSock, targetJid, { text: otpMsg });

            recentIpReqs.push(now);
            otpIpRateLimit.set(ip, recentIpReqs);
            webOtpStore.set(phone, {
                otp,
                expiresAt: now + 5 * 60 * 1000,
                lastSentAt: now,
                attempts: 0
            });

            return res.json({ success: true, phone });
        } catch (err) {
            console.error('[Web OTP Request Error]:', err);
            return res.status(500).json({ error: 'Gagal menghantar kod OTP ke WhatsApp. Pastikan nombor WhatsApp anda aktif.' });
        }
    });

    app.post('/api/web/verify-otp', verifyCsrf, (req, res) => {
        const phone = normalizeMalaysianWebPhone(req.body?.phone);
        const otpInput = String(req.body?.otp || '').trim();
        if (!phone || !/^[0-9]{6}$/.test(otpInput)) {
            return res.status(400).json({ error: 'Format nombor telefon atau kod 6-digit tidak sah.' });
        }

        const record = webOtpStore.get(phone);
        if (!record) {
            return res.status(400).json({ error: 'Kod OTP tidak ditemui atau telah tamat tempoh. Sila minta kod baharu.' });
        }
        if (Date.now() > record.expiresAt) {
            webOtpStore.delete(phone);
            return res.status(400).json({ error: 'Kod OTP telah tamat tempoh (5 minit). Sila minta kod baharu.' });
        }

        const a = Buffer.from(otpInput, 'utf8');
        const b = Buffer.from(record.otp, 'utf8');
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            record.attempts += 1;
            if (record.attempts >= 5) {
                webOtpStore.delete(phone);
                return res.status(429).json({ error: 'Terlalu banyak percubaan salah. Kod OTP telah dibatalkan — sila minta kod baharu.' });
            }
            return res.status(400).json({ error: `Kod OTP tidak tepat. Baki percubaan: ${5 - record.attempts}.` });
        }

        webOtpStore.delete(phone);

        // Upsert verified user into shared DATA_DIR database
        const users = loadUsers();
        let user = users[phone] || Object.values(users).find(u => u && u.phone === phone);
        const nowIso = new Date().toISOString();
        if (!user) {
            user = normalizeUserTiers({
                phone,
                name: phone,
                source: 'web',
                status: 'NEW',
                createdAt: Date.now(),
                registeredAt: nowIso,
                lastWebLoginAt: nowIso,
                webUploads: 0,
                expiredAt: null,
                waExpiredAt: null,
                ttExpiredAt: null,
                subscriptionExpiry: null,
                dailyFreeUsage: { date: getTodayMalaysiaDate(), videos: 0, photos: 0 },
                refCode: generateReferralCode(phone, users),
                referredBy: null,
                paidReferrals: 0,
                totalPaidReferrals: 0,
                refSentToExisting: false,
                reminded3Days: false,
                jid: `${phone}@s.whatsapp.net`,
                altJid: null
            });
            users[phone] = user;
        } else {
            normalizeUserTiers(user);
            if (!user.source) user.source = 'whatsapp';
            if (!user.registeredAt) user.registeredAt = nowIso;
            user.lastWebLoginAt = nowIso;
            user.webUploads = user.webUploads || 0;
            user.subscriptionExpiry = user.waExpiredAt || user.expiredAt || null;
            if (!user.jid) user.jid = `${phone}@s.whatsapp.net`;
            ensureDailyFreeUsage(user);
        }
        saveUsers(users);

        const token = signSessionToken({
            role: 'web',
            phone,
            exp: Date.now() + 7 * 24 * 60 * 60 * 1000
        });
        setSessionCookie(req, res, WEB_COOKIE_NAME, token, 7 * 24 * 60 * 60);
        return res.json({ success: true, user: buildWebUserProfile(phone) });
    });

    app.get('/api/web/me', requireWebAuth, (req, res) => {
        return res.json({ success: true, user: buildWebUserProfile(req.webUser.phone) });
    });

    app.post('/api/web/logout', verifyCsrf, (req, res) => {
        clearSessionCookie(req, res, WEB_COOKIE_NAME);
        return res.json({ success: true });
    });

    app.post('/api/web/checkout', verifyCsrf, requireWebAuth, async (req, res) => {
        try {
            const phone = req.webUser.phone;
            const rawFullName = String(req.body?.fullName || '').trim();
            const nameCheck = validateCustomerFullName(rawFullName);
            if (!nameCheck.valid) {
                return res.status(400).json({ error: nameCheck.reason || 'Nama penuh wajib diisi sebelum ke gerbang pembayaran CHIP In Asia.' });
            }

            const users = loadUsers();
            let u = users[phone] || Object.values(users).find(rec => rec && rec.phone === phone);
            if (u) {
                u.realName = nameCheck.formatted;
                u.name = nameCheck.formatted;
                u.awaitingCheckoutName = null;
                users[u.phone || phone] = u;
                if (u.lid) users[u.lid] = u;
                saveUsers(users);
            }

            const checkout = await createChipCheckout({
                userKey: phone,
                phone,
                formattedName: nameCheck.formatted,
                planType: 'WA',
                planTitle: 'WhatsApp Status HD (30 Hari)',
                amountRM: '11.99',
                days: 30,
                platform: 'web',
                appliedRefCode: u?.referredByCode || '',
                successRedirect: `${PUBLIC_BASE_URL}/?payment=success`,
                cancelRedirect: `${PUBLIC_BASE_URL}/?payment=cancel`
            });
            return res.json({ success: true, checkoutUrl: checkout.checkout_url, invoiceRef: checkout.invoiceRef });
        } catch (err) {
            console.error('[Web Checkout Error]:', err);
            return res.status(500).json({ error: err.message || 'Gagal menjana pautan bayaran CHIP In Asia.' });
        }
    });

    app.post('/api/web/upload', verifyCsrf, requireWebAuth, (req, res) => {
        webUploadMulter.single('media')(req, res, async (uploadErr) => {
            if (uploadErr) {
                const msg = uploadErr.code === 'LIMIT_FILE_SIZE'
                    ? 'Saiz fail melebihi had maksimum 250MB.'
                    : (uploadErr.message || 'Muat naik gagal.');
                return res.status(400).json({ error: msg });
            }
            if (!req.file || !req.file.path) {
                return res.status(400).json({ error: 'Sila pilih fail video atau gambar untuk dimuat naik.' });
            }

            const uploadedPath = req.file.path;
            try {
                const detected = detectMagicBytesMedia(uploadedPath);
                if (!detected) {
                    if (fs.existsSync(uploadedPath)) { try { fs.unlinkSync(uploadedPath); } catch {} }
                    return res.status(400).json({ error: 'Jenis fail tidak disokong atau tidak sah. Sila muat naik fail video/gambar asli sahaja.' });
                }

                if (!currentSock || !currentSock.user) {
                    if (fs.existsSync(uploadedPath)) { try { fs.unlinkSync(uploadedPath); } catch {} }
                    return res.status(503).json({ error: 'Bot WhatsApp sedang menyambung. Sila cuba sebentar lagi.' });
                }

                const phone = req.webUser.phone;
                const users = loadUsers();
                const user = users[phone] || Object.values(users).find(u => u && u.phone === phone);
                if (user) normalizeUserTiers(user);
                const isSuper = isSuperAdminSender(null, `${phone}@s.whatsapp.net`, user);
                const isPaidOrAdmin = hasWaAccess(user, isSuper) || hasTtAccess(user, isSuper) || isSuper;

                if (!isPaidOrAdmin && user) {
                    const daily = ensureDailyFreeUsage(user);
                    if (detected.mediaType === 'photo' && daily.photos >= 1) {
                        if (fs.existsSync(uploadedPath)) { try { fs.unlinkSync(uploadedPath); } catch {} }
                        return res.status(403).json({ error: 'Kuota foto percuma hari ini (1/1) telah habis. Langgan RM11.99 / 30 Hari untuk akses tanpa had.' });
                    }
                    if (detected.mediaType === 'video' && daily.videos >= 1) {
                        if (fs.existsSync(uploadedPath)) { try { fs.unlinkSync(uploadedPath); } catch {} }
                        return res.status(403).json({ error: 'Kuota video percuma hari ini (1/1) telah habis. Langgan RM11.99 / 30 Hari untuk akses tanpa had.' });
                    }
                }

                const requestedMode = String(req.body?.mode || 'WA').toUpperCase();
                let safeMode = requestedMode === 'WASPLIT' ? 'WASPLIT' : 'WA';
                if (isSuper && (requestedMode === 'TT' || requestedMode === 'TTHDR')) {
                    safeMode = requestedMode;
                }

                const targetJid = user?.jid || `${phone}@s.whatsapp.net`;
                const userQueueState = getUserMediaQueue(phone);
                userQueueState.readyQueue.push({
                    source: 'web',
                    localFilePath: uploadedPath,
                    msg: null,
                    remoteJid: targetJid,
                    senderJid: targetJid,
                    userKey: phone,
                    userPhone: phone,
                    mediaType: detected.mediaType,
                    mode: detected.mediaType === 'photo' ? 'PHOTO' : safeMode,
                    isSuperAdmin: isSuper,
                    isHeicJob: !!detected.isHeic,
                    heicExt: detected.ext || '.heic',
                    sizeMB: (req.file.size / (1024 * 1024)).toFixed(1),
                    videoInputExt: detected.ext || '.mp4',
                    sock: currentSock,
                    queuedAt: Date.now()
                });

                processUserQueue(phone).catch(err => console.error('[Web processUserQueue Error]:', err));

                return res.json({
                    success: true,
                    message: `Fail berjaya dimuat naik dan dimasukkan ke dalam giliran. Video/gambar HD akan terus dihantar ke WhatsApp +${phone}.`,
                    queuePosition: userQueueState.readyQueue.length
                });
            } catch (err) {
                if (fs.existsSync(uploadedPath)) { try { fs.unlinkSync(uploadedPath); } catch {} }
                console.error('[Web Upload Error]:', err);
                return res.status(500).json({ error: 'Ralat semasa memproses fail muat naik.' });
            }
        });
    });

    // ---------------------------------------------------------
    // ADMIN API (/api/admin/*)
    // ---------------------------------------------------------
    app.post('/api/admin/login', verifyCsrf, (req, res) => {
        const ip = getClientIp(req);
        const now = Date.now();
        const attemptRec = adminLoginAttempts.get(ip) || { count: 0, lockedUntil: 0 };

        if (attemptRec.lockedUntil && now < attemptRec.lockedUntil) {
            const mins = Math.ceil((attemptRec.lockedUntil - now) / 60000);
            return res.status(429).json({ error: `Terlalu banyak cubaan log masuk gagal. IP dikunci selama ${mins} minit.` });
        }

        const code = String(req.body?.code || '').trim();
        if (!code || !verifyAdminCodeTimingSafe(code)) {
            attemptRec.count += 1;
            if (attemptRec.count >= 5) {
                attemptRec.lockedUntil = now + 15 * 60 * 1000;
                attemptRec.count = 0;
                adminLoginAttempts.set(ip, attemptRec);
                return res.status(429).json({ error: '5 cubaan gagal. Akses log masuk admin dikunci selama 15 minit.' });
            }
            adminLoginAttempts.set(ip, attemptRec);
            return res.status(401).json({ error: `Kod Akses Admin tidak sah. Baki cubaan: ${5 - attemptRec.count}.` });
        }

        adminLoginAttempts.delete(ip);
        const token = signSessionToken({
            role: 'admin',
            exp: now + 24 * 60 * 60 * 1000
        });
        setSessionCookie(req, res, ADMIN_COOKIE_NAME, token, 24 * 60 * 60);
        return res.json({ success: true });
    });

    app.post('/api/admin/logout', verifyCsrf, (req, res) => {
        clearSessionCookie(req, res, ADMIN_COOKIE_NAME);
        return res.json({ success: true });
    });

    app.get('/api/admin/stream', requireAdminAuth, (req, res) => {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        if (typeof res.flushHeaders === 'function') res.flushHeaders();

        res.write(`event: update\ndata: ${JSON.stringify({ reason: 'connected', ts: Date.now() })}\n\n`);
        adminSseClients.add(res);

        const pingTimer = setInterval(() => {
            try { res.write(': ping\n\n'); } catch {}
        }, 25000);
        if (pingTimer.unref) pingTimer.unref();

        req.on('close', () => {
            clearInterval(pingTimer);
            adminSseClients.delete(res);
        });
    });

    app.post('/api/admin/sync-chip', verifyCsrf, requireAdminAuth, async (req, res) => {
        try {
            const [chipRes, hpRes] = await Promise.all([
                syncChipInAsiaPurchases(),
                recoverSubscribersFromHitPay(true)
            ]);
            notifyAdminStream('chip_sync');
            const totalRestored = (chipRes.restored || 0) + (hpRes.restored || 0);
            return res.json({
                success: true,
                transactionsCount: (chipRes.transactionsCount || 0) + (hpRes.totalPayments || 0),
                chipClientsCount: chipRes.chipClientsCount || 0,
                hitpayPaymentsCount: hpRes.totalPayments || 0,
                newlyActivated: totalRestored,
                lastSyncedAt: chipRes.lastSyncedAt,
                message: `Sync selesai: ${hpRes.totalPayments || 0} transaksi HitPay & ${chipRes.chipClientsCount || 0} pelanggan CHIP disemak (${totalRestored} ahli dipulihkan).`
            });
        } catch (err) {
            return res.status(500).json({ error: err.message || 'Gagal sync CHIP/HitPay.' });
        }
    });

    async function bindUserLidOnWhatsApp(users, targetUser) {
        if (!targetUser || !targetUser.phone || String(targetUser.phone).startsWith('tg_') || !currentSock) return;
        try {
            const checkJid = targetUser.phone.includes('@') ? targetUser.phone : `${targetUser.phone}@s.whatsapp.net`;
            const [waUser] = await currentSock.onWhatsApp(checkJid);
            if (waUser && waUser.lid) {
                const cleanLid = normalizeIdentifier(waUser.lid);
                if (cleanLid) {
                    targetUser.lid = cleanLid;
                    users[cleanLid] = targetUser;
                    console.log(`[Admin LID Bind] ${targetUser.phone} -> ${cleanLid}`);
                }
            }
        } catch {}
    }

    app.post('/api/admin/restore-subscriber', verifyCsrf, requireAdminAuth, async (req, res) => {
        const rawPhone = String(req.body?.phone || '').trim();
        const targetPhone = rawPhone.startsWith('tg_') ? rawPhone : normalizeIdentifier(rawPhone);
        if (!targetPhone || targetPhone.length < 6) {
            return res.status(400).json({ error: 'Nombor WhatsApp tidak sah.' });
        }
        const days = Math.max(1, Math.min(3650, parseInt(req.body?.days, 10) || 30));
        const addMs = days * 24 * 60 * 60 * 1000;
        const now = Date.now();
        const users = loadUsers();
        let targetUser = users[targetPhone] || Object.values(users).find(u => u && (u.phone === targetPhone || u.lid === targetPhone));

        if (!targetUser) {
            const finalName = formatTitleCaseName(req.body?.name || '', targetPhone);
            targetUser = normalizeUserTiers({
                phone: targetPhone,
                name: finalName,
                source: 'whatsapp',
                status: 'ACTIVE',
                createdAt: now,
                registeredAt: new Date().toISOString(),
                subscribedAt: new Date().toISOString(),
                waExpiredAt: now + addMs,
                expiredAt: now + addMs,
                subscriptionExpiry: now + addMs,
                refCode: generateReferralCode(finalName, users),
                paidReferrals: 0,
                totalPaidReferrals: 0,
                refSentToExisting: true
            });
            users[targetPhone] = targetUser;
        } else {
            normalizeUserTiers(targetUser);
            const base = (targetUser.waExpiredAt && targetUser.waExpiredAt > now) ? targetUser.waExpiredAt : now;
            targetUser.waExpiredAt = base + addMs;
            targetUser.expiredAt = Math.max(targetUser.waExpiredAt, targetUser.ttExpiredAt || 0);
            targetUser.subscriptionExpiry = targetUser.waExpiredAt;
            targetUser.subscribedAt = targetUser.subscribedAt || new Date().toISOString();
            targetUser.status = 'ACTIVE';
        }
        await bindUserLidOnWhatsApp(users, targetUser);
        saveUsers(users);
        return res.json({
            success: true,
            message: `Akses ${targetUser.phone} dipulihkan (+${days} hari, tamat ${new Date(targetUser.waExpiredAt).toLocaleDateString('ms-MY')}).`
        });
    });

    app.get('/api/admin/dashboard', requireAdminAuth, async (req, res) => {
        applyPendingUserMigrations();
        const usersMap = loadUsers();
        const uniqueUsers = Object.values(usersMap).filter((u, i, arr) => u && u.phone && arr.findIndex(x => x && x.phone === u.phone) === i);
        const now = Date.now();
        const stats = loadStats();
        const todayMYT = getTodayMalaysiaDate();
        const [chipData, hitpayData] = await Promise.all([
            fetchChipDashboardData(false),
            fetchHitPayDashboardData(false)
        ]);

        let webUsersCount = 0;
        let waUsersCount = 0;
        let activeSubscribers = 0;

        const formattedUsers = uniqueUsers.map(u => {
            normalizeUserTiers(u);
            const src = u.source === 'web' ? 'web' : 'whatsapp';
            if (src === 'web') webUsersCount += 1; else waUsersCount += 1;
            const isAct = hasWaAccess(u, false) || hasTtAccess(u, false);
            if (isAct) activeSubscribers += 1;
            const daily = ensureDailyFreeUsage(u);
            const expMs = Number(u.waExpiredAt || u.expiredAt || 0);
            const expDateObj = (expMs && !isNaN(expMs) && expMs > now) ? new Date(expMs) : null;
            return {
                phone: u.phone,
                name: u.name || u.phone,
                source: src,
                isActive: isAct,
                expiryDate: (expDateObj && !isNaN(expDateObj.getTime())) ? expDateObj.toLocaleDateString('ms-MY') : null,
                dailyFreeUsage: { videos: daily.videos || 0, photos: daily.photos || 0 },
                lastWebLoginAt: u.lastWebLoginAt || null,
                webUploads: u.webUploads || 0
            };
        }).sort((a, b) => Number(b.isActive) - Number(a.isActive));

        // Merge CHIP live transactions + HitPay live payments + local stats.transactions (deduplicated)
        const txSeen = new Set();
        const mergedTransactions = [];
        for (const tx of [
            ...(chipData.transactions || []),
            ...(hitpayData.payments || []),
            ...(Array.isArray(stats.transactions) ? stats.transactions : [])
        ]) {
            const key = tx.paymentId || tx.invoiceRef || `${tx.buyerPhone}_${tx.timestamp}_${tx.amount}`;
            if (txSeen.has(key)) continue;
            txSeen.add(key);
            const fin = computeHitPayFeeAndNet(tx.amount, tx.feeAmount ?? tx.fees);
            mergedTransactions.push({
                ...tx,
                buyerName: formatTitleCaseName(tx.buyerName, tx.buyerPhone),
                amount: fin.gross,
                feeAmount: fin.fee,
                netAmount: fin.net
            });
        }
        mergedTransactions.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

        let grossRevenue = 0;
        let totalFees = 0;
        let netRevenue = 0;
        let todayRevenue = 0;
        const revByDay = new Map();
        const uploadsByDay = new Map();

        mergedTransactions.forEach(tx => {
            const g = parseFloat(tx.amount) || 0;
            const f = parseFloat(tx.feeAmount) || 0;
            const n = parseFloat(tx.netAmount) || 0;
            grossRevenue += g;
            totalFees += f;
            netRevenue += n;
            if (tx.timestamp) {
                const txDateMyt = new Date(tx.timestamp).toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
                if (txDateMyt === todayMYT) todayRevenue += g;
                revByDay.set(txDateMyt, (revByDay.get(txDateMyt) || 0) + g);
            }
        });

        const recentUploads = Array.isArray(stats.recentUploads) ? stats.recentUploads : [];
        recentUploads.forEach(u => {
            if (u.timestamp) {
                const uDateMyt = new Date(u.timestamp).toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
                uploadsByDay.set(uDateMyt, (uploadsByDay.get(uDateMyt) || 0) + 1);
            }
        });

        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
            const dateKey = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
            const label = d.toLocaleDateString('ms-MY', { day: '2-digit', month: 'short', timeZone: 'Asia/Kuala_Lumpur' });
            last7Days.push({
                date: dateKey,
                label,
                revenue: Number((revByDay.get(dateKey) || 0).toFixed(2)),
                uploads: uploadsByDay.get(dateKey) || 0
            });
        }

        let queuedJobs = 0;
        for (const st of userMediaQueues.values()) {
            queuedJobs += (st.readyQueue?.length || 0) + (st.pendingModeItems?.length || 0);
        }

        const mem = process.memoryUsage();
        const uptimeSec = Math.floor(process.uptime());
        const hrs = Math.floor(uptimeSec / 3600);
        const mins = Math.floor((uptimeSec % 3600) / 60);
        const botConnected = !!(currentSock && currentSock.user && waConnectionState.status === 'connected');
        const todayUploads = (stats.todayUploads && stats.todayUploads.date === todayMYT) ? stats.todayUploads.count : 0;
        let qrDataUrl = null;
        if (!botConnected && waConnectionState.qr) {
            try {
                qrDataUrl = await QRCode.toDataURL(waConnectionState.qr, { width: 260, margin: 2 });
            } catch {}
        }

        return res.json({
            overview: {
                totalUsers: uniqueUsers.length,
                webUsers: webUsersCount,
                whatsappUsers: waUsersCount,
                activeSubscribers,
                todayUploads,
                queuedJobs,
                botConnected,
                botStatus: waConnectionState.status,
                botPhone: waConnectionState.phone,
                grossRevenue: grossRevenue.toFixed(2),
                totalFees: totalFees.toFixed(2),
                netRevenue: netRevenue.toFixed(2),
                todayRevenue: todayRevenue.toFixed(2),
                paidOrders: mergedTransactions.length,
                chipLastSyncedAt: chipData.lastSyncedAt
            },
            last7Days,
            users: formattedUsers,
            recentUploads: recentUploads.slice(0, 50),
            transactions: mergedTransactions.slice(0, 50),
            referralLogs: loadReferralLogs().slice(0, 50),
            system: {
                botConnected,
                botStatus: waConnectionState.status,
                botPhone: waConnectionState.phone,
                pairingCode: waConnectionState.pairingCode,
                qr: waConnectionState.qr,
                qrDataUrl,
                lastError: waConnectionState.lastError,
                rssMB: (mem.rss / (1024 * 1024)).toFixed(1),
                heapMB: (mem.heapUsed / (1024 * 1024)).toFixed(1),
                uptimeText: `${hrs} jam ${mins} minit`,
                chipConfigured: !!(CHIP_API_KEY && CHIP_BRAND_ID),
                ffmpegBusy: globalFfmpegLock.busy,
                queuedJobs,
                waDebugLogs: waDebugLogs.slice(0, 30)
            }
        });
    });

    app.post('/api/admin/user-action', verifyCsrf, requireAdminAuth, async (req, res) => {
        const action = String(req.body?.action || '');
        const rawPhone = String(req.body?.phone || '').trim();
        const targetPhone = rawPhone.startsWith('tg_') ? rawPhone : normalizeIdentifier(rawPhone);
        if (!targetPhone || targetPhone.length < 5) {
            return res.status(400).json({ error: 'Nombor telefon tidak sah.' });
        }

        const users = loadUsers();

        if (action === 'addMember') {
            const days = Math.max(1, Math.min(3650, parseInt(req.body?.days, 10) || 30));
            const addMs = days * 24 * 60 * 60 * 1000;
            const now = Date.now();
            const customName = String(req.body?.name || '').trim();
            let targetUser = users[targetPhone] || Object.values(users).find(u => u && (u.phone === targetPhone || u.lid === targetPhone));
            if (!targetUser) {
                const finalName = formatTitleCaseName(customName, targetPhone);
                targetUser = normalizeUserTiers({
                    phone: targetPhone,
                    name: finalName,
                    source: 'whatsapp',
                    status: 'ACTIVE',
                    createdAt: now,
                    registeredAt: new Date().toISOString(),
                    subscribedAt: new Date().toISOString(),
                    waExpiredAt: now + addMs,
                    expiredAt: now + addMs,
                    subscriptionExpiry: now + addMs,
                    refCode: generateReferralCode(finalName, users),
                    paidReferrals: 0,
                    totalPaidReferrals: 0,
                    refSentToExisting: true
                });
                users[targetPhone] = targetUser;
            } else {
                normalizeUserTiers(targetUser);
                if (customName) targetUser.name = formatTitleCaseName(customName, targetPhone);
                const base = (targetUser.waExpiredAt && targetUser.waExpiredAt > now) ? targetUser.waExpiredAt : now;
                targetUser.waExpiredAt = base + addMs;
                targetUser.expiredAt = Math.max(targetUser.waExpiredAt, targetUser.ttExpiredAt || 0);
                targetUser.subscriptionExpiry = targetUser.waExpiredAt;
                targetUser.subscribedAt = targetUser.subscribedAt || new Date().toISOString();
                targetUser.status = 'ACTIVE';
            }
            await bindUserLidOnWhatsApp(users, targetUser);
            users[targetUser.phone] = targetUser;
            if (targetUser.lid) users[targetUser.lid] = targetUser;
            saveUsers(users);
            return res.json({ success: true, message: `Ahli ${targetUser.phone} diaktifkan (+${days} hari).` });
        }

        const targetUser = users[targetPhone] || Object.values(users).find(u => u && (u.phone === targetPhone || u.lid === targetPhone));
        if (!targetUser) {
            return res.status(404).json({ error: 'Pengguna tidak ditemui.' });
        }

        if (action === 'setExpiry') {
            normalizeUserTiers(targetUser);
            const rawIso = req.body?.expiryIso ? String(req.body.expiryIso).trim() : '';
            let newExpMs = rawIso ? new Date(rawIso).getTime() : NaN;
            if (isNaN(newExpMs)) {
                const days = Math.max(1, Math.min(3650, parseInt(req.body?.days, 10) || 30));
                newExpMs = Date.now() + days * 24 * 60 * 60 * 1000;
            }
            targetUser.waExpiredAt = newExpMs;
            targetUser.expiredAt = Math.max(newExpMs, targetUser.ttExpiredAt || 0);
            targetUser.subscriptionExpiry = newExpMs;
            if (req.body?.subscribedAt) targetUser.subscribedAt = String(req.body.subscribedAt);
            targetUser.status = newExpMs > Date.now() ? 'ACTIVE' : 'EXPIRED';
            targetUser.reminded3Days = false;
            targetUser.reminded1DayForExp = null;
            users[targetUser.phone] = targetUser;
            if (targetUser.lid) users[targetUser.lid] = targetUser;
            saveUsers(users);
            return res.json({ success: true, message: `Tarikh tamat ${targetUser.phone} dikemas kini ke ${new Date(newExpMs).toLocaleDateString('ms-MY')}.` });
        }

        if (action === 'activate30') {
            normalizeUserTiers(targetUser);
            const now = Date.now();
            const base = (targetUser.waExpiredAt && targetUser.waExpiredAt > now) ? targetUser.waExpiredAt : now;
            targetUser.waExpiredAt = base + 30 * 24 * 60 * 60 * 1000;
            targetUser.expiredAt = Math.max(targetUser.waExpiredAt, targetUser.ttExpiredAt || 0);
            targetUser.subscriptionExpiry = targetUser.waExpiredAt;
            targetUser.status = 'ACTIVE';
            await bindUserLidOnWhatsApp(users, targetUser);
            users[targetUser.phone] = targetUser;
            if (targetUser.lid) users[targetUser.lid] = targetUser;
            saveUsers(users);
            return res.json({ success: true, message: `Langganan 30 hari diaktifkan untuk ${targetUser.phone}.` });
        }

        if (action === 'resetQuota') {
            targetUser.dailyFreeUsage = { date: getTodayMalaysiaDate(), videos: 0, photos: 0 };
            saveUsers(users);
            return res.json({ success: true, message: `Kuota percuma harian direset untuk ${targetUser.phone}.` });
        }

        if (action === 'sendMessage') {
            const text = String(req.body?.text || '').trim();
            if (!text) {
                return res.status(400).json({ error: 'Mesej tidak boleh kosong.' });
            }
            if (!currentSock || !currentSock.user || waConnectionState.status !== 'connected') {
                return res.status(503).json({ error: 'Bot WhatsApp belum bersambung (disconnected). Sila pautkan semula WhatsApp di /admin dahulu.' });
            }
            const targetJid = targetUser.jid || targetUser.altJid || (targetUser.lid ? `${targetUser.lid}@lid` : `${targetUser.phone}@s.whatsapp.net`);
            try {
                await sendHumanReply(currentSock, targetJid, { text });
            } catch (primaryErr) {
                if (targetJid !== `${targetUser.phone}@s.whatsapp.net`) {
                    await sendHumanReply(currentSock, `${targetUser.phone}@s.whatsapp.net`, { text });
                } else {
                    throw primaryErr;
                }
            }
            return res.json({ success: true, message: `Mesej berjaya dihantar ke ${targetUser.phone} (${targetUser.name || targetUser.phone}).` });
        }

        if (action === 'deleteUser') {
            for (const key of Object.keys(users)) {
                if (users[key] === targetUser || users[key]?.phone === targetUser.phone) {
                    delete users[key];
                }
            }
            saveUsers(users);
            return res.json({ success: true, message: `Pengguna ${targetUser.phone} berjaya dipadam.` });
        }

        return res.status(400).json({ error: 'Tindakan tidak dikenali.' });
    });

    app.post('/api/admin/system-action', verifyCsrf, requireAdminAuth, async (req, res) => {
        const action = String(req.body?.action || '');
        if (action === 'triggerGC') {
            if (global.gc) {
                global.gc();
                const mem = process.memoryUsage();
                return res.json({ success: true, message: `GC selesai. RAM RSS semasa: ${(mem.rss / (1024 * 1024)).toFixed(1)} MB.` });
            }
            return res.json({ success: true, message: 'GC tidak tersedia (tiada --expose-gc).' });
        }
        if (action === 'reconnectWa') {
            try {
                if (reconnectTimer) {
                    clearTimeout(reconnectTimer);
                    reconnectTimer = null;
                }
                isStartingBot = false;
                if (currentSock) {
                    try { currentSock.ev.removeAllListeners(); } catch {}
                    try { currentSock.end(undefined); } catch {}
                    currentSock = null;
                }
                waConnectionState = {
                    ...waConnectionState,
                    status: 'connecting',
                    lastError: null
                };
                setTimeout(() => {
                    startBot().catch(err => console.error('[Admin Reconnect WA Error]:', err));
                }, 400);
                return res.json({ success: true, message: 'Baileys sedang disambung semula menggunakan sesi sedia ada (tanpa padam login).' });
            } catch (err) {
                return res.status(500).json({ error: `Gagal sambung semula WhatsApp: ${err.message}` });
            }
        }
        if (action === 'resetWaSession') {
            try {
                if (currentSock) {
                    try { currentSock.end(undefined); } catch {}
                    currentSock = null;
                }
                if (fs.existsSync(AUTH_DIR)) {
                    const keepFiles = new Set(['users.json', 'members.json', 'stats.json', 'config.json', 'hitpay_processed.json']);
                    for (const entry of fs.readdirSync(AUTH_DIR)) {
                        if (keepFiles.has(entry)) continue;
                        fs.rmSync(path.join(AUTH_DIR, entry), { recursive: true, force: true });
                    }
                }
                waConnectionState = {
                    status: 'connecting',
                    qr: null,
                    pairingCode: null,
                    phone: null,
                    connectedAt: null,
                    lastError: null
                };
                setTimeout(() => {
                    startBot().catch(err => console.error('[Admin Reset WA Error]:', err));
                }, 500);
                return res.json({ success: true, message: 'Sesi WhatsApp direset. Tunggu 3-5 saat dan klik Segar Semula Status untuk lihat Kod Pairing 8-digit.' });
            } catch (err) {
                return res.status(500).json({ error: `Gagal reset sesi WhatsApp: ${err.message}` });
            }
        }
        return res.status(400).json({ error: 'Tindakan sistem tidak dikenali.' });
    });

    // ---------------------------------------------------------
    // CHIP IN ASIA WEBHOOK (OWASP A08 INTEGRITY VERIFIED)
    // ---------------------------------------------------------
    app.post('/webhook/chip', async (req, res) => {
        try {
            const parsedBody = req.body || {};
            const purchaseObj = parsedBody.data || parsedBody;
            const eventType = String(parsedBody.event_type || parsedBody.event || '').toLowerCase();
            const status = String(purchaseObj.status || '').toLowerCase();
            const reference = String(purchaseObj.reference || purchaseObj.purchase?.metadata?.invoiceRef || '').trim();
            const meta = purchaseObj.purchase?.metadata || purchaseObj.metadata || {};

            if (eventType !== 'purchase.paid' && status !== 'paid') {
                return res.status(200).type('text').send('Ignored event');
            }
            if (!reference.startsWith('CS-') && meta.app !== 'clear_status') {
                return res.status(200).type('text').send('Ignored non-Clear-Status purchase');
            }

            const purchaseId = purchaseObj.id || parsedBody.id;
            const processed = loadProcessedPayments();
            if (purchaseId && processed.has(purchaseId)) {
                console.log(`[CHIP Webhook] Idempotensi: Transaksi ${purchaseId} (${reference}) sudah diproses.`);
                return res.status(200).type('text').send('Already processed');
            }

            // OWASP A08: Verify webhook authenticity directly against CHIP API (+ RSA signature if configured)
            const integrity = await verifyChipWebhookIntegrity(req, purchaseId);
            if (!integrity.verified) {
                console.error(`[CHIP Webhook] Ditolak (${integrity.reason}) untuk purchaseId=${purchaseId}`);
                return res.status(403).type('text').send('Webhook verification failed');
            }

            const verifiedObj = integrity.purchase || purchaseObj;
            const verifiedMeta = verifiedObj.purchase?.metadata || verifiedObj.metadata || meta;
            const phone = String(verifiedMeta.phone || verifiedObj.client?.phone || '').trim();
            const planType = String(verifiedMeta.planType || 'WA').toUpperCase();
            const days = parseInt(verifiedMeta.days, 10) || 30;
            const referralCode = String(verifiedMeta.referralCode || '').trim().toUpperCase();
            const invoiceRef = String(verifiedObj.reference || reference || verifiedMeta.invoiceRef || '');
            const totalCents = verifiedObj.purchase?.total ?? verifiedObj.payment?.amount ?? 0;
            const grossAmount = Number(((Number(totalCents) || 0) / 100).toFixed(2));
            const paymentMethod = String(
                verifiedObj.transaction_data?.payment_method ||
                verifiedObj.payment?.payment_method ||
                'CHIP Asia'
            );

            const rawExplicitFee = verifiedObj.payment?.fee_amount ?? verifiedObj.transaction_data?.fee_amount ?? verifiedObj.fee_amount ?? null;
            let chipFee;
            if (rawExplicitFee != null && !isNaN(Number(rawExplicitFee))) {
                chipFee = Number((Number(rawExplicitFee) / 100).toFixed(2));
            } else if (/fpx/i.test(paymentMethod)) {
                chipFee = 1.00;
            } else {
                chipFee = Number((grossAmount * 0.01).toFixed(2));
            }

            if (referralCode && phone) {
                const usersPre = loadUsers();
                const uKey = phone.startsWith('tg_') ? phone : normalizeIdentifier(phone);
                const uRec = usersPre[uKey] || Object.values(usersPre).find(u => u && u.phone === uKey);
                if (uRec && !uRec.referredBy) {
                    const referrer = Object.values(usersPre).find(u => u && u.refCode && u.refCode.toUpperCase() === referralCode);
                    if (referrer && referrer.phone !== uRec.phone) {
                        uRec.referredBy = referrer.phone;
                        uRec.referredByCode = referrer.refCode;
                        saveUsers(usersPre);
                    }
                }
            }

            console.log(`[CHIP Webhook] Bayaran disahkan ${invoiceRef} (${purchaseId}) | ${phone} | ${planType} | RM${grossAmount.toFixed(2)}`);
            await processCompletedPayment({
                paymentId: purchaseId,
                referenceNumber: `${phone}|${planType}|${days}`,
                customerName: verifiedObj.client?.full_name || '',
                realName: verifiedObj.client?.full_name || '',
                paymentType: `CHIP Asia (${paymentMethod})`,
                amountPaid: grossAmount,
                feeAmount: chipFee,
                invoiceRef
            });

            return res.status(200).type('text').send('CHIP webhook processed');
        } catch (err) {
            console.error('[CHIP Webhook Error]:', err);
            return res.status(500).type('text').send('Webhook error');
        }
    });

    // ---------------------------------------------------------
    // LEGACY HITPAY WEBHOOK
    // ---------------------------------------------------------
    app.post('/webhook/hitpay', async (req, res) => {
        try {
            const payload = req.body || {};
            const paymentId = payload.payment_id;
            const paymentRequestId = payload.payment_request_id;
            const status = payload.status;
            const referenceNumber = payload.reference_number;
            const customerName = payload.buyer_name || payload.customer_name || '';
            const paymentType = payload.payment_type || 'HitPay';
            const amountPaid = payload.amount || '11.99';

            if (status !== 'completed') {
                return res.status(200).type('text').send('Ignored non-completed status');
            }

            let isVerified = verifyHitPayHmac(payload);
            if (!isVerified && HITPAY_API_KEY && paymentRequestId) {
                try {
                    const verifyRes = await fetch(`${HITPAY_API_BASE}/payment-requests/${encodeURIComponent(paymentRequestId)}`, {
                        method: 'GET',
                        headers: { 'X-BUSINESS-API-KEY': HITPAY_API_KEY, 'X-Requested-With': 'XMLHttpRequest' }
                    });
                    if (verifyRes.ok) {
                        const verifyData = await verifyRes.json();
                        if (verifyData && (verifyData.status === 'completed' || (Array.isArray(verifyData.payments) && verifyData.payments.some(p => p.status === 'succeeded' || p.status === 'completed')))) {
                            isVerified = true;
                        }
                    }
                } catch {}
            }

            if (!isVerified) {
                return res.status(401).type('text').send('Invalid HMAC signature');
            }

            const processed = loadProcessedPayments();
            if (paymentId && processed.has(paymentId)) {
                return res.status(200).type('text').send('Already processed');
            }

            await processCompletedPayment({
                paymentId,
                referenceNumber,
                customerName,
                realName: customerName,
                paymentType,
                amountPaid
            });
            return res.status(200).type('text').send('Webhook received successfully');
        } catch (err) {
            console.error('[HitPay Webhook Error]:', err);
            return res.status(500).type('text').send('Webhook error');
        }
    });

    app.use((req, res) => {
        res.status(404).type('text').send('Not Found');
    });

    const server = http.createServer(app);
    server.on('error', (err) => {
        if (err && err.code === 'EADDRINUSE') {
            console.error(`[SingleInstance] Port ${PORT} already in use (EADDRINUSE). Exiting cleanly.`);
            releaseSingleInstanceLock();
            process.exit(1);
        }
        console.error('[HTTP Server Error]:', err);
    });
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`[Pelayan Web] Berjalan pada port ${PORT} (0.0.0.0) untuk Portal Pengguna (/), Panel Admin (/admin) & Webhook CHIP Asia.`);
    });

    httpServer = server;
    return server;
}

// -------------------------------------------------------------
// FUNGSI UTAMA PELANCARAN BOT BAILEYS
// -------------------------------------------------------------
let isStartingBot = false;
let reconnectTimer = null;
let reconnectBackoffMs = 5000;
let hitpayPollerStarted = false;
let chipPollerStarted = false;
let expirySchedulerStarted = false;

async function startBot() {
    if (isShuttingDown || isStartingBot) return;
    isStartingBot = true;
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }

    try {
        applyPendingUserMigrations();
        const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
        const verRes = await (typeof fetchLatestWaWebVersion === 'function'
            ? Promise.race([
                fetchLatestWaWebVersion({}),
                new Promise((_, reject) => setTimeout(() => reject(new Error('WA Web version timeout')), 5000))
            ]).catch(() => fetchLatestBaileysVersion())
            : fetchLatestBaileysVersion());
        const version = verRes.version;

    const pairingNumber = (process.env.PAIRING_NUMBER || '601157270564').replace(/\D/g, '');

    if (currentSock) {
        try { currentSock.ev.removeAllListeners(); } catch {}
        try { currentSock.end(undefined); } catch {}
        currentSock = null;
    }

    const sock = makeWASocket({
        version,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, logger)
        },
        logger,
        printQRInTerminal: false,
        browser: Browsers.macOS('Chrome'),
        syncFullHistory: false,
        shouldSyncHistoryMessage: () => false,
        markOnlineOnConnect: false,
        keepAliveIntervalMs: 25000,
        connectTimeoutMs: 60000,
        msgRetryCounterCache,
        retryRequestDelayMs: 500,
        getMessage: async (key) => getStoredMessage(key)
    });

    const origSendMessage = sock.sendMessage.bind(sock);
    sock.sendMessage = async (...args) => {
        const res = await origSendMessage(...args);
        rememberSentMessage(res);
        return res;
    };

    currentSock = sock;
    ensureHttpServer();

    // Auto-Sync Watchdog: Periksa bayaran HitPay & CHIP secara berkala (daftar sekali sahaja)
    if (HITPAY_API_KEY && !hitpayPollerStarted) {
        hitpayPollerStarted = true;
        setTimeout(() => syncHitPayPayments(), 8000);
        setInterval(() => syncHitPayPayments(), 60000);
    }
    if (CHIP_API_KEY && !chipPollerStarted) {
        chipPollerStarted = true;
        setTimeout(() => fetchChipDashboardData(true).catch(() => {}), 12000);
        setInterval(() => fetchChipDashboardData(true).catch(() => {}), 60000);
    }
    if (!expirySchedulerStarted) {
        expirySchedulerStarted = true;
        setTimeout(() => runSubscriptionExpiryScheduler().catch(() => {}), 25000);
        setInterval(() => runSubscriptionExpiryScheduler().catch(() => {}), 30 * 60 * 1000);
    }

    sock.ev.on('creds.update', saveCreds);

    let pairingRequestedForSock = false;

    sock.ev.on('connection.update', async (update) => {
        if (currentSock !== sock) return;
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            waConnectionState.qr = qr;
            if (pairingNumber && !sock.authState.creds.registered) {
                if (!pairingRequestedForSock) {
                    pairingRequestedForSock = true;
                    try {
                        const code = await sock.requestPairingCode(pairingNumber);
                        waConnectionState.pairingCode = code;
                        waConnectionState.status = 'pairing';
                        waConnectionState.lastError = null;
                        console.log(`\n=============================================`);
                        console.log(`🔑 Your WhatsApp 8-Digit Pairing Code: ${code}`);
                        console.log(`=============================================\n`);
                    } catch (err) {
                        waConnectionState.lastError = err.message;
                        console.error('[Pairing Code Error]:', err);
                    }
                }
            } else {
                waConnectionState.status = 'qr';
                console.log('\n[WhatsApp QR] Sila imbas kod QR di bawah:');
                qrcode.generate(qr, { small: true });
            }
        }

        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            waConnectionState.status = 'disconnected';
            waConnectionState.lastError = `${lastDisconnect?.error?.message || 'Connection Closed'}${statusCode ? ` (code ${statusCode})` : ''}`;
            if (isShuttingDown) {
                console.log('[Sambungan Ditutup] Penutupan kemas (SIGTERM/SIGINT). Tidak menyambung semula.');
                return;
            }
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            console.log(`[Sambungan Terputus] Kod status: ${statusCode}. Memulakan semula: ${shouldReconnect}`);

            if (shouldReconnect) {
                const delayMs = sock.authState.creds.registered ? reconnectBackoffMs : Math.max(15000, reconnectBackoffMs);
                reconnectBackoffMs = Math.min(60000, Math.round(reconnectBackoffMs * 1.5));
                console.log(`[Sambung Semula] Menunggu ${(delayMs / 1000).toFixed(0)}s sebelum cubaan seterusnya...`);
                if (!reconnectTimer) {
                    reconnectTimer = setTimeout(() => {
                        reconnectTimer = null;
                        startBot();
                    }, delayMs);
                }
            } else {
                console.log('Sesi log keluar dikesan. Gunakan /admin -> Minta Kod Pairing Baru untuk log masuk semula.');
            }
        } else if (connection === 'open') {
            reconnectBackoffMs = 5000;
            waConnectionState.status = 'connected';
            waConnectionState.qr = null;
            waConnectionState.pairingCode = null;
            waConnectionState.phone = sock.user?.id ? String(sock.user.id).split(':')[0] : pairingNumber;
            waConnectionState.connectedAt = new Date().toISOString();
            waConnectionState.lastError = null;
            pushWaDebugLog('connection.open', `phone=${waConnectionState.phone} lid=${sock.user?.lid || ''}`);
            console.log(`\n=================================================`);
            console.log(`🚀 ${BOT_NAME} bersambung secara rasmi ke WhatsApp!`);
            console.log(`=================================================\n`);

            setTimeout(async () => {
                const updated = await syncAllActiveLids(sock);
                if (updated > 0) {
                    console.log(`[Auto-Sync Mula] ${updated} rekod LID ahli aktif telah diselaraskan.`);
                }
            }, 5000);
        }
    });

    const processedIncomingMsgIds = new Set();
    sock.ev.on('messages.upsert', async (m) => {
        if (!m.messages || m.messages.length === 0) return;
        const isNotify = !m.type || m.type === 'notify';
        const isAppend = m.type === 'append';
        if (!isNotify && !isAppend) return;

        for (const msg of m.messages) {
            try {
            const dbgJid = msg.key?.remoteJid || '';
            const dbgAlt = msg.key?.remoteJidAlt || msg.key?.participantAlt || '';
            if (isAppend) {
                const rawTs = msg.messageTimestamp;
                const tsSec = Number(typeof rawTs === 'object' && rawTs !== null ? (rawTs.low ?? rawTs) : rawTs) || 0;
                const ageMs = tsSec > 0 ? (Date.now() - tsSec * 1000) : Infinity;
                const isRecentInbound = !msg.key?.fromMe && ageMs >= -30000 && ageMs <= 180000;
                if (!isRecentInbound) {
                    if (!dbgJid.endsWith('@g.us') && !dbgJid.endsWith('@broadcast') && !dbgJid.endsWith('@newsletter')) {
                        pushWaDebugLog('upsert.skip', `type=${m.type} jid=${dbgJid} fromMe=${!!msg.key?.fromMe}`);
                    }
                    continue;
                }
            }
            if (msg.key?.id) {
                if (processedIncomingMsgIds.has(msg.key.id)) continue;
                processedIncomingMsgIds.add(msg.key.id);
                if (processedIncomingMsgIds.size > 1000) {
                    const firstId = processedIncomingMsgIds.values().next().value;
                    if (firstId) processedIncomingMsgIds.delete(firstId);
                }
            }
            if (!dbgJid.endsWith('@g.us') && !dbgJid.endsWith('@broadcast') && !dbgJid.endsWith('@newsletter')) {
                const dbgInner = unwrapMessage(msg.message);
                const dbgTypes = dbgInner ? Object.keys(dbgInner).filter(k => k !== 'messageContextInfo').join(',') : 'NO_INNER';
                pushWaDebugLog('upsert', `type=${m.type} jid=${dbgJid} alt=${dbgAlt} fromMe=${!!msg.key?.fromMe} stub=${msg.messageStubType || ''} keys=${dbgTypes}`);
            }
            if (msg.key && msg.key.id) {
                storeCachedMessage(msg.key.id, unwrapMessage(msg.message) || msg.message);
            }

            if (msg.messageStubType || (Array.isArray(msg.messageStubParameters) && msg.messageStubParameters.length > 0)) {
                const stubJoined = (msg.messageStubParameters || []).join(' ');
                if (/bad mac|messagecountererror|no matching sessions|sessionerror|ciphertext/i.test(stubJoined) || msg.messageStubType === 2) {
                    const stubJid = msg.key?.remoteJid || '';
                    if (stubJid && !stubJid.endsWith('@g.us')) {
                        console.warn(`[Signal Decrypt Stub] ${stubJid}: ${stubJoined || 'CIPHERTEXT'} — auto-purging corrupted session (disk + RAM)...`);
                        await purgeUserSignalSessions(stubJid);
                        if (msg.key?.remoteJidAlt) await purgeUserSignalSessions(msg.key.remoteJidAlt);
                        const nowMs = Date.now();
                        const st = signalStubTracker.get(stubJid) || { count: 0, lastAssertAt: 0, lastWarnAt: 0 };
                        st.count = (nowMs - (st.lastSeenAt || 0) < 45000) ? (st.count + 1) : 1;
                        st.lastSeenAt = nowMs;
                        if (nowMs - st.lastAssertAt > 15000 && typeof sock.assertSessions === 'function') {
                            st.lastAssertAt = nowMs;
                            sock.assertSessions([stubJid], true).catch(() => {});
                        }
                        if (st.count >= 2 && nowMs - st.lastWarnAt > 60000) {
                            st.lastWarnAt = nowMs;
                            sendCachedMessage(sock, stubJid, {
                                text: '🔄 Sesi keselamatan chat anda baru sahaja disegarkan. Sila hantar semula gambar atau video anda sekarang.'
                            }).catch(() => {});
                        }
                        signalStubTracker.set(stubJid, st);
                    }
                }
            }

            const remoteJid = msg.key.remoteJid || '';
            const altJid = msg.key.remoteJidAlt || msg.key.participantAlt || '';

            if (remoteJid.endsWith('@g.us') || remoteJid.endsWith('@broadcast') || remoteJid.endsWith('@newsletter')) {
                continue;
            }

            const inner = unwrapMessage(msg.message);
            if (!inner) continue;

            // Keselamatan Anti-Loop
            if (msg.key.fromMe) {
                if (msg.key?.id && sentMessageStore.has(msg.key.id)) {
                    continue;
                }
                const caption = inner.videoMessage?.caption || inner.imageMessage?.caption || inner.documentMessage?.caption || '';
                const text = inner.conversation || inner.extendedTextMessage?.text || caption;
                const isFromMeAdminAction = /^\/?(approve|unapprove|reject)(\s|$)/i.test(String(text || '').trim());

                if (
                    text.includes(BOT_NAME) ||
                    text.includes('Sistem pengoptimuman') ||
                    text.includes('AKSES') ||
                    text.includes('PENTADBIR') ||
                    text.includes('PENGOPTIMUMAN') ||
                    text.includes('SENARAI PAKEJ') ||
                    text.startsWith('STATUS') ||
                    text.startsWith('MAKLUMAN') ||
                    text.startsWith('PERINGATAN')
                ) {
                    continue;
                }

                const myPn = sock.user?.id ? sock.user.id.split('@')[0].split(':')[0].replace(/\D/g, '') : '';
                const myLid = sock.user?.lid ? sock.user.lid.split('@')[0].split(':')[0].replace(/\D/g, '') : '';
                const remoteDigits = remoteJid.split('@')[0].split(':')[0].replace(/\D/g, '');
                const altDigits = altJid.split('@')[0].split(':')[0].replace(/\D/g, '');
                const isSelfChat = (
                    (myPn && (remoteDigits === myPn || altDigits === myPn)) ||
                    (myLid && (remoteDigits === myLid || altDigits === myLid))
                );
                if (!isSelfChat && !isFromMeAdminAction) {
                    continue;
                }
            }

            // Normalisasi Konsisten Identiti Pengirim (@lid -> kanonik 601... via Alt JID & Baileys lidMapping)
            let resolvedPnJid = msg.key.remoteJidAlt || msg.key.participantAlt || altJid || '';
            if ((!resolvedPnJid || resolvedPnJid.endsWith('@lid')) && remoteJid.endsWith('@lid')) {
                try {
                    const lidMapper = sock.signalRepository?.lidMapping;
                    if (lidMapper && typeof lidMapper.getPNForLID === 'function') {
                        const mappedPn = await lidMapper.getPNForLID(remoteJid);
                        if (mappedPn) {
                            resolvedPnJid = String(mappedPn);
                        }
                    }
                } catch {}
            }
            const rawJid = resolvedPnJid || remoteJid || '';
            const rawDigits = rawJid.split('@')[0].split(':')[0].replace(/\D/g, '');
            const phone = rawDigits ? normalizeIdentifier(rawDigits) : '';

            const users = loadUsers();
            let user = findUserRecord(users, remoteJid, resolvedPnJid || altJid) || (phone && users[phone]) || null;
            if (user && remoteJid.endsWith('@lid')) {
                const cleanLid = normalizeIdentifier(remoteJid.split('@')[0].split(':')[0]);
                if (cleanLid && (!user.lid || users[cleanLid] !== user)) {
                    user.lid = cleanLid;
                    users[cleanLid] = user;
                    saveUsers(users);
                }
            }

            // Jika mesej datang dari LID yang belum dikenali (atau baru terrekod sebagai NEW)
            if ((!user || !hasAnyAccess(user, false)) && remoteJid.endsWith('@lid')) {
                // Semak dahulu sama ada LID ini milik Super Admin (60194066718)
                try {
                    const [saWa] = await sock.onWhatsApp(`${PRIMARY_ADMIN}@s.whatsapp.net`);
                    if (saWa && saWa.lid) {
                        const saLid = normalizeIdentifier(saWa.lid);
                        if (saLid) {
                            superAdminLids.add(saLid);
                            if (saLid === phone || saLid === normalizeIdentifier(remoteJid)) {
                                if (!users[PRIMARY_ADMIN]) {
                                    users[PRIMARY_ADMIN] = normalizeUserTiers({
                                        phone: PRIMARY_ADMIN,
                                        name: 'Super Admin',
                                        status: 'ACTIVE',
                                        waExpiredAt: Date.now() + 3650 * 24 * 60 * 60 * 1000,
                                        expiredAt: Date.now() + 3650 * 24 * 60 * 60 * 1000,
                                        lid: saLid,
                                        jid: remoteJid
                                    });
                                } else {
                                    users[PRIMARY_ADMIN].lid = saLid;
                                    users[PRIMARY_ADMIN].jid = remoteJid;
                                    users[PRIMARY_ADMIN].status = 'ACTIVE';
                                }
                                users[saLid] = users[PRIMARY_ADMIN];
                                user = users[PRIMARY_ADMIN];
                                saveUsers(users);
                                console.log(`[LID Super Admin Dikenalpasti On-The-Fly] ${remoteJid} -> ${PRIMARY_ADMIN}`);
                            }
                        }
                    }
                } catch {}

                const seenPhones = new Set();
                if (!user || !hasAnyAccess(user, false))
                for (const u of Object.values(users)) {
                    if (hasAnyAccess(u, false) && u.phone && isLikelyRealPhoneDigits(u.phone) && !seenPhones.has(u.phone)) {
                        seenPhones.add(u.phone);
                        try {
                            const checkJid = u.phone.includes('@') ? u.phone : `${u.phone}@s.whatsapp.net`;
                            const [waUser] = await sock.onWhatsApp(checkJid).catch(() => []);
                            if (waUser && waUser.lid) {
                                const cleanLid = normalizeIdentifier(waUser.lid);
                                const prevLidRec = users[cleanLid];
                                if (prevLidRec && prevLidRec !== u && !hasAnyAccess(prevLidRec, false)) {
                                    if (!u.referredBy && prevLidRec.referredBy) {
                                        u.referredBy = prevLidRec.referredBy;
                                        u.referredByCode = prevLidRec.referredByCode || null;
                                    }
                                }
                                u.lid = cleanLid;
                                users[cleanLid] = u;
                                if (cleanLid === phone || cleanLid === normalizeIdentifier(remoteJid)) {
                                    user = u;
                                    saveUsers(users);
                                    console.log(`[LID Dikenalpasti On-The-Fly] ${remoteJid} -> ${u.phone} (${u.name})`);
                                    break;
                                }
                            }
                        } catch {}
                    }
                }
            }

            if (!user && phone) {
                const pushName = formatTitleCaseName(msg.pushName, phone);
                const refCode = generateReferralCode(pushName, users);
                user = normalizeUserTiers({
                    phone: phone,
                    name: pushName,
                    status: 'NEW',
                    createdAt: Date.now(),
                    expiredAt: null,
                    refCode: refCode,
                    referredBy: null,
                    paidReferrals: 0,
                    totalPaidReferrals: 0,
                    refSentToExisting: false,
                    reminded3Days: false,
                    jid: remoteJid,
                    altJid: altJid || null
                });
                users[phone] = user;
                if (remoteJid.endsWith('@lid')) {
                    const cleanLid = normalizeIdentifier(remoteJid);
                    if (cleanLid) {
                        user.lid = cleanLid;
                        users[cleanLid] = user;
                    }
                }
                saveUsers(users);
            } else if (user) {
                normalizeUserTiers(user);
                if (msg.pushName && (!user.name || /^(ahli|pengguna|member|user\s*\d*)$/i.test(user.name))) {
                    user.name = formatTitleCaseName(msg.pushName, phone);
                    saveUsers(users);
                }
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
            }

            const fromMe = msg.key.fromMe;
            const senderJid = msg.key.participant || msg.key.remoteJid || remoteJid;
            const isSuperAdmin = isSuperAdminSender(msg, senderJid, user);
            const isAdmin = isAnyAdmin(phone, remoteJid, fromMe) || isSuperAdmin;
            const waActive = hasWaAccess(user, isSuperAdmin);
            const ttActive = hasTtAccess(user, isSuperAdmin);
            const isActive = waActive || ttActive;

            const textContent = sanitizeIncomingText(inner.conversation || inner.extendedTextMessage?.text || '');
            const textParts = textContent.split(/\s+/);
            const rawCmd = textParts[0].toLowerCase();
            const cmd = rawCmd.startsWith('/') ? rawCmd.slice(1) : rawCmd;
            const upperText = textContent.toUpperCase();

            // ---------------------------------------------------------
            // 1. PENGENDALIAN ARAHAN PENTADBIR
            // ---------------------------------------------------------
            if (isAdmin && (['approve', 'unapprove', 'reject', 'tunggu', 'waiting', 'tambah', 'add', 'daftar', 'kod', 'setref', 'hebah', 'broadcast', 'broadcastref', 'semak', 'check', 'padam', 'buang', 'delete', 'senarai', 'ahli', 'list', 'bantuan', 'menu', 'help', 'sync', 'selaras', 'fixsession', 'resetsession', 'sesi', 'ram', 'memori', 'syncbayar', 'cekbayar', 'checkhitpay'].includes(cmd))) {
                console.log(`[Arahan Pentadbir] ${remoteJid}: "${textContent}"`);

                if (cmd === 'approve') {
                    const targetArg = textParts[1] ? normalizeIdentifier(textParts[1]) : '';
                    let targetUser = targetArg
                        ? (users[targetArg] || findUserRecord(users, targetArg, targetArg))
                        : user;
                    if (!targetUser && targetArg) {
                        const targetName = formatTitleCaseName('', targetArg);
                        targetUser = normalizeUserTiers({
                            phone: targetArg,
                            name: targetName,
                            status: 'ACTIVE',
                            createdAt: Date.now(),
                            refCode: generateReferralCode(targetName, users)
                        });
                    }
                    if (!targetUser) {
                        await sock.sendMessage(remoteJid, { text: '❌ Pengguna chat ini tidak ditemui untuk diluluskan.' });
                        continue;
                    }
                    const longExp = Date.now() + 3650 * 24 * 60 * 60 * 1000;
                    targetUser.approved = true;
                    targetUser.approvedAt = Date.now();
                    targetUser.status = 'ACTIVE';
                    targetUser.waExpiredAt = longExp;
                    targetUser.expiredAt = longExp;
                    targetUser.subscriptionExpiry = longExp;
                    users[targetUser.phone] = targetUser;
                    if (targetUser.lid) users[targetUser.lid] = targetUser;
                    saveUsers(users);

                    const approvedNotice =
                        `✅ *AKAUN DILULUSKAN!*\n\n` +
                        `Akaun anda telah disahkan oleh admin. Anda kini boleh terus menghantar gambar atau video (sebagai *Document*) untuk diproses ke kualiti HD tanpa had.`;

                    if (targetArg) {
                        const notifyJid = targetUser.jid || targetUser.altJid || (targetUser.lid ? `${targetUser.lid}@lid` : `${targetUser.phone}@s.whatsapp.net`);
                        await sendCachedMessage(sock, notifyJid, { text: approvedNotice }).catch(() => {});
                        await sock.sendMessage(remoteJid, { text: `✅ *${targetUser.name || targetUser.phone}* (${targetUser.phone}) telah diluluskan.` });
                    } else {
                        await sendCachedMessage(sock, remoteJid, { text: approvedNotice });
                    }
                    console.log(`[Admin Approve] ${targetUser.phone} (${targetUser.name}) diluluskan oleh admin.`);
                    continue;
                }

                if (cmd === 'unapprove' || cmd === 'reject') {
                    const targetArg = textParts[1] ? normalizeIdentifier(textParts[1]) : '';
                    const targetUser = targetArg
                        ? (users[targetArg] || findUserRecord(users, targetArg, targetArg))
                        : user;
                    if (targetUser) {
                        targetUser.approved = false;
                        targetUser.status = cmd === 'reject' ? 'REJECTED' : 'NEW';
                        targetUser.waExpiredAt = null;
                        targetUser.expiredAt = null;
                        targetUser.subscriptionExpiry = null;
                        users[targetUser.phone] = targetUser;
                        if (targetUser.lid) users[targetUser.lid] = targetUser;
                        saveUsers(users);
                        await sock.sendMessage(remoteJid, { text: `🚫 Akses *${targetUser.name || targetUser.phone}* (${targetUser.phone}) telah disekat semula.` });
                    } else {
                        await sock.sendMessage(remoteJid, { text: '❌ Pengguna tidak ditemui.' });
                    }
                    continue;
                }

                if (['syncbayar', 'cekbayar', 'checkhitpay'].includes(cmd)) {
                    await sock.sendMessage(remoteJid, {
                        text: `🔄 *MEMULAKAN SEMAKAN HITPAY...*\n\nSedang menyemak transaksi pembayaran terkini di pelayan HitPay...`
                    }, { quoted: msg });

                    const syncRes = await syncHitPayPayments();
                    if (syncRes.activated > 0) {
                        await sock.sendMessage(remoteJid, {
                            text:
                                `✅ *SEMAKAN HITPAY BERJAYA!*\n\n` +
                                `Sebanyak *${syncRes.activated} pembayaran* tertunggak telah berjaya diaktifkan:\n` +
                                `• ${syncRes.list.join('\n• ')}\n\n` +
                                `Mesej aluan, tarikh luput & tutorial telah dihantar terus ke WhatsApp pelanggan! 🚀`
                        }, { quoted: msg });
                    } else if (syncRes.error) {
                        await sock.sendMessage(remoteJid, {
                            text: `❌ *Ralat Semakan HitPay:*\n${syncRes.error}\n\nSila pastikan HITPAY_API_KEY telah dimasukkan di Railway Variables.`
                        }, { quoted: msg });
                    } else {
                        await sock.sendMessage(remoteJid, {
                            text: `ℹ️ *Semakan Selesai:* ${syncRes.checked} transaksi disemak di HitPay. Tiada bayaran tertunggak baharu ditemui.`
                        }, { quoted: msg });
                    }
                    continue;
                }

                if (['tunggu', 'waiting'].includes(cmd)) {
                    const waitingList = Object.values(users).filter(u => u.status === 'WAITING');
                    if (waitingList.length === 0) {
                        await sock.sendMessage(remoteJid, {
                            text: "Tiada pengguna di dalam Senarai Menunggu (*Waiting List*) pada masa ini."
                        }, { quoted: msg });
                        continue;
                    }

                    let resp = `📋 *SENARAI MENUNGGU RESIT (${waitingList.length} Orang)*\n\n`;
                    waitingList.forEach((u, i) => {
                        const refInfo = u.referredBy ? `Dijemput oleh: ${u.referredBy}` : `Bayaran Terus (Direct)`;
                        resp += `${i + 1}. *${u.name}* (${u.phone})\n   └ Status: ${refInfo}\n\n`;
                    });
                    resp += `Untuk aktifkan ahli secara manual, taip:\n*tambah <nombor> <hari> [nama]*\n\nContoh:\n*tambah ${waitingList[0].phone} 30*`;
                    await sock.sendMessage(remoteJid, { text: resp.trim() }, { quoted: msg });
                    continue;
                }

                if (['tambah', 'add', 'daftar'].includes(cmd)) {
                    const rawTarget = textParts[1];
                    const days = parseInt(textParts[2], 10);
                    const maybeTier = (textParts[3] || '').toLowerCase();
                    let grantTier = 'wa';
                    let optName = '';
                    if (['wa', 'tt', 'combo'].includes(maybeTier)) {
                        grantTier = maybeTier;
                        optName = textParts.slice(4).join(' ').trim();
                    } else {
                        optName = textParts.slice(3).join(' ').trim();
                    }

                    if (!rawTarget || isNaN(days) || days <= 0) {
                        await sendCachedMessage(sock, remoteJid, {
                            text:
                                `Format tidak sah.\n\n` +
                                `Gunakan format:\n` +
                                `*/add <nombor> <hari> [wa|tt|combo] [nama]*\n\n` +
                                `Contoh:\n` +
                                `*/add 01113270914 30 wa Fieya*\n` +
                                `*/add 01113270914 30 combo Fieya*`
                        }, { quoted: msg });
                        continue;
                    }

                    const targetPhone = normalizeIdentifier(rawTarget);
                    let targetUser = users[targetPhone];
                    if (!targetUser) {
                        for (const u of Object.values(users)) {
                            if (u.phone === targetPhone || u.lid === targetPhone) {
                                targetUser = u;
                                break;
                            }
                        }
                    }

                    const now = Date.now();
                    const addMs = days * 24 * 60 * 60 * 1000;
                    const addMonths = Math.max(1, Math.round(days / 30));

                    if (!targetUser) {
                        const fallbackName = formatTitleCaseName(optName, targetPhone);
                        targetUser = normalizeUserTiers({
                            phone: targetPhone,
                            name: fallbackName,
                            status: 'ACTIVE',
                            createdAt: now,
                            registeredAt: new Date().toISOString(),
                            subscribedMonths: addMonths,
                            waExpiredAt: (grantTier === 'wa' || grantTier === 'combo') ? (now + addMs) : null,
                            ttExpiredAt: (grantTier === 'tt' || grantTier === 'combo') ? (now + addMs) : null,
                            preferredMode: grantTier === 'tt' ? 'TT' : 'WA',
                            refCode: generateReferralCode(fallbackName, users),
                            referredBy: null,
                            paidReferrals: 0,
                            totalPaidReferrals: 0,
                            refSentToExisting: true,
                            reminded3Days: false,
                            jid: null,
                            altJid: null
                        });
                        users[targetPhone] = targetUser;
                    } else {
                        normalizeUserTiers(targetUser);
                        if (optName) targetUser.name = formatTitleCaseName(optName, targetPhone);
                        targetUser.registeredAt = targetUser.registeredAt || new Date().toISOString();
            targetUser.subscribedAt = new Date().toISOString();
                        targetUser.subscribedMonths = (targetUser.subscribedMonths || 0) + addMonths;
                        if (grantTier === 'wa' || grantTier === 'combo') {
                            const waBase = (targetUser.waExpiredAt && targetUser.waExpiredAt > now) ? targetUser.waExpiredAt : now;
                            targetUser.waExpiredAt = waBase + addMs;
                        }
                        if (grantTier === 'tt' || grantTier === 'combo') {
                            const ttBase = (targetUser.ttExpiredAt && targetUser.ttExpiredAt > now) ? targetUser.ttExpiredAt : now;
                            targetUser.ttExpiredAt = ttBase + addMs;
                        }
                        if (grantTier === 'tt' && (!targetUser.waExpiredAt || targetUser.waExpiredAt <= now)) {
                            targetUser.preferredMode = 'TT';
                        }
                        normalizeUserTiers(targetUser);
                        targetUser.status = 'ACTIVE';
                        targetUser.reminded3Days = false;
            targetUser.reminded1DayForExp = null;
            targetUser.renewalLinkSentForExp = null;
                        targetUser.refSentToExisting = true;
                        if (!targetUser.refCode) {
                            targetUser.refCode = generateReferralCode(targetUser.name, users);
                        }
                    }

                    try {
                        const checkJid = targetPhone.includes('@') ? targetPhone : `${targetPhone}@s.whatsapp.net`;
                        const [waUser] = await sock.onWhatsApp(checkJid);
                        if (waUser && waUser.lid) {
                            const cleanLid = normalizeIdentifier(waUser.lid);
                            targetUser.lid = cleanLid;
                            users[cleanLid] = targetUser;
                        }
                    } catch (e) {}

                    let referralRewardMsg = '';
                    if (targetUser.referredBy && !targetUser.referralCredited) {
                        targetUser.referralCredited = true;
                        const referrer = users[targetUser.referredBy] || Object.values(users).find(u => u.phone === targetUser.referredBy);
                        if (referrer) {
                            normalizeUserTiers(referrer);
                            referrer.paidReferrals = (referrer.paidReferrals || 0) + 1;
                            referrer.totalPaidReferrals = (referrer.totalPaidReferrals || 0) + 1;
                            referralRewardMsg = `\n• Penaja: ${referrer.name} (${referrer.phone}) [+1 Tajaan, Baki: ${referrer.paidReferrals}/3]`;

                            const refJid = referrer.jid || referrer.altJid || (referrer.phone.includes('@') ? referrer.phone : `${referrer.phone}@s.whatsapp.net`);
                            const friendDisplayName = targetUser.name || targetPhone;

                            if (referrer.paidReferrals >= 3) {
                                referrer.paidReferrals -= 3;
                                const refNow = Date.now();
                                const refBase = (referrer.waExpiredAt && referrer.waExpiredAt > refNow) ? referrer.waExpiredAt : refNow;
                                referrer.waExpiredAt = refBase + 30 * 24 * 60 * 60 * 1000;
                                normalizeUserTiers(referrer);
                                referrer.status = 'ACTIVE';

                                const newExpiryStr = new Date(referrer.expiredAt).toLocaleDateString('ms-MY', {
                                    day: '2-digit', month: '2-digit', year: 'numeric'
                                });

                                try {
                                    await sendHumanReply(sock, refJid, {
                                        text:
                                            `✓ *Tahniah, anda terima +30 hari percuma!*\n\n` +
                                            `Hai *${referrer.name}*, rakan anda *${friendDisplayName}* (${targetPhone}) telah melengkapkan *3/3 tajaan* menggunakan code referral anda (*${referrer.refCode}*).\n\n` +
                                            `• Ganjaran: *+30 Hari* langganan percuma\n` +
                                            `• Tarikh tamat baru: *${newExpiryStr}*`
                                    });
                                } catch {}
                                referralRewardMsg += ` -> BONUS +30 HARI TELAH DIBERIKAN!`;
                            } else {
                                const remaining = 3 - referrer.paidReferrals;
                                try {
                                    await sendHumanReply(sock, refJid, {
                                        text:
                                            `✓ *Tajaan berjaya (+1 rakan)*\n\n` +
                                            `Hai *${referrer.name}*, rakan anda *${friendDisplayName}* (${targetPhone}) telah melanggan menggunakan code referral anda (*${referrer.refCode}*).\n\n` +
                                            `• Kemajuan: *${referrer.paidReferrals}/3 rakan*\n` +
                                            `• Baki: *${remaining} rakan* lagi untuk terima +30 hari percuma.`
                                    });
                                } catch {}
                            }
                        }
                    }

                    saveUsers(users);

                    const tierExpiry = grantTier === 'tt' ? targetUser.ttExpiredAt : (targetUser.waExpiredAt || targetUser.expiredAt);
                    const expDateStr = new Date(tierExpiry).toLocaleDateString('ms-MY', {
                        day: '2-digit', month: '2-digit', year: 'numeric'
                    });
                    const tierLabel = grantTier === 'combo' ? 'Combo WA + TikTok HD' : (grantTier === 'tt' ? 'TikTok 1080p 60fps HD' : 'WhatsApp Status HD');

                    const userJid = targetUser.jid || targetUser.altJid || (targetPhone.includes('@') ? targetPhone : `${targetPhone}@s.whatsapp.net`);
                    try {
                        await sendHumanReply(sock, userJid, {
                            text:
                                `✓ *Langganan anda telah diaktifkan.*\n\n` +
                                `• Nama: ${targetUser.name}\n` +
                                `• Pelan: *${tierLabel}* (+${days} Hari)\n` +
                                `• Tamat tempoh: *${expDateStr}*\n` +
                                `• Code referral anda: *${targetUser.refCode}*\n\n` +
                                `Sila hantar video atau gambar anda sebagai *Document* untuk mula memproses.`
                        });
                    } catch {}

                    await sendCachedMessage(sock, remoteJid, {
                        text:
                            `✓ *Pengaktifan Ahli Berjaya*\n\n` +
                            `• Nama: ${targetUser.name}\n` +
                            `• Nombor: ${targetPhone}\n` +
                            `• Pelan: ${tierLabel} (+${days} Hari)\n` +
                            `• Tamat tempoh: ${expDateStr}\n` +
                            `• Code referral: *${targetUser.refCode}*${referralRewardMsg}`
                    }, { quoted: msg });
                    continue;
                }

                if (['kod', 'setref'].includes(cmd)) {
                    const rawTarget = textParts[1];
                    const customRaw = textParts[2];

                    if (!rawTarget || !customRaw) {
                        await sock.sendMessage(remoteJid, {
                            text:
                                `❌ *Format Tidak Sah!*\n\n` +
                                `Gunakan format: *kod <nombor> <KOD_NAMA>*\n` +
                                `atau */setref <nombor> <KOD_NAMA>*\n\n` +
                                `Contoh: *kod 01113270914 FIEYA*`
                        }, { quoted: msg });
                        continue;
                    }

                    const targetPhone = normalizeIdentifier(rawTarget);
                    const targetUser = users[targetPhone] || Object.values(users).find(u => u.phone === targetPhone);

                    if (!targetUser) {
                        await sock.sendMessage(remoteJid, {
                            text: `Akaun ${targetPhone} tidak dijumpai di dalam pangkalan data.`
                        }, { quoted: msg });
                        continue;
                    }

                    let cleanCode = customRaw.toUpperCase().replace(/[^A-Z0-9]/g, '');
                    if (!/\d{3}$/.test(cleanCode)) {
                        const digits = Math.floor(100 + Math.random() * 900);
                        cleanCode = `${cleanCode.replace(/\d/g, '')}${digits}`;
                    }

                    targetUser.refCode = cleanCode;
                    saveUsers(users);

                    const userJid = targetUser.jid || targetUser.altJid || (targetPhone.includes('@') ? targetPhone : `${targetPhone}@s.whatsapp.net`);
                    try {
                        await sock.sendMessage(userJid, {
                            text:
                                `PENGEMASKINIAN KOD REFERRAL (${BOT_NAME})\n\n` +
                                `Pentadbir telah mengemas kini kod referral peribadi anda kepada: *${cleanCode}*\n\n` +
                                `Kongsi kod baharu ini kepada rakan anda untuk menikmati ganjaran 1 bulan percuma bagi setiap 3 langganan!`
                        });
                    } catch {}

                    await sock.sendMessage(remoteJid, {
                        text: `Kod referral untuk ${targetUser.name} (${targetPhone}) berjaya dikemas kini kepada *${cleanCode}*.`
                    }, { quoted: msg });
                    continue;
                }

                if (['hebah', 'broadcast', 'broadcastref'].includes(cmd)) {
                    const activeUsers = Object.values(users).filter((u, i, arr) =>
                        u && u.phone && !isAnyAdmin(u.phone, u.jid || '', false) && hasAnyAccess(u, false) &&
                        arr.findIndex(x => x.phone === u.phone) === i
                    );

                    if (activeUsers.length === 0) {
                        await sendCachedMessage(sock, remoteJid, { text: 'Tiada ahli active untuk dihantar hebahan.' }, { quoted: msg });
                        continue;
                    }

                    activeUsers.forEach(u => {
                        if (!u.refCode) u.refCode = generateReferralCode(u.name, users);
                        u.refSentToExisting = true;
                    });
                    saveUsers(users);

                    const started = startBackgroundBroadcast({
                        recipients: activeUsers,
                        buildMessage: (u) =>
                            `Makluman Ganjaran Referral (${BOT_NAME})\n\n` +
                            `Hai ${u.name}, kongsikan code referral anda kepada rakan untuk terima langganan percuma:\n` +
                            `• Code anda: *${u.refCode}*\n\n` +
                            `Setiap *3 rakan* yang melanggan menggunakan code ini, anda akan terima *+30 hari percuma* secara automatik.`,
                        onComplete: async (st) => {
                            await notifyAdmins(
                                sock,
                                `✓ *Hebahan Referral Selesai*\n\n• Berjaya: *${st.sent}/${st.total}*\n• Gagal: *${st.failed}*`
                            );
                        }
                    });

                    if (!started.started) {
                        await sendCachedMessage(sock, remoteJid, { text: 'Hebahan lain sedang berjalan. Sila tunggu hingga selesai.' }, { quoted: msg });
                    } else {
                        await sendCachedMessage(sock, remoteJid, {
                            text: `Hebahan referral dimasukkan ke background queue untuk *${activeUsers.length} ahli active* (sela 30 saat setiap mesej).`
                        }, { quoted: msg });
                    }
                    continue;
                }

                if (['semak', 'check'].includes(cmd)) {
                    const rawTarget = textParts[1];
                    if (!rawTarget) {
                        await sock.sendMessage(remoteJid, {
                            text: "Sila masukkan nombor telefon yang ingin disemak. Contoh: semak 01113270914"
                        }, { quoted: msg });
                        continue;
                    }

                    const targetPhone = normalizeIdentifier(rawTarget);
                    const targetUser = users[targetPhone] || Object.values(users).find(u => u.phone === targetPhone);

                    if (!targetUser) {
                        await sock.sendMessage(remoteJid, {
                            text: `Akaun bagi nombor ${targetPhone} tidak dijumpai di dalam pangkalan data.`
                        }, { quoted: msg });
                        continue;
                    }

                    const expDateStr = targetUser.expiredAt ? new Date(targetUser.expiredAt).toLocaleDateString('ms-MY') : 'Tiada';
                    const isAct = targetUser.status === 'ACTIVE' && targetUser.expiredAt && targetUser.expiredAt > Date.now();
                    const daysLeft = isAct ? Math.ceil((targetUser.expiredAt - Date.now()) / (1000 * 60 * 60 * 24)) : 0;

                    await sock.sendMessage(remoteJid, {
                        text:
                            `MAKLUMAT KEAHLIAN (${BOT_NAME})\n\n` +
                            `• Nama: ${targetUser.name}\n` +
                            `• Nombor: ${targetUser.phone}\n` +
                            `• Status: ${isAct ? 'AKTIF' : targetUser.status}\n` +
                            `• Baki Tempoh: ${daysLeft} hari (Luput: ${expDateStr})\n` +
                            `• Kod Referral: *${targetUser.refCode || 'Tiada'}*\n` +
                            `• Dijemput Oleh: ${targetUser.referredBy || 'Tiada'}\n` +
                            `• Bilangan Tajaan Semasa: ${targetUser.paidReferrals || 0}/3\n` +
                            `• Jumlah Keseluruhan Tajaan: ${targetUser.totalPaidReferrals || 0} orang`
                    }, { quoted: msg });
                    continue;
                }

                if (['padam', 'buang', 'delete'].includes(cmd)) {
                    const rawTarget = textParts[1];
                    if (!rawTarget) {
                        await sock.sendMessage(remoteJid, {
                            text: "Sila masukkan nombor yang ingin dipadam. Contoh: padam 01113270914"
                        }, { quoted: msg });
                        continue;
                    }

                    const targetPhone = normalizeIdentifier(rawTarget);
                    if (users[targetPhone]) {
                        delete users[targetPhone];
                        for (const [k, v] of Object.entries(users)) {
                            if (v.phone === targetPhone || v.lid === targetPhone) {
                                delete users[k];
                            }
                        }
                        saveUsers(users);
                        await sock.sendMessage(remoteJid, {
                            text: `Pengguna ${targetPhone} telah berjaya dipadamkan daripada pangkalan data.`
                        }, { quoted: msg });
                    } else {
                        await sock.sendMessage(remoteJid, {
                            text: `Nombor ${targetPhone} tidak dijumpai di dalam pangkalan data.`
                        }, { quoted: msg });
                    }
                    continue;
                }

                if (['senarai', 'ahli', 'list'].includes(cmd)) {
                    const activeUsers = Object.values(users).filter(u => u.status === 'ACTIVE' && u.expiredAt && u.expiredAt > Date.now());
                    if (activeUsers.length === 0) {
                        await sock.sendMessage(remoteJid, {
                            text: "Tiada ahli aktif di dalam sistem pada masa ini."
                        }, { quoted: msg });
                        continue;
                    }

                    let resp = `SENARAI AHLI AKTIF (${activeUsers.length} Orang)\n\n`;
                    activeUsers.forEach((u, i) => {
                        const daysLeft = Math.ceil((u.expiredAt - Date.now()) / (1000 * 60 * 60 * 24));
                        const expDateStr = new Date(u.expiredAt).toLocaleDateString('ms-MY');
                        resp += `${i + 1}. *${u.name}* (${u.phone})\n   └ Baki: ${daysLeft} hari (Luput: ${expDateStr}) | Ref: ${u.refCode || '-'}\n\n`;
                    });

                    await sock.sendMessage(remoteJid, { text: resp.trim() }, { quoted: msg });
                    continue;
                }

                if (['sync', 'selaras'].includes(cmd)) {
                    await sock.sendMessage(remoteJid, { text: "Memulakan proses penyelarasan LID ahli aktif..." }, { quoted: msg });
                    const count = await syncAllActiveLids(sock);
                    await sock.sendMessage(remoteJid, {
                        text: `Penyelarasan selesai. Sebanyak ${count} identiti LID ahli berjaya diperbaharui dan disimpan.`
                    }, { quoted: msg });
                    continue;
                }

                if (cmd === 'resetsession') {
                    if (!isSuperAdmin) {
                        await sendCachedMessage(sock, remoteJid, {
                            text: 'Arahan /resetsession hanya dibenarkan untuk Primary Admin (60194066718).'
                        }, { quoted: msg });
                        continue;
                    }
                    const targetRaw = textParts[1];
                    if (!targetRaw) {
                        await sendCachedMessage(sock, remoteJid, {
                            text: 'Format: */resetsession <nombor>*\nContoh: */resetsession 60123456789*'
                        }, { quoted: msg });
                        continue;
                    }
                    const targetPhone = normalizeIdentifier(targetRaw);
                    const purgedCount = purgeUserSignalSessions(targetPhone);
                    const targetJid = targetPhone.includes('@') ? targetPhone : `${targetPhone}@s.whatsapp.net`;
                    try { msgRetryCounterCache.del(targetJid); } catch {}

                    let testSentInfo = 'Berjaya dihantar';
                    try {
                        await safeSendMessage(sock, targetJid, { text: 'Sesi sambungan dikemas kini.' });
                    } catch (sendErr) {
                        testSentInfo = `Gagal (${sendErr.message})`;
                    }

                    await sendCachedMessage(sock, remoteJid, {
                        text:
                            `✓ *Reset Sesi Signal (${targetPhone})*\n\n` +
                            `• Fail Sesi Dipadam: *${purgedCount}*\n` +
                            `• Mesej Ujian: *${testSentInfo}*`
                    }, { quoted: msg });
                    continue;
                }

                if (['fixsession', 'sesi'].includes(cmd)) {
                    const targetRaw = textParts[1];
                    let extraInfo = '';

                    msgRetryCounterCache.flushAll();
                    cachedMessages.clear();

                    if (targetRaw) {
                        const targetPhone = normalizeIdentifier(targetRaw);
                        try {
                            const checkJid = targetPhone.includes('@') ? targetPhone : `${targetPhone}@s.whatsapp.net`;
                            const [waUser] = await sock.onWhatsApp(checkJid);
                            if (waUser && waUser.lid) {
                                const localUsers = loadUsers();
                                const cleanLid = normalizeIdentifier(waUser.lid);
                                if (localUsers[targetPhone]) {
                                    localUsers[targetPhone].lid = cleanLid;
                                    localUsers[cleanLid] = localUsers[targetPhone];
                                    saveUsers(localUsers);
                                }
                                extraInfo = `\n• Sasaran: ${targetPhone} (LID: ${cleanLid})\n• Sesi Signal & identiti LID diperbaharui.`;
                            }
                        } catch (e) {
                            extraInfo = `\n• Ralat semakan sasaran: ${e.message}`;
                        }
                    }

                    const synced = await syncAllActiveLids(sock);

                    await sendCachedMessage(sock, remoteJid, {
                        text:
                            `✓ *Pemulihan Sesi Signal Berjaya (/fixsession)*\n\n` +
                            `• Retry Counter Cache: Dikosongkan\n` +
                            `• Simpanan Mesej (cachedMessages): Direset\n` +
                            `• Penyelarasan LID Ahli Aktif: ${synced} diselaraskan${extraInfo}`
                    }, { quoted: msg });
                    continue;
                }

                if (['ram', 'memori'].includes(cmd)) {
                    const mem = process.memoryUsage();
                    const rssMB = (mem.rss / (1024 * 1024)).toFixed(1);
                    const heapUsedMB = (mem.heapUsed / (1024 * 1024)).toFixed(1);
                    const uptimeSec = Math.floor(process.uptime());
                    const hours = Math.floor(uptimeSec / 3600);
                    const minutes = Math.floor((uptimeSec % 3600) / 60);
                    const percentage = ((parseFloat(rssMB) / 2048) * 100).toFixed(1);

                    await sendCachedMessage(sock, remoteJid, {
                        text:
                            `STATUS SISTEM & PRESTASI PELAYAN\n\n` +
                            `Penggunaan Memori:\n` +
                            `• Memori Fizikal (RSS): ${rssMB} MB / 2048.0 MB (${percentage}%)\n` +
                            `• Memori Heap Aktif: ${heapUsedMB} MB\n` +
                            `• Simpanan Mesej (cachedMessages): ${cachedMessages.size}/${MAX_CACHED_MESSAGES} item\n` +
                            `• HitPay Status: ${HITPAY_API_KEY ? 'Aktif (' + HITPAY_ENV + ')' : 'HITPAY_API_KEY Tiada'}\n` +
                            `• Kawalan Memori (GC): Aktif (--expose-gc & 2048M Cap)\n\n` +
                            `Status Antrian Pemprosesan:\n` +
                            `• Sedang Diproses: ${videoQueue.activeJob ? '1 Media' : 'Tiada'}\n` +
                            `• Menunggu Dalam Antrian: ${videoQueue.waitingLength} / ${MAX_QUEUE_SIZE} Media\n\n` +
                            `Masa Operasi Pelayan: ${hours} jam ${minutes} minit`
                    }, { quoted: msg });
                    continue;
                }

                if (['bantuan', 'menu', 'help'].includes(cmd)) {
                    await sendCachedMessage(sock, remoteJid, {
                        text:
                            `Panduan Perintah Pentadbir (${BOT_NAME}):\n\n` +
                            `• */add <nombor> <hari> [wa|tt|combo] [nama]* — Aktifkan atau tambah tempoh pelan ahli.\n` +
                            `• *syncbayar* — Semak bayaran HitPay tertunggak.\n` +
                            `• *tunggu* — Senarai pengguna menunggu pembayaran.\n` +
                            `• */setref <nombor> <kod>* — Tukar code referral ahli.\n` +
                            `• */broadcastref* — Hebah code referral ke semua ahli active (30s/mesej).\n` +
                            `• */check <nombor>* — Semak status keahlian.\n` +
                            `• *padam <nombor>* — Padam ahli.\n` +
                            `• *senarai* — Senarai ahli active.\n` +
                            `• *selaras* — Selaras LID ahli.\n` +
                            `• *fixsession [nombor]* — Pulihkan sesi Signal.\n` +
                            `• */resetsession <nombor>* — Padam sesi Signal pengguna & hantar mesej ujian.\n` +
                            `• *ram* — Semak memori & queue pelayan.`
                    }, { quoted: msg });
                    continue;
                }
            }

            // ---------------------------------------------------------
            // 1B. TUKAR MOD PEMPROSESAN (WA / WASPLIT) & PAUTAN SILANG PLATFORM (/link)
            // ---------------------------------------------------------
            const userQueueKey = phone || normalizeIdentifier(remoteJid) || remoteJid;
            const userQueueState = getUserMediaQueue(userQueueKey);
            const hasPendingBatchVideos = userQueueState.pendingModeItems.length > 0;
            const cleanText = textContent.trim();
            const cleanModeNum = cleanText.replace(/\.$/, '');
            const isModeReply = !!((hasPendingBatchVideos || (user && (user.awaitingModeChoice || user.pendingVideoMode))) && ['1', '2', '3', '4'].includes(cleanModeNum));
            const modeChoiceTarget = isModeReply
                ? (cleanModeNum === '1' ? 'WA' : (cleanModeNum === '2' ? 'WASPLIT' : (cleanModeNum === '3' ? 'TT' : 'TTHDR')))
                : null;

            const startPendingBatchWithMode = (chosenMode) => {
                if (userQueueState.pendingModeItems.length === 0) return false;
                userQueueState.activeBatchMode = chosenMode;
                userQueueState.batchPromptSent = false;
                while (userQueueState.pendingModeItems.length > 0) {
                    const pendingItem = userQueueState.pendingModeItems.shift();
                    if (pendingItem) {
                        pendingItem.mode = chosenMode;
                        userQueueState.readyQueue.push(pendingItem);
                    }
                }
                processUserQueue(userQueueKey).catch(err => console.error('[processUserQueue Error]:', err));
                return true;
            };

            // ---------------------------------------------------------
            // 1C. MOD RAHSIA TERSEMBUNYI: IGH (IG STORY & HIGHLIGHTS HD)
            // ---------------------------------------------------------
            if (cleanText.toLowerCase() === 'igh' || cmd === 'igh' || cmd === '/igh') {
                if (user) {
                    user.jid = remoteJid;
                    if (altJid) user.altJid = altJid;
                    saveUsers(users);
                }

                // Trigger 3: Jika ada video panjang menunggu mod, proses terus dalam mod IGH
                if (startPendingBatchWithMode('IGH')) {
                    userQueueState.armedSecretMode = null;
                    continue;
                }

                // Trigger 2: Pre-arm mod rahsia IGH untuk muat naik seterusnya
                userQueueState.armedSecretMode = 'IGH';
                await sendHumanReply(sock, remoteJid, {
                    text: `🤫 *Mod Rahsia IGH Aktif* — Sila hantar gambar atau video (sebagai *Document*) sekarang untuk kualiti arkib IG Story & Highlights.`
                }, { quoted: msg });
                continue;
            }

            if (['mode', '/mode', 'mod', '/mod'].includes(cmd)) {
                user.awaitingModeChoice = true;
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
                saveUsers(users);

                if (isSuperAdminSender(msg, senderJid, user)) {
                    const curMode = user.preferredMode || 'WA';
                    const curLabel = curMode === 'TTHDR'
                        ? 'TikTok 10-bit HDR10+ Glow (Superadmin)'
                        : (curMode === 'TT'
                            ? 'TikTok Crystal 1080p SDR (Superadmin)'
                            : (curMode === 'WASPLIT' ? 'WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)' : 'WhatsApp Status HD (Video Penuh)'));

                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `*PILIH MOD PEMPROSESAN VIDEO (SUPERADMIN)*\n` +
                            `Mod semasa: *${curLabel}*\n\n` +
                            `Balas nombor atau kod mod di bawah:\n` +
                            `• *1* atau *WA* — WhatsApp Status HD (Video Penuh)\n` +
                            `• *2* atau *WASPLIT* — WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)\n` +
                            `• *3* atau *TT* — TikTok Crystal 1080p SDR (Superadmin)\n` +
                            `• *4* atau *TTHDR* — TikTok 10-bit HDR10+ Glow (Superadmin)`
                    }, { quoted: msg });
                } else {
                    const curMode = user.preferredMode === 'WASPLIT' ? 'WASPLIT' : 'WA';
                    const curLabel = curMode === 'WASPLIT'
                        ? 'WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)'
                        : 'WhatsApp Status HD (Video Penuh)';

                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `*PILIH MOD PEMPROSESAN VIDEO*\n` +
                            `Mod semasa: *${curLabel}*\n\n` +
                            `Balas nombor atau kod mod di bawah:\n` +
                            `• *1* atau *WA* — WhatsApp Status HD (Video Penuh)\n` +
                            `• *2* atau *WASPLIT* — WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)`
                    }, { quoted: msg });
                }
                continue;
            }

            if (modeChoiceTarget === 'TTHDR' || ['tthdr', '/tthdr', 'hdr', '/hdr', 'tiktokhdr', '/tiktokhdr'].includes(cmd)) {
                if (!isSuperAdminSender(msg, senderJid, user)) {
                    if (user) {
                        user.preferredMode = 'WA';
                        user.awaitingModeChoice = false;
                        saveUsers(users);
                    }
                    await sendHumanReply(sock, remoteJid, {
                        text: `🔒 Mod *TT* dan *TTHDR* dikhaskan untuk akses Superadmin sahaja buat masa ini.`
                    }, { quoted: msg });
                    continue;
                }

                user.preferredMode = 'TTHDR';
                user.awaitingModeChoice = false;
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
                saveUsers(users);

                if (startPendingBatchWithMode('TTHDR')) {
                    continue;
                }

                await sendHumanReply(sock, remoteJid, {
                    text:
                        `✓ *MOD TIKTOK 10-BIT HDR10+ GLOW AKTIF (SUPERADMIN)*\n\n` +
                        `Semua video selepas ini akan diproses pada *1080p 30/60fps CFR (10-bit HEVC hvc1, 15 Mbps VBV, +faststart)* untuk kelancaran Galeri & kualiti HDR10+ penuh kepada semua penonton.\n\n` +
                        `• Akses: *Tanpa Had (Superadmin 0194066718)*\n` +
                        `• Taip *TT*, *WA*, *WASPLIT*, atau *MODE* untuk tukar mod.`
                }, { quoted: msg });
                continue;
            }

            if (modeChoiceTarget === 'TT' || ['tt', '/tt', 'tiktok', '/tiktok'].includes(cmd)) {
                if (!isSuperAdminSender(msg, senderJid, user)) {
                    if (user) {
                        user.preferredMode = 'WA';
                        user.awaitingModeChoice = false;
                        saveUsers(users);
                    }
                    await sendHumanReply(sock, remoteJid, {
                        text: `🔒 Mod *TT* dan *TTHDR* dikhaskan untuk akses Superadmin sahaja buat masa ini.`
                    }, { quoted: msg });
                    continue;
                }

                user.preferredMode = 'TT';
                user.awaitingModeChoice = false;
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
                saveUsers(users);

                if (startPendingBatchWithMode('TT')) {
                    continue;
                }

                await sendHumanReply(sock, remoteJid, {
                    text:
                        `✓ *MOD TIKTOK CRYSTAL 1080P (SDR) AKTIF (SUPERADMIN)*\n\n` +
                        `Semua video selepas ini akan diproses pada *1080p 30/60fps CFR (H.264 High L4.2, 15 Mbps VBV, +faststart)* untuk kelancaran Galeri & ketajaman maksimum kepada semua penonton.\n\n` +
                        `• Akses: *Tanpa Had (Superadmin 0194066718)*\n` +
                        `• Taip *TTHDR*, *WA*, *WASPLIT*, atau *MODE* untuk tukar mod.`
                }, { quoted: msg });
                continue;
            }

            if (modeChoiceTarget === 'WASPLIT' || ['wasplit', '/wasplit', 'split', '/split'].includes(cmd)) {
                user.preferredMode = 'WASPLIT';
                user.awaitingModeChoice = false;
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
                saveUsers(users);

                if (startPendingBatchWithMode('WASPLIT')) {
                    continue;
                }

                if (waActive) {
                    const waExp = isSuperAdmin ? 'Tanpa Had (Super Admin)' : new Date(user.waExpiredAt).toLocaleDateString('ms-MY');
                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `✓ *MOD WHATSAPP STATUS AUTO-POTONG 60S HD (WASPLIT) AKTIF*\n\n` +
                            `Semua video melebihi 60 saat yang anda hantar selepas ini akan dipotong secara automatik kepada bahagian *59.5 saat 60fps HD (Part 1, 2, 3...)* mengikut had 1 minit WhatsApp Status.\n\n` +
                            `• Status WhatsApp HD: Aktif sehingga ${waExp}\n` +
                            `• Taip *WA* untuk mod Video Penuh, atau *MODE* untuk senarai mod.`
                    }, { quoted: msg });
                } else {
                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `Mod pilihan anda ditetapkan ke *WhatsApp Status Auto-Potong 60s HD (WASPLIT)*, namun anda belum mempunyai langganan active.\n\n` +
                            `Balas *subs* untuk langgan *WhatsApp Status HD (RM11.99 / 30 Hari)*.`
                    }, { quoted: msg });
                }
                continue;
            }

            if (modeChoiceTarget === 'WA' || ['wa', '/wa', 'whatsapp', '/whatsapp'].includes(cmd)) {
                user.preferredMode = 'WA';
                user.awaitingModeChoice = false;
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
                saveUsers(users);

                if (startPendingBatchWithMode('WA')) {
                    continue;
                }

                if (waActive) {
                    const waExp = isSuperAdmin ? 'Tanpa Had (Super Admin)' : new Date(user.waExpiredAt).toLocaleDateString('ms-MY');
                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `✓ *MOD WHATSAPP STATUS HD (VIDEO PENUH) AKTIF*\n\n` +
                            `Semua video dan foto yang anda hantar selepas ini akan diproses menggunakan profil *WhatsApp Status HD (1080p / 4K 60fps CRF+VBV + Foto QHD+)*.\n\n` +
                            `• Status WhatsApp HD: Aktif sehingga ${waExp}\n` +
                            `• Taip *WASPLIT* untuk mod Auto-Potong HD, atau *MODE* untuk senarai mod.`
                    }, { quoted: msg });
                } else {
                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `Mod pilihan anda ditetapkan ke *WhatsApp Status HD (Video Penuh)*, namun anda belum mempunyai langganan active.\n\n` +
                            `Balas *subs* untuk dapatkan pautan bayaran *WhatsApp Status HD (RM11.99 / 30 Hari)*.`
                    }, { quoted: msg });
                }
                continue;
            }

            if (user && user.awaitingModeChoice) {
                user.awaitingModeChoice = false;
                saveUsers(users);
            }

            if (cmd === '/link' || cmd === 'link') {
                const targetCode = (textParts[1] || '').trim().toUpperCase();
                if (!targetCode) {
                    await sendHumanReply(sock, remoteJid, {
                        text: `Sila masukkan kod rujukan akaun anda. Contoh: */link ${user.refCode || 'KODANDA'}*`
                    }, { quoted: msg });
                    continue;
                }

                const targetAcc = Object.values(users).find(u => u.refCode && u.refCode.toUpperCase() === targetCode);
                if (!targetAcc) {
                    await sendHumanReply(sock, remoteJid, {
                        text: `Kod rujukan *${targetCode}* tidak ditemui. Sila semak kod anda melalui arahan *STATUS* pada akaun asal.`
                    }, { quoted: msg });
                    continue;
                }

                if (targetAcc === user) {
                    await sendHumanReply(sock, remoteJid, {
                        text: `Kod *${targetCode}* adalah kod akaun WhatsApp ini sendiri. Hantarkan kod ini di bot Telegram untuk memautkan langganan anda.`
                    }, { quoted: msg });
                    continue;
                }

                normalizeUserTiers(user);
                normalizeUserTiers(targetAcc);
                const mergedWa = Math.max(user.waExpiredAt || 0, targetAcc.waExpiredAt || 0);
                const mergedTt = Math.max(user.ttExpiredAt || 0, targetAcc.ttExpiredAt || 0);
                const nowMs = Date.now();

                user.waExpiredAt = mergedWa;
                user.ttExpiredAt = mergedTt;
                user.expiredAt = Math.max(mergedWa, mergedTt);
                targetAcc.waExpiredAt = mergedWa;
                targetAcc.ttExpiredAt = mergedTt;
                targetAcc.expiredAt = Math.max(mergedWa, mergedTt);

                if (mergedWa > nowMs || mergedTt > nowMs) {
                    user.status = 'ACTIVE';
                    targetAcc.status = 'ACTIVE';
                }
                if (targetAcc.telegramChatId && !user.telegramChatId) user.telegramChatId = targetAcc.telegramChatId;
                if (!targetAcc.linkedWaPhone) targetAcc.linkedWaPhone = phone;
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
                saveUsers(users);

                const waStr = mergedWa > nowMs ? new Date(mergedWa).toLocaleDateString('ms-MY') : 'Tiada';
                await sendHumanReply(sock, remoteJid, {
                    text:
                        `✓ *AKAUN BERJAYA DIPAUTKAN*\n\n` +
                        `Langganan anda kini diselaraskan merentasi platform:\n` +
                        `• WhatsApp Status HD: ${waStr}`
                }, { quoted: msg });
                continue;
            }

            // ---------------------------------------------------------
            // 2. LANGGANAN ('subs' / 'subscribe' / '1') ➔ WAJIB NAMA + PAUTAN CHIP IN ASIA (RM11.99)
            // ---------------------------------------------------------
            const trimmedLower = cleanText.toLowerCase();
            if (['subs', '/subs', 'subscribe', '/subscribe'].includes(cmd) || trimmedLower === '1' || trimmedLower === '1.') {
                if (waActive || isSuperAdmin) {
                    const activeExpStr = isSuperAdmin
                        ? 'Tanpa Had (Super Admin)'
                        : new Date(user.waExpiredAt).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `Akaun *Wasap Clear* anda kini aktif sehingga *${activeExpStr}* dengan akses *unlimited usage*.\n\n` +
                            `Sila hantar fail anda menggunakan *Document*, tunggu proses selesai, dan terus *Forward* ke *Status*.`
                    }, { quoted: msg });
                    continue;
                }

                const inlineSubNameRaw = (trimmedLower === '1' || trimmedLower === '1.')
                    ? ''
                    : cleanText.replace(/^\/?(?:subs|subscribe)\b[:=\-\s]*/i, '').trim();
                const inlineSubCheck = inlineSubNameRaw ? validateCustomerFullName(inlineSubNameRaw) : { valid: false };
                if (inlineSubCheck.valid && user) {
                    user.realName = inlineSubCheck.formatted;
                    user.name = inlineSubCheck.formatted;
                    user.awaitingCheckoutName = null;
                    saveUsers(users);
                }

                if (!hasConfirmedCustomerName(user)) {
                    if (user) {
                        user.awaitingCheckoutName = {
                            planType: 'WA',
                            planTitle: 'Unlimited 30 Hari',
                            amountRM: '11.99',
                            days: 30,
                            appliedRefCode: user?.referredByCode || '',
                            requestedAt: Date.now()
                        };
                        user.jid = remoteJid;
                        if (altJid) user.altJid = altJid;
                        saveUsers(users);
                    }
                    await sendHumanReply(sock, remoteJid, {
                        text: buildRequireNameForPaymentPrompt(true)
                    }, { quoted: msg });
                    continue;
                }

                try {
                    await sock.sendMessage(remoteJid, {
                        react: { text: '⏳', key: msg.key }
                    });
                } catch {}

                try {
                    const chipRes = await createChipCheckout({
                        userKey: phone,
                        phone: phone,
                        formattedName: user.realName,
                        planType: 'WA',
                        planTitle: 'Unlimited 30 Hari',
                        amountRM: '11.99',
                        days: 30,
                        platform: 'whatsapp',
                        appliedRefCode: user?.referredByCode || ''
                    });

                    await sendHumanReply(sock, remoteJid, {
                        text: buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: user.realName, isMarkdown: true })
                    }, { quoted: msg });

                    if (user) {
                        if (!isActive) user.status = 'WAITING';
                        user.awaitingCheckoutName = null;
                        user.jid = remoteJid;
                        if (altJid) user.altJid = altJid;
                        saveUsers(users);
                    }

                    try {
                        await sock.sendMessage(remoteJid, {
                            react: { text: '🔗', key: msg.key }
                        });
                    } catch {}

                } catch (err) {
                    console.error(`[CHIP ASIA] Ralat semasa memproses pembayaran untuk ${phone}:`, err.message);
                    await sendHumanReply(sock, remoteJid, {
                        text: `Maaf, terdapat ralat semasa menjana pautan CHIP In Asia: ${err.message}. Sila cuba sebentar lagi atau hubungi pentadbir.`
                    }, { quoted: msg });
                }
                continue;
            }

            // ---------------------------------------------------------
            // 3. PENEBUSAN KOD REFERRAL OLEH PENGGUNA (BAHARU & BERDAFTAR)
            // ---------------------------------------------------------
            const matchedReferrer = findReferrerByMessage(users, textContent);
            const extractedRefCode = extractReferralCodeCandidate(textContent);
            const isExplicitRefAttempt = !matchedReferrer && (
                ['ref', 'referral', 'referal'].includes(cmd) ||
                /^\/?(?:ref|referral|referal|kod(?:\s*(?:ref|referral|referal))?|code(?:\s*(?:ref|referral|referal))?)\s*[:=\-\s]+/i.test(textContent) ||
                /^(?:CS|REF)[\-][A-Z0-9]{3,12}$/i.test(extractedRefCode)
            );
            if (isExplicitRefAttempt) {
                recordReferralAttempt({
                    rawJid: remoteJid,
                    resolvedPhone: user?.phone || phone,
                    rawInput: textContent,
                    normalizedCode: extractedRefCode,
                    status: 'invalid_code',
                    reason: 'Referral code not found in database'
                });
                await sendHumanReply(sock, remoteJid, {
                    text:
                        `Maaf, kod referral *${extractedRefCode || textContent}* tidak ditemui atau tidak sah.\n\n` +
                        `• Sila semak semula ejaan kod referral dengan rakan anda dan hantar kod sahaja (contoh: *ALIF123* atau *REF ALIF123*).\n` +
                        `• Atau balas *subs* untuk terus dapatkan pautan pembayaran *RM11.99 / 30 Hari*.`
                }, { quoted: msg });
                continue;
            }
            const isExplicitRefSyntax = /^(?:ref|referral|referal|kod|code)\b/i.test(cleanText) || /^(?:CS|REF)-/i.test(extractedRefCode);
            if (matchedReferrer && (!user?.awaitingCheckoutName || isExplicitRefSyntax)) {
                const userCanonicalPhone = user?.phone || phone;
                if (user && (userCanonicalPhone === matchedReferrer.phone || (user.refCode && user.refCode.toUpperCase() === matchedReferrer.refCode.toUpperCase()))) {
                    recordReferralAttempt({
                        rawJid: remoteJid,
                        resolvedPhone: userCanonicalPhone,
                        rawInput: textContent,
                        normalizedCode: matchedReferrer.refCode,
                        status: 'self_referral',
                        reason: 'User attempted to redeem own referral code'
                    });
                    await sendHumanReply(sock, remoteJid, {
                        text: "Ralat: Anda tidak boleh menggunakan kod referral peribadi anda sendiri."
                    }, { quoted: msg });
                    continue;
                }

                if (user && user.referredBy) {
                    const existingCode = user.referredByCode || user.referredBy;
                    recordReferralAttempt({
                        rawJid: remoteJid,
                        resolvedPhone: userCanonicalPhone,
                        rawInput: textContent,
                        normalizedCode: matchedReferrer.refCode,
                        status: 'already_redeemed',
                        reason: `Already redeemed code ${existingCode}`
                    });
                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `Makluman: Akaun anda telah menggunakan kod referral *${existingCode}* sebelum ini. Setiap akaun hanya layak menebus satu kod referral sahaja.` +
                            (!isActive ? `\n\nBalas *subs* untuk terus dapatkan pautan pembayaran *RM11.99 / 30 Hari*.` : '')
                    }, { quoted: msg });
                    continue;
                }

                user.referredBy = matchedReferrer.phone;
                user.referredByCode = matchedReferrer.refCode;
                user.referredAt = new Date().toISOString();
                user.jid = remoteJid;
                if (altJid) user.altJid = altJid;
                if (remoteJid.endsWith('@lid')) {
                    const cleanLid = normalizeIdentifier(remoteJid.split('@')[0].split(':')[0]);
                    if (cleanLid) {
                        user.lid = cleanLid;
                        users[cleanLid] = user;
                    }
                }
                users[user.phone] = user;

                const refJid = matchedReferrer.jid || matchedReferrer.altJid || (matchedReferrer.phone && matchedReferrer.phone.includes('@') ? matchedReferrer.phone : `${matchedReferrer.phone}@s.whatsapp.net`);
                const friendName = msg.pushName || user.name || userCanonicalPhone;

                if (isActive) {
                    // Pengguna sudah berdaftar & aktif tetapi belum pernah menebus kod referral -> rekod & kreditkan terus kepada penaja
                    if (!user.referralCredited) {
                        user.referralCredited = true;
                        normalizeUserTiers(matchedReferrer);
                        matchedReferrer.paidReferrals = (matchedReferrer.paidReferrals || 0) + 1;
                        matchedReferrer.totalPaidReferrals = (matchedReferrer.totalPaidReferrals || 0) + 1;

                        let sponsorMsg = '';
                        if (matchedReferrer.paidReferrals >= 3) {
                            matchedReferrer.paidReferrals -= 3;
                            const refNow = Date.now();
                            const bonusMs = 30 * 24 * 60 * 60 * 1000;
                            const baseWa = (matchedReferrer.waExpiredAt && matchedReferrer.waExpiredAt > refNow) ? matchedReferrer.waExpiredAt : refNow;
                            matchedReferrer.waExpiredAt = baseWa + bonusMs;
                            normalizeUserTiers(matchedReferrer);
                            matchedReferrer.status = 'ACTIVE';
                            const newRefExpStr = new Date(matchedReferrer.waExpiredAt).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
                            sponsorMsg =
                                `🎉 *TAHNIAH! GANJARAN 30 HARI PERCUMA DITERIMA*\n\n` +
                                `Hai *${matchedReferrer.name}*, rakan anda *${friendName}* telah melengkapkan *3/3 referral* menggunakan kod *${matchedReferrer.refCode}*!\n\n` +
                                `Langganan anda telah dilanjutkan *+30 hari percuma* sehingga *${newRefExpStr}*.`;
                        } else {
                            const rem = Math.max(1, 3 - matchedReferrer.paidReferrals);
                            sponsorMsg =
                                `✓ *KEMAJUAN REFERRAL (${matchedReferrer.paidReferrals}/3)*\n\n` +
                                `Hai *${matchedReferrer.name}*, rakan anda *${friendName}* telah melanggan menggunakan kod referral anda (*${matchedReferrer.refCode}*).\n\n` +
                                `Lagi *${rem} orang* rakan untuk menerima ganjaran *30 hari percuma*!`;
                        }

                        users[matchedReferrer.phone] = matchedReferrer;
                        if (matchedReferrer.lid) users[matchedReferrer.lid] = matchedReferrer;
                        if (refJid && !String(matchedReferrer.phone).startsWith('tg_')) {
                            try {
                                await sendHumanReply(sock, refJid, { text: sponsorMsg });
                            } catch {}
                        }
                    }

                    saveUsers(users);
                    recordReferralAttempt({
                        rawJid: remoteJid,
                        resolvedPhone: userCanonicalPhone,
                        rawInput: textContent,
                        normalizedCode: matchedReferrer.refCode,
                        status: 'success',
                        reason: 'Redeemed and credited for registered active user'
                    });

                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `✓ *KOD REFERRAL BERJAYA DISAHKAN*\n\n` +
                            `Tahniah! Kod referral *${matchedReferrer.refCode}* daripada *${matchedReferrer.name}* telah berjaya dipautkan ke akaun anda dan ganjaran penaja telah dikreditkan.\n\n` +
                            `Anda boleh terus menghantar video atau gambar anda sebagai *Document* seperti biasa.`
                    }, { quoted: msg });
                    continue;
                }

                user.status = 'WAITING';
                saveUsers(users);
                recordReferralAttempt({
                    rawJid: remoteJid,
                    resolvedPhone: userCanonicalPhone,
                    rawInput: textContent,
                    normalizedCode: matchedReferrer.refCode,
                    status: 'success',
                    reason: 'Redeemed for non-active registered/new user; generating CHIP checkout'
                });

                let refCheckoutBlock = buildRequireNameForPaymentPrompt(true);
                if (hasConfirmedCustomerName(user)) {
                    try {
                        const chipRes = await createChipCheckout({
                            userKey: userCanonicalPhone,
                            phone: userCanonicalPhone,
                            formattedName: user.realName,
                            planType: 'WA',
                            planTitle: 'Unlimited 30 Hari',
                            amountRM: '11.99',
                            days: 30,
                            platform: 'whatsapp',
                            appliedRefCode: matchedReferrer.refCode || ''
                        });
                        refCheckoutBlock = buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: user.realName, isMarkdown: true });
                        try {
                            await sock.sendMessage(remoteJid, {
                                react: { text: '🔗', key: msg.key }
                            });
                        } catch {}
                    } catch (refPayErr) {
                        console.error(`[CHIP ASIA Referral Checkout Error]:`, refPayErr.message);
                        refCheckoutBlock = `Balas *subs* untuk menjana pautan bayaran *RM11.99 / 30 Hari*.`;
                    }
                } else {
                    user.awaitingCheckoutName = {
                        planType: 'WA',
                        planTitle: 'Unlimited 30 Hari',
                        amountRM: '11.99',
                        days: 30,
                        appliedRefCode: matchedReferrer.refCode || '',
                        requestedAt: Date.now()
                    };
                    saveUsers(users);
                }

                const confirmCaption =
                    `✓ *KOD REFERRAL BERJAYA DISAHKAN*\n\n` +
                    `Tahniah! Kod referral *${matchedReferrer.refCode}* daripada *${matchedReferrer.name}* telah berjaya direkodkan.\n\n` +
                    `${refCheckoutBlock}`;

                await sendHumanReply(sock, remoteJid, { text: confirmCaption }, { quoted: msg });

                // Notifikasi Automatik ke Penaja bahawa kod telah ditebus oleh rakan
                if (refJid && !String(matchedReferrer.phone).startsWith('tg_')) {
                    try {
                        await sendHumanReply(sock, refJid, {
                            text:
                                `✓ *KOD REFERRAL ANDA DIGUNAKAN*\n\n` +
                                `Hai *${matchedReferrer.name}*, rakan anda *${friendName}* (${userCanonicalPhone}) baru sahaja memasukkan kod referral anda (*${matchedReferrer.refCode}*).\n\n` +
                                `Status: Rakan anda sedang membuat pembayaran langganan. Anda akan dimaklumkan sebaik sahaja pembayaran mereka selesai.`
                        });
                        console.log(`[REFERRAL NOTI] Penaja ${matchedReferrer.phone} diberitahu tentang ${userCanonicalPhone} menggunakan kod.`);
                    } catch (notiErr) {
                        console.error(`[REFERRAL NOTI] Gagal hantar notifikasi ke penaja:`, notiErr.message);
                    }
                }

                continue;
            }

            // ---------------------------------------------------------
            // 4. PEMBAYARAN TERUS (BAYAR / PAKEJ / RENEW) ➔ WAJIB NAMA PENUH
            // ---------------------------------------------------------
            if (['bayar', '/bayar', 'pakej', 'beli', 'qr', 'renew', '/renew', 'sambung', 'upgrade', '/upgrade'].includes(cmd) || upperText === 'BAYAR' || upperText === 'PAKEJ') {
                const inlinePayNameRaw = cleanText.replace(/^\/?(?:bayar|pakej|beli|qr|renew|sambung|upgrade)\b[:=\-\s]*/i, '').trim();
                const inlinePayCheck = inlinePayNameRaw ? validateCustomerFullName(inlinePayNameRaw) : { valid: false };
                if (inlinePayCheck.valid && user) {
                    user.realName = inlinePayCheck.formatted;
                    user.name = inlinePayCheck.formatted;
                    user.awaitingCheckoutName = null;
                }
                if (user) {
                    user.jid = remoteJid;
                    if (altJid) user.altJid = altJid;
                    saveUsers(users);
                }

                if (!hasConfirmedCustomerName(user)) {
                    if (user) {
                        user.awaitingCheckoutName = {
                            planType: 'WA',
                            planTitle: 'Unlimited 30 Hari',
                            amountRM: '11.99',
                            days: 30,
                            appliedRefCode: user?.referredByCode || '',
                            requestedAt: Date.now()
                        };
                        saveUsers(users);
                    }
                    await sendHumanReply(sock, remoteJid, {
                        text: buildRequireNameForPaymentPrompt(true)
                    }, { quoted: msg });
                    continue;
                }

                if (!isActive && user) {
                    user.status = 'WAITING';
                    saveUsers(users);
                }

                try {
                    const chipRes = await createChipCheckout({
                        userKey: phone,
                        phone: phone,
                        formattedName: user.realName,
                        planType: 'WA',
                        planTitle: 'Unlimited 30 Hari',
                        amountRM: '11.99',
                        days: 30,
                        platform: 'whatsapp',
                        appliedRefCode: user?.referredByCode || ''
                    });

                    await sendHumanReply(sock, remoteJid, {
                        text: buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: user.realName, isMarkdown: true })
                    }, { quoted: msg });
                } catch (err) {
                    await sendHumanReply(sock, remoteJid, {
                        text: `Maaf, terdapat ralat semasa menjana pautan CHIP In Asia: ${err.message}.`
                    }, { quoted: msg });
                }
                continue;
            }

            // ---------------------------------------------------------
            // 5. ALIRAN START ONBOARDING & BANTUAN / STATUS PENGGUNA
            // ---------------------------------------------------------
            if (['start', '/start', 'mula', 'menu'].includes(cmd) || upperText === 'START') {
                if (user) {
                    user.jid = remoteJid;
                    if (altJid) user.altJid = altJid;
                }

                if (isActive) {
                    if (!user.refCode) user.refCode = generateReferralCode(user.name, users);
                    user.refSentToExisting = true;
                    saveUsers(users);

                    const activeExpMs = user.waExpiredAt || user.expiredAt || user.subscriptionExpiry || 0;
                    const waStr = isSuperAdmin
                        ? 'Tanpa Had (Super Admin)'
                        : new Date(activeExpMs).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    const daysLeftText = isSuperAdmin
                        ? 'Tanpa Had'
                        : `${Math.max(0, Math.ceil((activeExpMs - Date.now()) / (1000 * 60 * 60 * 24)))} hari lagi`;
                    const currentMode = isSuperAdmin ? (user.preferredMode || 'WA') : (user.preferredMode === 'WASPLIT' ? 'WASPLIT' : 'WA');
                    const currentModeLabel = currentMode === 'TTHDR'
                        ? 'TikTok 10-bit HDR10+ Glow (Superadmin)'
                        : (currentMode === 'TT'
                            ? 'TikTok Crystal 1080p SDR (Superadmin)'
                            : (currentMode === 'WASPLIT' ? 'WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)' : 'WhatsApp Status HD (Video Penuh)'));

                    await sendHumanReply(sock, remoteJid, {
                        text:
                            `✓ *Akaun Wasap Clear Anda Aktif*\n\n` +
                            `• Status: *Unlimited Usage*\n` +
                            `• Sah Sehingga: *${waStr}* (*${daysLeftText}*)\n` +
                            `• Mod Semasa: *${currentModeLabel}*\n` +
                            `• Kod Referral Anda: *${user.refCode}*\n\n` +
                            `Sila hantar video atau gambar anda menggunakan *Document*, tunggu proses selesai, dan terus *Forward* ke *Status*.\n` +
                            `• Taip *BANTUAN* untuk semak profil penuh & senarai referral anda.`
                    }, { quoted: msg });
                } else {
                    if (user) saveUsers(users);

                    if (fs.existsSync(START_BANNER_PATH)) {
                        await sendHumanReply(sock, remoteJid, {
                            image: fs.readFileSync(START_BANNER_PATH)
                        }, { quoted: msg });
                        await sendCachedMessage(sock, remoteJid, { text: WELCOME_FREE_MESSAGE });
                    } else {
                        await sendHumanReply(sock, remoteJid, { text: WELCOME_FREE_MESSAGE }, { quoted: msg });
                    }
                }
                continue;
            }

            if (['bantuan', '/bantuan', 'help', '/help', 'status', 'baki', 'langganan', 'akaun'].includes(cmd)) {
                if (user && !user.refCode) {
                    user.refCode = generateReferralCode(user.name || phone, users);
                    saveUsers(users);
                }

                const fmtDateMY = (val) => {
                    if (!val) return '-';
                    const d = new Date(val);
                    if (isNaN(d.getTime())) return '-';
                    return d.toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
                };

                const displayName = user?.name || formatTitleCaseName(msg.pushName, phone) || phone;
                const myRefCode = user?.refCode || '-';
                const subsStartRaw = user?.subscribedAt || (isActive ? (user?.registeredAt || user?.createdAt) : null);
                const subsStartStr = isSuperAdmin ? 'Super Admin' : (subsStartRaw ? fmtDateMY(subsStartRaw) : 'Belum Melanggan');
                const expMs = user?.waExpiredAt || user?.expiredAt || null;
                const subsEndStr = isSuperAdmin
                    ? 'Tanpa Had (Super Admin)'
                    : (waActive && expMs ? fmtDateMY(expMs) : 'Tiada Langganan Aktif');
                const daysLeft = isSuperAdmin
                    ? 'Tanpa Had'
                    : (waActive && expMs ? `${Math.max(0, Math.ceil((expMs - Date.now()) / (1000 * 60 * 60 * 24)))} hari lagi` : '0 hari');

                const dailyUsage = user ? ensureDailyFreeUsage(user) : { videos: 0, photos: 0 };
                const statusLine = isSuperAdmin
                    ? 'Aktif (Super Admin Unlimited)'
                    : (waActive
                        ? 'Aktif (Unlimited — RM11.99 / 30 Hari)'
                        : `Akaun Percuma (Baki hari ini: ${Math.max(0, 1 - (dailyUsage.videos || 0))} Video, ${Math.max(0, 1 - (dailyUsage.photos || 0))} Photo)`);

                // Cari semua rakan yang guna kod referral user ini
                const seenRefPhones = new Set();
                const referredFriends = [];
                for (const uRec of Object.values(users)) {
                    if (!uRec || !uRec.phone || uRec.phone === user?.phone || seenRefPhones.has(uRec.phone)) continue;
                    const matchedByPhone = user?.phone && uRec.referredBy === user.phone;
                    const matchedByCode = myRefCode !== '-' && uRec.referredByCode && uRec.referredByCode.toUpperCase() === myRefCode.toUpperCase();
                    if (matchedByPhone || matchedByCode) {
                        seenRefPhones.add(uRec.phone);
                        const friendPaid = !!(uRec.referralCredited || hasWaAccess(uRec, false));
                        referredFriends.push({
                            name: uRec.name || uRec.phone,
                            phone: uRec.phone,
                            paid: friendPaid
                        });
                    }
                }

                const paidReferralsCount = user?.paidReferrals || 0;
                const remainingForFree = Math.max(1, 3 - paidReferralsCount);
                const friendsListText = referredFriends.length > 0
                    ? referredFriends.map((f, idx) => `  ${idx + 1}. *${f.name}* (${f.phone}) — ${f.paid ? 'Sudah Melanggan ✓' : 'Belum Bayar'}`).join('\n')
                    : '  _Belum ada rakan menggunakan kod anda lagi._';

                await sendHumanReply(sock, remoteJid, {
                    text:
                        `📋 *MAKLUMAT AKAUN & BANTUAN WASAP CLEAR*\n\n` +
                        `*Profil Anda:*\n` +
                        `• Nama: *${displayName}*\n` +
                        `• Status: *${statusLine}*\n` +
                        `• Tarikh Mula Langganan: *${subsStartStr}*\n` +
                        `• Tarikh Tamat Langganan: *${subsEndStr}*\n` +
                        `• Baki Tempoh: *${daysLeft}*\n\n` +
                        `*Program Referral (3 Rakan = 30 Hari Percuma):*\n` +
                        `• Kod Referral Anda: *${myRefCode}*\n` +
                        `• Kemajuan Ganjaran: *${paidReferralsCount}/3 rakan* (Lagi *${remainingForFree} orang* melanggan untuk dapat *30 hari percuma*!)\n` +
                        `• Senarai Rakan Guna Kod Anda (${referredFriends.length}):\n${friendsListText}\n\n` +
                        (waActive || isSuperAdmin
                            ? `Hantar video atau gambar anda sebagai *Document* untuk terus diproses ke kualiti HD.`
                            : `Reply *subs* untuk langgan *RM11.99 / 30 Hari* (unlimited), atau hantar kod referral kawan jika ada.`)
                }, { quoted: msg });
                continue;
            }

            // ---------------------------------------------------------
            // 5B. TANGKAP JAWAPAN NAMA PENUH SEBELUM GERBANG BAYARAN CHIP
            // ---------------------------------------------------------
            const hasMediaAttached = !!(
                inner.imageMessage ||
                inner.videoMessage ||
                inner.documentMessage ||
                inner.documentWithCaptionMessage?.message?.documentMessage
            );
            if (!hasMediaAttached && cleanText && user?.awaitingCheckoutName) {
                if (['batal', '/batal', 'cancel', '/cancel', 'exit'].includes(cmd)) {
                    user.awaitingCheckoutName = null;
                    saveUsers(users);
                    await sendHumanReply(sock, remoteJid, {
                        text: `Permintaan langganan dibatalkan. Taip *subs* pada bila-bila masa jika ingin melanggan semula.`
                    }, { quoted: msg });
                    continue;
                }
                const reqAgeMs = Date.now() - Number(user.awaitingCheckoutName.requestedAt || 0);
                if (reqAgeMs < 30 * 60 * 1000) {
                    const nameCheck = validateCustomerFullName(cleanText);
                    if (!nameCheck.valid) {
                        await sendHumanReply(sock, remoteJid, {
                            text:
                                `⚠️ ${nameCheck.reason}\n\n` +
                                `Sila balas dengan *Nama Penuh* anda terlebih dahulu untuk menjana pautan bayaran CHIP In Asia (contoh: *Ahmad Bin Ali*), atau taip *batal*.`
                        }, { quoted: msg });
                        continue;
                    }

                    const pendingCheckout = user.awaitingCheckoutName;
                    user.realName = nameCheck.formatted;
                    user.name = nameCheck.formatted;
                    user.awaitingCheckoutName = null;
                    if (!isActive) user.status = 'WAITING';
                    user.jid = remoteJid;
                    if (altJid) user.altJid = altJid;
                    saveUsers(users);

                    try {
                        await sock.sendMessage(remoteJid, {
                            react: { text: '⏳', key: msg.key }
                        });
                    } catch {}

                    try {
                        const chipRes = await createChipCheckout({
                            userKey: phone,
                            phone: phone,
                            formattedName: nameCheck.formatted,
                            planType: pendingCheckout.planType || 'WA',
                            planTitle: pendingCheckout.planTitle || 'Unlimited 30 Hari',
                            amountRM: pendingCheckout.amountRM || '11.99',
                            days: pendingCheckout.days || 30,
                            platform: 'whatsapp',
                            appliedRefCode: pendingCheckout.appliedRefCode || user?.referredByCode || ''
                        });

                        await sendHumanReply(sock, remoteJid, {
                            text: buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: nameCheck.formatted, isMarkdown: true })
                        }, { quoted: msg });

                        try {
                            await sock.sendMessage(remoteJid, {
                                react: { text: '🔗', key: msg.key }
                            });
                        } catch {}
                    } catch (err) {
                        console.error(`[CHIP ASIA Name Checkout Error] ${phone}:`, err.message);
                        await sendHumanReply(sock, remoteJid, {
                            text: `Maaf, terdapat ralat semasa menjana pautan CHIP In Asia: ${err.message}. Sila taip *subs* untuk cuba semula.`
                        }, { quoted: msg });
                    }
                    continue;
                } else {
                    user.awaitingCheckoutName = null;
                    saveUsers(users);
                }
            }

            // ---------------------------------------------------------
            // 6. PENGESANAN MEDIA & SEKATAN KUOTA HARIAN / LANGGANAN
            // ---------------------------------------------------------
            const isDirectImage = !!inner.imageMessage;
            const docMsg = inner.documentMessage || inner.documentWithCaptionMessage?.message?.documentMessage;
            const docMime = (docMsg?.mimetype || '').toLowerCase().split(';')[0].trim();
            const docFileName = (docMsg?.fileName || docMsg?.title || '').trim();
            const docExt = path.extname(docFileName).toLowerCase();

            const VIDEO_EXTS = new Set(['.mp4', '.mov', '.m4v', '.mkv', '.avi', '.webm', '.3gp']);
            const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);
            const MIME_TO_VIDEO_EXT = {
                'video/mp4': '.mp4',
                'video/quicktime': '.mov',
                'application/quicktime': '.mov',
                'application/x-quicktimeplayer': '.mov',
                'application/mp4': '.mp4',
                'video/x-m4v': '.m4v',
                'video/x-matroska': '.mkv',
                'video/x-msvideo': '.avi',
                'video/avi': '.avi',
                'video/webm': '.webm',
                'video/3gpp': '.3gp',
                'video/3gpp2': '.3gp'
            };

            const isHeicDoc = !!docMsg && (
                docExt === '.heic' ||
                docExt === '.heif' ||
                docMime === 'image/heic' ||
                docMime === 'image/heif' ||
                docMime.startsWith('image/heic') ||
                docMime.startsWith('image/heif')
            );
            const isDocImage = !!docMsg && (docMime.startsWith('image/') || IMAGE_EXTS.has(docExt));
            const isOctetVideoFallback = !!docMsg && !isDocImage && !isHeicDoc && !docExt && (docMime === 'application/octet-stream' || docMime === '');
            const isDocVideo = !!docMsg && !isDocImage && !isHeicDoc && (
                docMime.startsWith('video/') ||
                docMime === 'application/quicktime' ||
                docMime === 'application/x-quicktimeplayer' ||
                docMime === 'application/mp4' ||
                VIDEO_EXTS.has(docExt) ||
                isOctetVideoFallback
            );

            if (!inner.videoMessage && !isDirectImage && !isDocVideo && !isDocImage) {
                if (docMsg) {
                    pushWaDebugLog('doc.skip', `jid=${remoteJid} mime=${docMime || 'none'} file=${docFileName || 'none'}`);
                }
                continue;
            }

            if (inner.videoMessage) {
                await sendHumanReply(sock, remoteJid, {
                    text:
                        `PERINGATAN FORMAT PENGHANTARAN VIDEO\n\n` +
                        `Video ini dikesan dihantar melalui mod biasa, jadi WhatsApp akan memampatkan kualiti video tersebut.\n\n` +
                        `Sila hantar semula video sebagai *file / document*:\n` +
                        `1. Tekan ikon Lampiran (+ atau klip kertas)\n` +
                        `2. Pilih *Document* > Pilih daripada galeri\n` +
                        `3. Hantar video anda sebagai document.`
                }, { quoted: msg });
                continue;
            }

            const mediaCaptionRaw = (docMsg?.caption || inner.imageMessage?.caption || inner.videoMessage?.caption || textContent || '').trim();
            const mediaCaptionUpper = mediaCaptionRaw.toUpperCase();
            let explicitCaptionMode = null;
            if (/^IGH(\b|$)/i.test(mediaCaptionRaw)) {
                explicitCaptionMode = 'IGH';
            } else if (/\b(WASPLIT|SPLIT)\b/.test(mediaCaptionUpper)) {
                explicitCaptionMode = 'WASPLIT';
            } else if (/\b(TTHDR|HDR10|HDR)\b/.test(mediaCaptionUpper)) {
                explicitCaptionMode = 'TTHDR';
            } else if (/\b(TT|TIKTOK)\b/.test(mediaCaptionUpper)) {
                explicitCaptionMode = 'TT';
            } else if (/\b(WA|WHATSAPP)\b/.test(mediaCaptionUpper)) {
                explicitCaptionMode = 'WA';
            }
            const isIghTriggered = (
                explicitCaptionMode === 'IGH' ||
                userQueueState.armedSecretMode === 'IGH' ||
                userQueueState.activeBatchMode === 'IGH'
            );
            if (isIghTriggered && userQueueState.armedSecretMode === 'IGH') {
                userQueueState.activeBatchMode = 'IGH';
                userQueueState.armedSecretMode = null;
            }
            let effectiveMode = isIghTriggered ? 'IGH' : (explicitCaptionMode || user?.preferredMode || 'WA');

            if (effectiveMode === 'TT' || effectiveMode === 'TTHDR') {
                if (!isSuperAdminSender(msg, senderJid, user)) {
                    if (user && (user.preferredMode === 'TT' || user.preferredMode === 'TTHDR')) {
                        user.preferredMode = 'WA';
                        saveUsers(users);
                    }
                    await sendHumanReply(sock, remoteJid, {
                        text: `🔒 Mod *TT* dan *TTHDR* dikhaskan untuk akses Superadmin sahaja buat masa ini.`
                    }, { quoted: msg });
                    continue;
                }
            }

            const isPaidOrAdmin = isActive || isSuperAdminSender(msg, senderJid, user);

            // ---------------------------------------------------------
            // 7. CABANG A: PEMPROSESAN FOTO / IMEJ (Resolusi 2560px HD)
            // ---------------------------------------------------------
            if (isDirectImage || isDocImage) {
                const isHeicJob = isHeicDoc;
                const heicExt = docExt === '.heif' ? '.heif' : '.heic';

                userQueueState.readyQueue.push({
                    msg,
                    remoteJid,
                    senderJid,
                    userKey: userQueueKey,
                    userPhone: user?.phone || phone || null,
                    mediaType: 'photo',
                    mode: isIghTriggered ? 'IGH' : 'PHOTO',
                    isSuperAdmin,
                    isHeicJob,
                    heicExt,
                    sock,
                    queuedAt: Date.now()
                });
                sock.sendMessage(remoteJid, { react: { text: '⏳', key: msg.key } }).catch(() => {});

                const totalQueued = userQueueState.readyQueue.length + userQueueState.pendingModeItems.length;
                if ((userQueueState.isProcessing || totalQueued > 1) && !userQueueState.queueWarned) {
                    userQueueState.queueWarned = true;
                    try {
                        await sendHumanReply(sock, remoteJid, { text: QUEUE_WAIT_REMINDER }, { quoted: msg });
                    } catch {}
                }

                processUserQueue(userQueueKey).catch(err => console.error('[processUserQueue Photo Error]:', err));
                continue;
            }

            // ---------------------------------------------------------
            // 8. CABANG B: PEMPROSESAN DOKUMEN VIDEO (WA 60FPS / TIKTOK 1080P 60FPS)
            // ---------------------------------------------------------
            if (isDocVideo) {
                const fileLength = Number(docMsg.fileLength || 0);
                const sizeMB = (fileLength / (1024 * 1024)).toFixed(1);
                const videoInputExt = VIDEO_EXTS.has(docExt) ? docExt : (MIME_TO_VIDEO_EXT[docMime] || '.mp4');
                const dailyUsageNow = (!isPaidOrAdmin && user) ? ensureDailyFreeUsage(user) : null;
                const alreadyOverVideoQuota = !!(dailyUsageNow && dailyUsageNow.videos >= 1);

                const resolvedMode = isIghTriggered ? 'IGH' : (explicitCaptionMode || userQueueState.activeBatchMode || user?.preferredMode || 'WA');
                const videoJob = {
                    msg,
                    remoteJid,
                    senderJid,
                    userKey: userQueueKey,
                    userPhone: user?.phone || phone || null,
                    mediaType: 'video',
                    mode: (resolvedMode === 'IGH' || resolvedMode === 'TTHDR' || resolvedMode === 'TT' || resolvedMode === 'WASPLIT') ? resolvedMode : 'WA',
                    isSuperAdmin,
                    sizeMB,
                    videoInputExt,
                    sock,
                    queuedAt: Date.now()
                };

                userQueueState.readyQueue.push(videoJob);
                sock.sendMessage(remoteJid, { react: { text: '⏳', key: msg.key } }).catch(() => {});

                const totalQueued = userQueueState.readyQueue.length + userQueueState.pendingModeItems.length;
                if (!alreadyOverVideoQuota && (userQueueState.isProcessing || totalQueued > 1) && !userQueueState.queueWarned) {
                    userQueueState.queueWarned = true;
                    try {
                        await sendHumanReply(sock, remoteJid, { text: QUEUE_WAIT_REMINDER }, { quoted: msg });
                    } catch {}
                }

                processUserQueue(userQueueKey).catch(err => console.error('[processUserQueue Video Error]:', err));
            }
            } catch (msgErr) {
                pushWaDebugLog('upsert.error', msgErr?.message || String(msgErr));
                console.error('[messages.upsert Error]:', msgErr);
            }
        }
    });
    } catch (err) {
        console.error('[startBot Error]:', err);
        waConnectionState.lastError = err.message;
        if (!isShuttingDown && !reconnectTimer) {
            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                startBot();
            }, 15000);
        }
    } finally {
        isStartingBot = false;
    }
}

// =====================================================================
// TELEGRAM BOT INTEGRATION (BERKONGSI PANGKALAN DATA & HITPAY)
// =====================================================================
async function tgApi(method, body) {
    if (!TELEGRAM_BOT_TOKEN) throw new Error('TELEGRAM_BOT_TOKEN not configured');
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
    });
    const data = await res.json();
    if (!data.ok) {
        throw new Error(data.description || `Telegram API error on ${method}`);
    }
    return data.result;
}

async function sendTelegramMessage(chatId, text, replyToMessageId = null) {
    if (!TELEGRAM_BOT_TOKEN || !chatId) return null;
    try {
        const payload = { chat_id: String(chatId), text: String(text || '') };
        if (replyToMessageId) payload.reply_to_message_id = replyToMessageId;
        return await tgApi('sendMessage', payload);
    } catch (err) {
        console.error(`[TELEGRAM] Gagal hantar mesej ke ${chatId}:`, err.message);
        return null;
    }
}

async function sendTelegramMedia(chatId, mediaType, filePath, caption, replyToMessageId = null) {
    if (!TELEGRAM_BOT_TOKEN || !chatId) return null;
    const buf = await fs.promises.readFile(filePath);
    const form = new FormData();
    form.append('chat_id', String(chatId));
    if (caption) form.append('caption', caption);
    if (replyToMessageId) form.append('reply_to_message_id', String(replyToMessageId));

    const fileName = path.basename(filePath);
    if (mediaType === 'photo') {
        form.append('photo', new Blob([buf], { type: 'image/jpeg' }), fileName);
        const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
            method: 'POST',
            body: form
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.description || 'Telegram sendPhoto failed');
        return data.result;
    } else if (mediaType === 'document') {
        form.append('document', new Blob([buf], { type: 'video/mp4' }), fileName);
        const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`, {
            method: 'POST',
            body: form
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.description || 'Telegram sendDocument failed');
        return data.result;
    } else {
        form.append('supports_streaming', 'true');
        form.append('video', new Blob([buf], { type: 'video/mp4' }), fileName);
        const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendVideo`, {
            method: 'POST',
            body: form
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.description || 'Telegram sendVideo failed');
        return data.result;
    }
}

async function downloadTelegramFile(fileId, maxBytes = 20 * 1024 * 1024, destPath) {
    const fileInfo = await tgApi('getFile', { file_id: fileId });
    if (fileInfo.file_size && fileInfo.file_size > maxBytes) {
        throw new Error(`Saiz file melebihi had maksimum 20 MB Telegram Bot (${(fileInfo.file_size / (1024 * 1024)).toFixed(1)} MB).`);
    }
    const fileUrl = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${fileInfo.file_path}`;
    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error(`Gagal muat turun file Telegram (HTTP ${res.status})`);
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > maxBytes) {
        throw new Error(`Saiz file melebihi had maksimum 20 MB Telegram Bot (${(arrayBuf.byteLength / (1024 * 1024)).toFixed(1)} MB).`);
    }
    await fs.promises.writeFile(destPath, Buffer.from(arrayBuf));
    return destPath;
}

function getOrCreateTelegramUser(users, chatId, displayName) {
    const tgKey = `tg_${chatId}`;
    const cleanDisplayName = formatTitleCaseName(displayName, chatId);
    let user = users[tgKey] || Object.values(users).find(u => String(u.telegramChatId || '') === String(chatId));
    if (!user) {
        user = normalizeUserTiers({
            phone: tgKey,
            telegramChatId: String(chatId),
            name: cleanDisplayName,
            status: 'NEW',
            createdAt: Date.now(),
            waExpiredAt: null,
            ttExpiredAt: null,
            preferredMode: 'WA',
            refCode: null,
            referredBy: null,
            paidReferrals: 0,
            totalPaidReferrals: 0,
            refSentToExisting: false,
            reminded3Days: false,
            jid: null,
            altJid: null
        });
        users[tgKey] = user;
        saveUsers(users);
    } else {
        normalizeUserTiers(user);
        if (cleanDisplayName && /^user\s*\d*$/i.test(user.name)) {
            user.name = cleanDisplayName;
        }
        if (!user.telegramChatId) {
            user.telegramChatId = String(chatId);
        }
        saveUsers(users);
    }
    return { tgKey, user };
}

async function handleTelegramMessage(tgMsg) {
    if (!tgMsg || !tgMsg.chat) return;
    const chatId = String(tgMsg.chat.id);
    const msgId = tgMsg.message_id;
    const rawFromName = [tgMsg.from?.first_name, tgMsg.from?.last_name].filter(Boolean).join(' ') || tgMsg.from?.username || '';
    const fromName = formatTitleCaseName(rawFromName, chatId);
    const textContent = (tgMsg.text || tgMsg.caption || '').trim();
    const textParts = textContent.split(/\s+/);
    const cmdRaw = (textParts[0] || '').toLowerCase();
    const cmd = cmdRaw.split('@')[0];
    const upperText = textContent.toUpperCase();

    const users = loadUsers();
    const { tgKey, user } = getOrCreateTelegramUser(users, chatId, fromName);
    const isSuperAdmin = isPrimaryAdmin(user.phone) || isPrimaryAdmin(user.linkedWaPhone);
    const waActive = hasWaAccess(user, isSuperAdmin);
    const ttActive = hasTtAccess(user, isSuperAdmin);
    const isActive = waActive || ttActive;
    const cleanPkgTemplate = PACKAGE_TEMPLATE.replace(/\*/g, '');

    const cleanTgModeNum = textContent.trim().replace(/\.$/, '');
    const isTgModeReply = !!(user && (user.awaitingModeChoice || user.pendingVideoMode) && ['1', '2', '3', '4'].includes(cleanTgModeNum) && !tgMsg.document && !tgMsg.video && !tgMsg.photo);
    const tgModeChoiceTarget = isTgModeReply
        ? (cleanTgModeNum === '1' ? 'WA' : (cleanTgModeNum === '2' ? 'WASPLIT' : (cleanTgModeNum === '3' ? 'TT' : 'TTHDR')))
        : null;

    if (['/mode', 'mode', '/mod', 'mod'].includes(cmd)) {
        user.awaitingModeChoice = true;
        saveUsers(users);
        if (isSuperAdmin) {
            const curMode = user.preferredMode || 'WA';
            const curLabel = curMode === 'TTHDR'
                ? 'TikTok 10-bit HDR10+ Glow (Superadmin)'
                : (curMode === 'TT'
                    ? 'TikTok Crystal 1080p SDR (Superadmin)'
                    : (curMode === 'WASPLIT' ? 'WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)' : 'WhatsApp Status HD (Video Penuh)'));
            await sendTelegramMessage(chatId,
                `PILIH MOD PEMPROSESAN VIDEO (SUPERADMIN)\n` +
                `Mod semasa: ${curLabel}\n\n` +
                `Balas nombor atau arahan di bawah:\n` +
                `• 1 atau /wa — WhatsApp Status HD (Video Penuh)\n` +
                `• 2 atau /wasplit — WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)\n` +
                `• 3 atau /tt — TikTok Crystal 1080p SDR (Superadmin)\n` +
                `• 4 atau /tthdr — TikTok 10-bit HDR10+ Glow (Superadmin)`,
                msgId
            );
        } else {
            const curMode = user.preferredMode === 'WASPLIT' ? 'WASPLIT' : 'WA';
            const curLabel = curMode === 'WASPLIT'
                ? 'WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)'
                : 'WhatsApp Status HD (Video Penuh)';
            await sendTelegramMessage(chatId,
                `PILIH MOD PEMPROSESAN VIDEO\n` +
                `Mod semasa: ${curLabel}\n\n` +
                `Balas nombor atau arahan di bawah:\n` +
                `• 1 atau /wa — WhatsApp Status HD (Video Penuh)\n` +
                `• 2 atau /wasplit — WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)`,
                msgId
            );
        }
        return;
    }

    if (tgModeChoiceTarget === 'TTHDR' || ['/tthdr', 'tthdr', '/hdr', 'hdr', '/tiktokhdr', 'tiktokhdr'].includes(cmd)) {
        if (!isSuperAdmin) {
            user.preferredMode = 'WA';
            user.awaitingModeChoice = false;
            saveUsers(users);
            await sendTelegramMessage(chatId, `🔒 Mod TT dan TTHDR dikhaskan untuk akses Superadmin sahaja buat masa ini.`, msgId);
            return;
        }
        user.preferredMode = 'TTHDR';
        user.awaitingModeChoice = false;
        saveUsers(users);
        await sendTelegramMessage(chatId,
            `✓ MOD TIKTOK 10-BIT HDR10+ GLOW AKTIF (SUPERADMIN)\n\n` +
            `Semua video selepas ini akan diproses pada 1080p 30/60fps CFR (10-bit HEVC hvc1, 15 Mbps VBV, +faststart) untuk kelancaran Galeri & kualiti HDR10+ penuh kepada semua penonton.\n\n` +
            `• Akses: Tanpa Had (Superadmin 0194066718)\n` +
            `• Hantar /tt, /wa, /wasplit, atau /mode untuk tukar mod.`,
            msgId
        );
        return;
    }

    if (tgModeChoiceTarget === 'TT' || ['/tt', 'tt', '/tiktok', 'tiktok'].includes(cmd)) {
        if (!isSuperAdmin) {
            user.preferredMode = 'WA';
            user.awaitingModeChoice = false;
            saveUsers(users);
            await sendTelegramMessage(chatId, `🔒 Mod TT dan TTHDR dikhaskan untuk akses Superadmin sahaja buat masa ini.`, msgId);
            return;
        }
        user.preferredMode = 'TT';
        user.awaitingModeChoice = false;
        saveUsers(users);
        await sendTelegramMessage(chatId,
            `✓ MOD TIKTOK CRYSTAL 1080P (SDR) AKTIF (SUPERADMIN)\n\n` +
            `Semua video selepas ini akan diproses pada 1080p 30/60fps CFR (H.264 High L4.2, 15 Mbps VBV, +faststart) untuk kelancaran Galeri & ketajaman maksimum kepada semua penonton.\n\n` +
            `• Akses: Tanpa Had (Superadmin 0194066718)\n` +
            `• Hantar /tthdr, /wa, /wasplit, atau /mode untuk tukar mod.`,
            msgId
        );
        return;
    }

    if (tgModeChoiceTarget === 'WASPLIT' || ['/wasplit', 'wasplit', '/split', 'split'].includes(cmd)) {
        user.preferredMode = 'WASPLIT';
        user.awaitingModeChoice = false;
        saveUsers(users);
        if (waActive) {
            const waExp = isSuperAdmin ? 'Tanpa Had (Super Admin)' : new Date(user.waExpiredAt).toLocaleDateString('ms-MY');
            await sendTelegramMessage(chatId,
                `✓ MOD WHATSAPP STATUS AUTO-POTONG 60S HD (WASPLIT) AKTIF\n\n` +
                `Semua video melebihi 60 saat yang anda hantar selepas ini akan dipotong secara automatik kepada bahagian 59.5 saat 60fps HD (Part 1, 2, 3...) mengikut had 1 minit WhatsApp Status.\n\n` +
                `• Status WhatsApp HD: Aktif sehingga ${waExp}\n` +
                `• Hantar /wa untuk mod Video Penuh, atau /mode untuk senarai mod.`,
                msgId
            );
        } else {
            await sendTelegramMessage(chatId,
                `Mod pilihan ditetapkan ke WhatsApp Status Auto-Potong 60s HD (WASPLIT), namun anda belum mempunyai langganan active.\n\nBalas 1 untuk WhatsApp Status HD (RM11.99 / 30 Hari).`,
                msgId
            );
        }
        return;
    }

    if (tgModeChoiceTarget === 'WA' || ['/wa', 'wa', '/whatsapp', 'whatsapp'].includes(cmd)) {
        user.preferredMode = 'WA';
        user.awaitingModeChoice = false;
        saveUsers(users);
        if (waActive) {
            const waExp = isSuperAdmin ? 'Tanpa Had (Super Admin)' : new Date(user.waExpiredAt).toLocaleDateString('ms-MY');
            await sendTelegramMessage(chatId,
                `✓ MOD WHATSAPP STATUS HD (VIDEO PENUH) AKTIF\n\n` +
                `Semua video dan foto yang anda hantar selepas ini akan diproses menggunakan profil WhatsApp Status HD (1080p / 4K 60fps CRF+VBV + Foto QHD+).\n\n` +
                `• Status WhatsApp HD: Aktif sehingga ${waExp}\n` +
                `• Hantar /wasplit untuk mod Auto-Potong HD, atau /mode untuk senarai mod.`,
                msgId
            );
        } else {
            await sendTelegramMessage(chatId,
                `Mod pilihan ditetapkan ke WhatsApp Status HD (Video Penuh), namun anda belum mempunyai langganan active.\n\nBalas 1 atau /start untuk dapatkan pautan bayaran WhatsApp Status HD (RM11.99 / 30 Hari).`,
                msgId
            );
        }
        return;
    }

    if (user && user.awaitingModeChoice) {
        user.awaitingModeChoice = false;
        saveUsers(users);
    }

    if (cmd === '/link') {
        const targetCode = (textParts[1] || '').trim().toUpperCase();
        if (!targetCode) {
            await sendTelegramMessage(chatId, `Sila sertakan kod rujukan akaun anda. Contoh: /link ${user.refCode || 'KODANDA'}`, msgId);
            return;
        }
        const targetAcc = Object.values(users).find(u => u.refCode && u.refCode.toUpperCase() === targetCode);
        if (!targetAcc) {
            await sendTelegramMessage(chatId, `Kod rujukan ${targetCode} tidak ditemui. Sila semak kod anda menggunakan arahan STATUS di WhatsApp.`, msgId);
            return;
        }
        if (targetAcc === user) {
            await sendTelegramMessage(chatId, `Kod ${targetCode} adalah kod akaun Telegram ini sendiri.`, msgId);
            return;
        }
        normalizeUserTiers(user);
        normalizeUserTiers(targetAcc);
        const mergedWa = Math.max(user.waExpiredAt || 0, targetAcc.waExpiredAt || 0);
        const mergedTt = Math.max(user.ttExpiredAt || 0, targetAcc.ttExpiredAt || 0);
        const nowMs = Date.now();

        user.waExpiredAt = mergedWa;
        user.ttExpiredAt = mergedTt;
        user.expiredAt = Math.max(mergedWa, mergedTt);
        targetAcc.waExpiredAt = mergedWa;
        targetAcc.ttExpiredAt = mergedTt;
        targetAcc.expiredAt = Math.max(mergedWa, mergedTt);

        if (mergedWa > nowMs || mergedTt > nowMs) {
            user.status = 'ACTIVE';
            targetAcc.status = 'ACTIVE';
        }
        targetAcc.telegramChatId = chatId;
        user.telegramChatId = chatId;
        if (targetAcc.phone && !String(targetAcc.phone).startsWith('tg_')) {
            user.linkedWaPhone = targetAcc.phone;
        }
        saveUsers(users);

        const waStr = mergedWa > nowMs ? new Date(mergedWa).toLocaleDateString('ms-MY') : 'Tiada';
        await sendTelegramMessage(chatId,
            `✓ AKAUN BERJAYA DIPAUTKAN\n\n` +
            `Langganan anda kini diselaraskan antara WhatsApp dan Telegram:\n` +
            `• WhatsApp Status HD: ${waStr}`,
            msgId
        );
        return;
    }

    const tgTrimmedLower = textContent.trim().toLowerCase();
    if ((['subs', '/subs', 'subscribe', '/subscribe'].includes(cmd) || tgTrimmedLower === '1' || tgTrimmedLower === '1.') && !tgMsg.document && !tgMsg.video && !tgMsg.photo) {
        if (waActive || isSuperAdmin) {
            const activeExpStr = isSuperAdmin
                ? 'Tanpa Had (Super Admin)'
                : new Date(user.waExpiredAt).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
            await sendTelegramMessage(chatId,
                `Akaun Wasap Clear anda kini aktif sehingga ${activeExpStr} dengan akses unlimited usage.\n\nSila hantar fail anda sebagai File tanpa compression, tunggu proses selesai, dan terus Forward ke Status.`,
                msgId
            );
            return;
        }
        const inlineTgSubName = (tgTrimmedLower === '1' || tgTrimmedLower === '1.')
            ? ''
            : textContent.trim().replace(/^\/?(?:subs|subscribe)\b[:=\-\s]*/i, '').trim();
        const inlineTgSubCheck = inlineTgSubName ? validateCustomerFullName(inlineTgSubName) : { valid: false };
        if (inlineTgSubCheck.valid) {
            user.realName = inlineTgSubCheck.formatted;
            user.name = inlineTgSubCheck.formatted;
            user.awaitingCheckoutName = null;
            saveUsers(users);
        }

        if (!hasConfirmedCustomerName(user)) {
            user.awaitingCheckoutName = {
                planType: 'WA',
                planTitle: 'Unlimited 30 Hari',
                amountRM: '11.99',
                days: 30,
                appliedRefCode: user?.referredByCode || '',
                requestedAt: Date.now()
            };
            saveUsers(users);
            await sendTelegramMessage(chatId, buildRequireNameForPaymentPrompt(false), msgId);
            return;
        }

        try {
            const chipRes = await createChipCheckout({
                userKey: tgKey,
                phone: tgKey,
                formattedName: user.realName,
                planType: 'WA',
                planTitle: 'Unlimited 30 Hari',
                amountRM: '11.99',
                days: 30,
                platform: 'telegram',
                appliedRefCode: user?.referredByCode || ''
            });
            if (!isActive) user.status = 'WAITING';
            user.awaitingCheckoutName = null;
            saveUsers(users);

            await sendTelegramMessage(
                chatId,
                buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: user.realName, isMarkdown: false }),
                msgId
            );
        } catch (err) {
            await sendTelegramMessage(chatId, `Maaf, terdapat ralat semasa menjana link CHIP In Asia: ${err.message}`, msgId);
        }
        return;
    }

    if (['/bayar', 'bayar', '/pakej', 'pakej', '/renew', 'renew', '/upgrade', 'upgrade'].includes(cmd)) {
        const inlineTgPayName = textContent.trim().replace(/^\/?(?:bayar|pakej|renew|upgrade)\b[:=\-\s]*/i, '').trim();
        const inlineTgPayCheck = inlineTgPayName ? validateCustomerFullName(inlineTgPayName) : { valid: false };
        if (inlineTgPayCheck.valid) {
            user.realName = inlineTgPayCheck.formatted;
            user.name = inlineTgPayCheck.formatted;
            user.awaitingCheckoutName = null;
            saveUsers(users);
        }

        if (!hasConfirmedCustomerName(user)) {
            user.awaitingCheckoutName = {
                planType: 'WA',
                planTitle: 'Unlimited 30 Hari',
                amountRM: '11.99',
                days: 30,
                appliedRefCode: user?.referredByCode || '',
                requestedAt: Date.now()
            };
            saveUsers(users);
            await sendTelegramMessage(chatId, buildRequireNameForPaymentPrompt(false), msgId);
            return;
        }

        if (!isActive) user.status = 'WAITING';
        user.awaitingCheckoutName = null;
        saveUsers(users);
        try {
            const chipRes = await createChipCheckout({
                userKey: tgKey,
                phone: tgKey,
                formattedName: user.realName,
                planType: 'WA',
                planTitle: 'Unlimited 30 Hari',
                amountRM: '11.99',
                days: 30,
                platform: 'telegram',
                appliedRefCode: user?.referredByCode || ''
            });
            await sendTelegramMessage(
                chatId,
                buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: user.realName, isMarkdown: false }),
                msgId
            );
        } catch (err) {
            await sendTelegramMessage(chatId, `Maaf, terdapat ralat semasa menjana link CHIP In Asia: ${err.message}`, msgId);
        }
        return;
    }

    if (['/start', 'start', '/menu', 'menu', '/help', 'help'].includes(cmd)) {
        if (isActive) {
            if (!user.refCode) user.refCode = generateReferralCode(user.name, users);
            user.refSentToExisting = true;
            saveUsers(users);

            const waStr = isSuperAdmin
                ? 'Tanpa Had (Super Admin)'
                : new Date(user.waExpiredAt).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const currentMode = isSuperAdmin ? (user.preferredMode || 'WA') : (user.preferredMode === 'WASPLIT' ? 'WASPLIT' : 'WA');
            const currentModeLabel = currentMode === 'TTHDR'
                ? 'TikTok 10-bit HDR10+ Glow (Superadmin)'
                : (currentMode === 'TT'
                    ? 'TikTok Crystal 1080p SDR (Superadmin)'
                    : (currentMode === 'WASPLIT' ? 'WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)' : 'WhatsApp Status HD (Video Penuh)'));

            await sendTelegramMessage(chatId,
                `Akaun Wasap Clear anda aktif sehingga ${waStr} dengan akses unlimited usage.\n` +
                `• Mod Semasa: ${currentModeLabel}\n\n` +
                `Sila hantar fail anda sebagai File tanpa compression, tunggu proses selesai, dan terus Forward ke Status.\n` +
                `• Taip /mode untuk tukar antara /wa (Video Penuh) atau /wasplit (Auto-Potong 60s HD).`,
                msgId
            );
        } else {
            const tgWelcomeCaption = WELCOME_FREE_MESSAGE.replace(/\*/g, '');

            if (fs.existsSync(START_BANNER_PATH)) {
                try {
                    await sendTelegramMedia(chatId, 'photo', START_BANNER_PATH, null, msgId);
                } catch {}
                await sendTelegramMessage(chatId, tgWelcomeCaption);
            } else {
                await sendTelegramMessage(chatId, tgWelcomeCaption, msgId);
            }
        }
        return;
    }

    if (['/status', 'status', 'baki'].includes(cmd)) {
        if (isActive) {
            const waDays = isSuperAdmin ? 9999 : (waActive ? Math.ceil((user.waExpiredAt - Date.now()) / (1000 * 60 * 60 * 24)) : 0);
            const waLine = isSuperAdmin ? 'Active (Super Admin Unlimited)' : (waActive ? `Active (${waDays} hari lagi, luput ${new Date(user.waExpiredAt).toLocaleDateString('ms-MY')})` : 'Tiada');
            const curMode = isSuperAdmin ? (user.preferredMode || 'WA') : (user.preferredMode === 'WASPLIT' ? 'WASPLIT' : 'WA');
            const curModeLabel = curMode === 'TTHDR'
                ? 'TikTok 10-bit HDR10+ Glow (Superadmin)'
                : (curMode === 'TT'
                    ? 'TikTok Crystal 1080p SDR (Superadmin)'
                    : (curMode === 'WASPLIT' ? 'WhatsApp Status Auto-Potong 60s HD (Part 1, 2, 3...)' : 'WhatsApp Status HD (Video Penuh)'));
            await sendTelegramMessage(chatId,
                `✓ STATUS KEAHLIAN ANDA\n\n` +
                `• Nama: ${user.name}\n` +
                `• Mod Pilihan: ${curModeLabel}\n` +
                `• WhatsApp Status HD: ${waLine}\n` +
                (isSuperAdmin ? `• TikTok HD (TT + TTHDR): Active (Super Admin Unlimited)\n` : '') +
                `• Kod Referral: ${user.refCode || '-'}\n` +
                `• Kemajuan Ganjaran: ${user.paidReferrals || 0}/3 rakan melanggan\n\n` +
                (isSuperAdmin ? `Hantar /mode, /wa, /wasplit, /tt, atau /tthdr untuk tukar mod pemprosesan.` : `Hantar /mode, /wa, atau /wasplit untuk tukar mod video, atau /bayar untuk perbaharui langganan.`),
                msgId
            );
        } else {
            await sendTelegramMessage(chatId,
                `STATUS: TIADA LANGGANAN ACTIVE\n\nSila hantar /start untuk melihat pakej langganan atau /link <KOD> jika sudah melanggan di WhatsApp.`,
                msgId
            );
        }
        return;
    }

    if (textContent && !tgMsg.photo && !tgMsg.video && !tgMsg.document) {
        const matchedReferrer = findReferrerByMessage(users, textContent);
        if (matchedReferrer && matchedReferrer !== user) {
            if (isActive) {
                await sendTelegramMessage(chatId, `Akaun anda sudah berstatus active. Kod referral hanya sah untuk pendaftaran baharu atau pembaharuan langganan yang tamat.`, msgId);
                return;
            }
            user.referredBy = matchedReferrer.phone;
            user.referredByCode = matchedReferrer.refCode;
            user.status = 'WAITING';
            saveUsers(users);
            let tgRefCheckout = buildRequireNameForPaymentPrompt(false);
            if (hasConfirmedCustomerName(user)) {
                try {
                    const chipRes = await createChipCheckout({
                        userKey: user.phone,
                        phone: user.phone,
                        formattedName: user.realName,
                        planType: 'WA',
                        planTitle: 'Unlimited 30 Hari',
                        amountRM: '11.99',
                        days: 30,
                        platform: 'telegram',
                        appliedRefCode: matchedReferrer.refCode || ''
                    });
                    tgRefCheckout = buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: user.realName, isMarkdown: false });
                } catch {}
            } else {
                user.awaitingCheckoutName = {
                    planType: 'WA',
                    planTitle: 'Unlimited 30 Hari',
                    amountRM: '11.99',
                    days: 30,
                    appliedRefCode: matchedReferrer.refCode || '',
                    requestedAt: Date.now()
                };
                saveUsers(users);
            }
            await sendTelegramMessage(chatId, `✓ KOD REFERRAL DISAHKAN\n\nAnda dijemput oleh ${matchedReferrer.name} (${matchedReferrer.refCode}).\n\n${tgRefCheckout}`, msgId);
            return;
        }

        if (user.awaitingCheckoutName) {
            if (['batal', '/batal', 'cancel', '/cancel', 'exit'].includes(cmd)) {
                user.awaitingCheckoutName = null;
                saveUsers(users);
                await sendTelegramMessage(chatId, 'Permintaan langganan dibatalkan. Hantar /subs bila-bila masa untuk melanggan semula.', msgId);
                return;
            }
            const reqAgeMs = Date.now() - Number(user.awaitingCheckoutName.requestedAt || 0);
            if (reqAgeMs < 30 * 60 * 1000) {
                const nameCheck = validateCustomerFullName(textContent);
                if (!nameCheck.valid) {
                    await sendTelegramMessage(chatId, `${nameCheck.reason}\n\nSila balas dengan Nama Penuh anda (contoh: Ahmad Bin Ali), atau taip batal.`, msgId);
                    return;
                }
                const pendingCheckout = user.awaitingCheckoutName;
                user.realName = nameCheck.formatted;
                user.name = nameCheck.formatted;
                user.awaitingCheckoutName = null;
                if (!isActive) user.status = 'WAITING';
                saveUsers(users);
                try {
                    const chipRes = await createChipCheckout({
                        userKey: user.phone,
                        phone: user.phone,
                        formattedName: nameCheck.formatted,
                        planType: pendingCheckout.planType || 'WA',
                        planTitle: pendingCheckout.planTitle || 'Unlimited 30 Hari',
                        amountRM: pendingCheckout.amountRM || '11.99',
                        days: pendingCheckout.days || 30,
                        platform: 'telegram',
                        appliedRefCode: pendingCheckout.appliedRefCode || user?.referredByCode || ''
                    });
                    await sendTelegramMessage(
                        chatId,
                        buildChipCheckoutMessage({ checkoutUrl: chipRes.checkout_url, customerName: nameCheck.formatted, isMarkdown: false }),
                        msgId
                    );
                } catch (err) {
                    await sendTelegramMessage(chatId, `Maaf, ralat menjana pautan CHIP In Asia: ${err.message}`, msgId);
                }
                return;
            } else {
                user.awaitingCheckoutName = null;
                saveUsers(users);
            }
        }
    }

    const doc = tgMsg.document;
    const vid = tgMsg.video;
    const photos = Array.isArray(tgMsg.photo) ? tgMsg.photo : [];
    const docName = (doc?.file_name || '').trim();
    const docExt = path.extname(docName).toLowerCase();
    const docMime = (doc?.mime_type || '').toLowerCase();

    const VIDEO_EXTS = new Set(['.mp4', '.mov', '.m4v', '.mkv', '.avi', '.webm', '.3gp']);
    const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);

    const isTgVideo = !!vid || (!!doc && (docMime.startsWith('video/') || VIDEO_EXTS.has(docExt)));
    const isTgHeic = !!doc && !isTgVideo && (docExt === '.heic' || docExt === '.heif' || docMime.includes('heic') || docMime.includes('heif'));
    const isTgImage = photos.length > 0 || (!!doc && !isTgVideo && (docMime.startsWith('image/') || IMAGE_EXTS.has(docExt)));

    if (!isTgVideo && !isTgImage) return;

    const captionUpper = (tgMsg.caption || '').trim().toUpperCase();
    let effectiveMode = user.preferredMode || 'WA';
    if (/\b(WASPLIT|SPLIT)\b/.test(captionUpper)) effectiveMode = 'WASPLIT';
    else if (/\b(TTHDR|HDR10|HDR)\b/.test(captionUpper)) effectiveMode = 'TTHDR';
    else if (/\b(TT|TIKTOK)\b/.test(captionUpper)) effectiveMode = 'TT';
    else if (/\b(WA|WHATSAPP)\b/.test(captionUpper)) effectiveMode = 'WA';

    if (effectiveMode === 'TT' || effectiveMode === 'TTHDR') {
        if (!isSuperAdmin) {
            if (user.preferredMode === 'TT' || user.preferredMode === 'TTHDR') {
                user.preferredMode = 'WA';
                saveUsers(users);
            }
            await sendTelegramMessage(chatId, `🔒 Mod TT dan TTHDR dikhaskan untuk akses Superadmin sahaja buat masa ini.`, msgId);
            return;
        }
    }

    const isTgPaidOrAdmin = isActive || isSuperAdmin;
    if (!isTgPaidOrAdmin) {
        const tgDailyUsage = ensureDailyFreeUsage(user);
        if (isTgImage && tgDailyUsage.photos >= 1) {
            await sendTelegramMessage(chatId, QUOTA_LIMIT_MESSAGE.replace(/\*/g, ''), msgId);
            return;
        }
        if (isTgVideo && tgDailyUsage.videos >= 1) {
            await sendTelegramMessage(chatId, QUOTA_LIMIT_MESSAGE.replace(/\*/g, ''), msgId);
            return;
        }
    }

    const MAX_TG_BYTES = 20 * 1024 * 1024;
    if (isTgImage) {
        const fileObj = photos.length > 0 ? photos[photos.length - 1] : doc;
        if (fileObj.file_size && fileObj.file_size > MAX_TG_BYTES) {
            await sendTelegramMessage(chatId, `Maaf, saiz foto (${(fileObj.file_size / (1024 * 1024)).toFixed(1)} MB) melebihi had muat turun 20 MB Telegram Bot API.`, msgId);
            return;
        }
        const heicExt = docExt === '.heif' ? '.heif' : '.heic';
        const enqueueResult = videoQueue.enqueue({
            userId: tgKey,
            priority: isSuperAdmin,
            run: async () => {
                const fileId = `tg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
                const rawHeicPath = isTgHeic ? path.join(TEMP_DIR, `raw_${fileId}${heicExt}`) : null;
                const inputPath = path.join(TEMP_DIR, `input_${fileId}.jpg`);
                const outputPath = path.join(TEMP_DIR, `status_clear_photo_${fileId}.jpg`);
                try {
                    await downloadTelegramFile(fileObj.file_id, MAX_TG_BYTES, isTgHeic ? rawHeicPath : inputPath);
                    if (isTgHeic) {
                        let heicBuf = await fs.promises.readFile(rawHeicPath);
                        let jpgBuf = await heicConvert({ buffer: heicBuf, format: 'JPEG', quality: 0.98 });
                        await fs.promises.writeFile(inputPath, jpgBuf);
                        heicBuf = null;
                        jpgBuf = null;
                    }
                    const photoRes = await enhanceQhdPhoto(inputPath, outputPath, ffmpegPath);
                    const finalPhotoPath = photoRes.outPath || outputPath;
                    const sizeKB = (photoRes.sizeBytes / 1024).toFixed(1);
                    await sendTelegramMedia(chatId, 'photo', finalPhotoPath, null, msgId);
                    await sendTelegramMessage(chatId,
                        `✓ PENGOPTIMUMAN FOTO HD 1:1 SELESAI\nDimensi & Warna Asal | ${sizeKB} KB (${photoRes.usedQ === 'copy' ? 'Lossless Copy' : `Q=${photoRes.usedQ}`})\n\nSimpan gambar di atas ke Galeri dan muat naik terus ke WhatsApp Status tanpa menambah teks/sticker.`,
                        msgId
                    );
                    if (finalPhotoPath !== outputPath && fs.existsSync(finalPhotoPath)) {
                        try { fs.unlinkSync(finalPhotoPath); } catch {}
                    }
                    if (!isTgPaidOrAdmin && tgKey) {
                        incrementDailyFreeUsage(tgKey, 'photo');
                    }
                } catch (err) {
                    await sendTelegramMessage(chatId, `Ralat pemprosesan foto: ${err.message}`, msgId);
                } finally {
                    if (rawHeicPath && fs.existsSync(rawHeicPath)) { try { fs.unlinkSync(rawHeicPath); } catch {} }
                    if (fs.existsSync(inputPath)) { try { fs.unlinkSync(inputPath); } catch {} }
                    if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
                    if (global.gc) { try { global.gc(); } catch {} }
                }
            }
        });
        if (!enqueueResult.success) {
            await sendTelegramMessage(chatId, enqueueResult.reason === 'full' ? `Giliran penuh (${MAX_QUEUE_SIZE}/${MAX_QUEUE_SIZE}). Cuba lagi sebentar.` : `Media anda masih diproses dalam giliran.`, msgId);
        }
        return;
    }

    if (isTgVideo) {
        const fileObj = vid || doc;
        if (fileObj.file_size && fileObj.file_size > MAX_TG_BYTES) {
            await sendTelegramMessage(chatId,
                `Maaf, saiz video (${(fileObj.file_size / (1024 * 1024)).toFixed(1)} MB) melebihi had 20 MB Telegram Bot API.\n\nUntuk video bersaiz besar sehingga 100MB, anda boleh hantar melalui WhatsApp bot menggunakan akaun yang dipautkan (/link).`,
                msgId
            );
            return;
        }
        const videoInputExt = VIDEO_EXTS.has(docExt) ? docExt : '.mp4';
        const targetMode = (effectiveMode === 'TTHDR' || effectiveMode === 'TT' || effectiveMode === 'WASPLIT') ? effectiveMode : 'WA';
        const enqueueResult = videoQueue.enqueue({
            userId: tgKey,
            priority: isSuperAdmin,
            run: async () => {
                const fileId = `tg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
                const inputPath = path.join(TEMP_DIR, `input_${fileId}${videoInputExt}`);
                let outputPath = path.join(TEMP_DIR, `status_clear_60fps_${fileId}.mp4`);
                const generatedParts = [];
                try {
                    await downloadTelegramFile(fileObj.file_id, MAX_TG_BYTES, inputPath);
                    const probeInfo = await probeVideo(inputPath, ffprobePath);
                    const { duration: durationSec, fps: sourceFps, isHDR, colorTransfer, isPreCompressed, isWaPreCompressed } = probeInfo;
                    const { targetFps, targetBitrate } = getTikTokEncodeSpec(probeInfo);
                    if (targetMode === 'TTHDR') {
                        outputPath = path.join(TEMP_DIR, `TikTok_HDR10_${targetFps}fps_${Date.now()}.mp4`);
                        await transcodeTikTokHdrVideo(inputPath, outputPath, ffmpegPath, sourceFps, colorTransfer, 0, probeInfo.audioStreamIndex, probeInfo);
                        await sendTelegramMedia(chatId, 'document', outputPath, null, msgId);
                        const preCompNotice = isPreCompressed
                            ? `⚠️ Nota Penting: Video asal dikesan telah dimampatkan sebelum sampai ke bot. Hantar sebagai File tanpa compression.\n\n`
                            : '';
                        await sendTelegramMessage(chatId,
                            `${preCompNotice}` +
                            `✅ Video TikTok 1080p ${targetFps}fps 10-bit HDR10+ Glow (${targetBitrate.replace('000k', ' Mbps')}) Siap!\n\n` +
                            `Panduan muat naik supaya semua penonton menerima stream 1080p${targetFps} + HDR10+ Glow penuh:\n` +
                            `1. Simpan dokumen di atas ke Files / Galeri (siap +faststart lancar tanpa sangkut & audio selari 100%).\n` +
                            `2. Muat naik melalui https://www.tiktok.com/upload (Desktop Site) atau hidupkan Upload HD pada aplikasi TikTok tanpa sebarang filter/sticker.\n` +
                            `3. Pastikan Data Saver OFF dan tunggu 2–3 minit selepas post supaya stream 1080p${targetFps} / HDR10+ selesai disebarkan ke semua akaun penonton.`,
                            msgId
                        );
                    } else if (targetMode === 'TT') {
                        outputPath = path.join(TEMP_DIR, `TikTok_1080p_${targetFps}fps_${Date.now()}.mp4`);
                        await transcodeTikTokVideo(inputPath, outputPath, ffmpegPath, sourceFps, isHDR, 0, isPreCompressed, probeInfo.audioStreamIndex, probeInfo);
                        await sendTelegramMedia(chatId, 'document', outputPath, null, msgId);
                        const preCompNotice = isPreCompressed
                            ? `⚠️ Nota Penting: Video asal dikesan telah dimampatkan sebelum sampai ke bot. Hantar sebagai File tanpa compression.\n\n`
                            : '';
                        await sendTelegramMessage(chatId,
                            `${preCompNotice}` +
                            `✅ Video TikTok Crystal 1080p ${targetFps}fps (${targetBitrate.replace('000k', ' Mbps')}) Siap!\n\n` +
                            `Panduan muat naik supaya semua penonton menerima stream 1080p${targetFps} tajam tanpa pecah:\n` +
                            `1. Simpan dokumen di atas ke Files / Galeri (siap +faststart lancar tanpa sangkut & audio selari 100%).\n` +
                            `2. Muat naik melalui https://www.tiktok.com/upload (Desktop Site) atau hidupkan Upload HD pada aplikasi TikTok tanpa sebarang filter/sticker.\n` +
                            `3. Pastikan Data Saver OFF dan tunggu 2–3 minit selepas post supaya stream 1080p${targetFps} selesai disebarkan ke semua akaun penonton.`,
                            msgId
                        );
                    } else {
                        if (targetMode === 'WASPLIT' && durationSec > 360) {
                            await sendTelegramMessage(chatId,
                                `⚠️ Video melebihi 6 minit. Sila hantar video bawah 6 minit untuk mod WASPLIT.`,
                                msgId
                            );
                            return;
                        }

                        const waPreCompNotice = isWaPreCompressed
                            ? `⚠️ Nota Penting: Video asal dikesan telah dimampatkan sebelum sampai ke bot. Hantar sebagai File tanpa compression untuk ketajaman maksimum.\n\n`
                            : '';

                        const waSpec = getWaBaseSpec(probeInfo);
                        const { is4K, resLabel, targetFps: waFps, splitSegmentSec } = waSpec;

                        if (targetMode === 'WASPLIT' && durationSec > splitSegmentSec + 1) {
                            cleanupStaleTempMedia(15 * 60 * 1000);
                            const totalParts = Math.ceil(durationSec / splitSegmentSec);
                            for (let partIndex = 0; partIndex < totalParts; partIndex++) {
                                const startSec = (partIndex * splitSegmentSec).toFixed(3);
                                const clipDur = Math.min(splitSegmentSec, Math.max(0.5, durationSec - partIndex * splitSegmentSec)).toFixed(3);
                                const partFileName = `WA_Status_Part${partIndex + 1}of${totalParts}_${resLabel}_${waFps}fps_${Date.now()}.mp4`;
                                const partPath = path.join(TEMP_DIR, partFileName);
                                generatedParts.push(partPath);
                                try {
                                    await transcodeWaSplitPart(inputPath, partPath, ffmpegPath, probeInfo, startSec, clipDur);
                                    await sendTelegramMedia(chatId, 'video', partPath, null, msgId);
                                } finally {
                                    if (fs.existsSync(partPath)) { try { fs.unlinkSync(partPath); } catch {} }
                                }
                            }
                            incrementStat('videosProcessed');
                            await sendTelegramMessage(chatId,
                                `${waPreCompNotice}✅ Siap! Video dipotong kepada ${totalParts} bahagian ${resLabel} ${waFps}fps HD (${splitSegmentSec}s setiap satu). Simpan video di atas ke Galeri dan muat naik ke WhatsApp Status mengikut turutan Part 1 ➔ Part ${totalParts} tanpa menambah teks/sticker dalam editor WhatsApp.`,
                                msgId
                            );
                        } else {
                            const isShortSplitFallback = (targetMode === 'WASPLIT');
                            const waFileName = `WA_Status_${resLabel}_${waFps}fps_${Date.now()}.mp4`;
                            outputPath = path.join(TEMP_DIR, waFileName);
                            await transcodeWaStatusVideo(inputPath, outputPath, ffmpegPath, probeInfo);
                            await sendTelegramMedia(chatId, 'video', outputPath, null, msgId);
                            const shortFallbackNote = isShortSplitFallback
                                ? `ℹ️ Video anda sudah muat dalam 1 klip penuh (${durationSec.toFixed(1)}s), jadi ia diproses terus sebagai 1 video ${resLabel} HD tanpa perlu dipotong.\n\n`
                                : '';
                            const longVideoSplitTip = (is4K && durationSec > 32) || durationSec > 65
                                ? `\n• Tip: Untuk kualiti maksimum pada video panjang (${Math.round(durationSec)}s), hantar /wasplit supaya dipotong automatik (${splitSegmentSec}s setiap bahagian).`
                                : `\n• Video panjang? Hantar /wasplit untuk potong automatik ${resLabel} HD.`;
                            await sendTelegramMessage(chatId,
                                `${waPreCompNotice}${shortFallbackNote}✅ Video WhatsApp Status HD (${resLabel} ${waFps}fps) Siap!\n\n1. Simpan video di atas ke Galeri.\n2. Muat naik terus ke WhatsApp Status tanpa menambah teks, sticker, atau lagu dalam editor WhatsApp (atau hidupkan butang HD jika hantar ke chat).${longVideoSplitTip}`,
                                msgId
                            );
                        }
                        if (!isTgPaidOrAdmin && tgKey) {
                            incrementDailyFreeUsage(tgKey, 'video');
                        }
                    }
                } catch (err) {
                    await sendTelegramMessage(chatId, `Ralat pemprosesan video: ${err.message}`, msgId);
                } finally {
                    for (const p of generatedParts) {
                        if (p && fs.existsSync(p)) { try { fs.unlinkSync(p); } catch {} }
                    }
                    if (fs.existsSync(inputPath)) { try { fs.unlinkSync(inputPath); } catch {} }
                    if (fs.existsSync(outputPath)) { try { fs.unlinkSync(outputPath); } catch {} }
                    if (global.gc) { try { global.gc(); } catch {} }
                }
            }
        });
        if (!enqueueResult.success) {
            await sendTelegramMessage(chatId, enqueueResult.reason === 'full' ? `Giliran penuh (${MAX_QUEUE_SIZE}/${MAX_QUEUE_SIZE}). Cuba lagi sebentar.` : `Media anda masih diproses dalam giliran.`, msgId);
        }
    }
}

async function startTelegramBot() {
    if (!TELEGRAM_BOT_TOKEN) return;
    console.log('[TELEGRAM BOT] Memulakan long-polling Telegram Bot API...');
    let offset = 0;
    while (true) {
        try {
            const updates = await tgApi('getUpdates', {
                offset,
                timeout: 25,
                allowed_updates: ['message']
            });
            if (Array.isArray(updates)) {
                for (const upd of updates) {
                    offset = upd.update_id + 1;
                    if (upd.message) {
                        handleTelegramMessage(upd.message).catch(err => {
                            console.error('[TELEGRAM] Ralat pengendalian mesej:', err.message);
                        });
                    }
                }
            }
        } catch (err) {
            console.error('[TELEGRAM] Ralat getUpdates:', err.message);
            await new Promise(r => setTimeout(r, 5000));
        }
    }
}

acquireSingleInstanceLock();
backupAndMigrateLegacyDataOnStartup();
migrateNamesAndFinancialsOnStartup();
ensureHttpServer();
startBot();
setTimeout(() => {
    recoverSubscribersFromHitPay(true).catch(() => {});
    syncChipInAsiaPurchases().catch(() => {});
}, 6000);
if (TELEGRAM_BOT_TOKEN) {
    startTelegramBot();
}