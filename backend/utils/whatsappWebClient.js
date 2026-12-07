const fs = require('fs');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcodeTerminal = require('qrcode-terminal');
const QRCode = require('qrcode');

const AUTH_DATA_PATH = path.resolve(__dirname, '../../.wwebjs_auth');

const findBrowserExecutable = () => {
  const envPath =
    process.env.WHATSAPP_CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  const candidates = [
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
  ].filter(Boolean);

  return candidates.find((p) => fs.existsSync(p)) || undefined;
};

const state = {
  client: null,
  status: 'idle', // 'idle' | 'initializing' | 'qr' | 'authenticated' | 'ready' | 'disconnected' | 'error'
  qrString: '',
  qrDataUrl: '',
  connectedNumber: '',
  connectedName: '',
  lastError: '',
  initPromise: null,
};

const initWhatsAppWebClient = () => {
  if (state.initPromise) {
    return state.initPromise;
  }
  if (state.client && (state.status === 'ready' || state.status === 'qr' || state.status === 'authenticated')) {
    return Promise.resolve(state.client);
  }

  state.status = 'initializing';
  state.lastError = '';

  const executablePath = findBrowserExecutable();
  const puppeteerConfig = {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
    ...(executablePath ? { executablePath } : {}),
  };

  const client = new Client({
    authStrategy: new LocalAuth({
      clientId: 'trusify-2fa',
      dataPath: AUTH_DATA_PATH,
    }),
    puppeteer: puppeteerConfig,
  });

  state.client = client;

  client.on('qr', async (qr) => {
    state.status = 'qr';
    state.qrString = qr;
    state.lastError = '';

    const port = process.env.PORT || 5000;
    console.log(`\n[WhatsApp Web Bridge] Scan QR with WhatsApp -> Linked Devices, or open http://localhost:${port}/api/auth/whatsapp/qr`);
    qrcodeTerminal.generate(qr, { small: true });

    try {
      state.qrDataUrl = await QRCode.toDataURL(qr, { width: 280, margin: 2 });
    } catch (err) {
      console.warn('[WhatsApp Web Bridge] Failed to generate QR data URL:', err.message);
    }
  });

  client.on('authenticated', () => {
    state.status = 'authenticated';
    state.qrString = '';
    state.qrDataUrl = '';
    state.lastError = '';
    console.log('[WhatsApp Web Bridge] Authenticated. Finalizing session...');
  });

  client.on('ready', () => {
    state.status = 'ready';
    state.qrString = '';
    state.qrDataUrl = '';
    state.lastError = '';
    state.connectedNumber = client.info?.wid?.user ? `+${client.info.wid.user}` : '';
    state.connectedName = client.info?.pushname || 'Linked WhatsApp';
    console.log(
      `[WhatsApp Web Bridge] Ready! Connected as ${state.connectedName}${
        state.connectedNumber ? ` (${state.connectedNumber})` : ''
      }`
    );
  });

  client.on('auth_failure', (msg) => {
    state.status = 'error';
    state.lastError = msg || 'WhatsApp authentication failed.';
    state.qrString = '';
    state.qrDataUrl = '';
    console.error('[WhatsApp Web Bridge] Auth failure:', state.lastError);
  });

  client.on('disconnected', (reason) => {
    state.status = 'disconnected';
    state.connectedNumber = '';
    state.connectedName = '';
    state.qrString = '';
    state.qrDataUrl = '';
    state.lastError = reason ? `Disconnected: ${reason}` : 'Disconnected';
    console.warn('[WhatsApp Web Bridge] Disconnected:', reason);
  });

  state.initPromise = client
    .initialize()
    .then(() => client)
    .catch((err) => {
      state.status = 'error';
      state.lastError = err.message || 'Failed to launch WhatsApp Web bridge.';
      console.error('[WhatsApp Web Bridge] Initialization error:', state.lastError);
      return null;
    })
    .finally(() => {
      state.initPromise = null;
    });

  return state.initPromise;
};

const restartWhatsAppWebClient = async () => {
  try {
    if (state.client) {
      await state.client.destroy().catch(() => {});
    }
  } finally {
    state.client = null;
    state.initPromise = null;
    state.status = 'idle';
    state.qrString = '';
    state.qrDataUrl = '';
    state.connectedNumber = '';
    state.connectedName = '';
    state.lastError = '';
  }
  initWhatsAppWebClient();
  return getWhatsAppWebStatus();
};

const getWhatsAppWebStatus = () => ({
  status: state.status,
  ready: state.status === 'ready',
  connectedNumber: state.connectedNumber,
  connectedName: state.connectedName,
  hasQr: Boolean(state.qrDataUrl),
  qrDataUrl: state.qrDataUrl,
  lastError: state.lastError,
});

const sendViaWhatsAppWeb = async ({ to, body }) => {
  if (state.status !== 'ready' || !state.client) {
    return {
      sent: false,
      reason: state.status === 'qr' ? 'awaiting-qr-scan' : `bridge-${state.status}`,
    };
  }

  const digits = String(to || '').replace(/\D/g, '');
  if (!digits) {
    throw new Error('Invalid recipient WhatsApp number.');
  }

  const numberId = await state.client.getNumberId(digits);
  const chatId = numberId?._serialized || `${digits}@c.us`;

  await state.client.sendMessage(chatId, body, { sendSeen: false });
  return {
    sent: true,
    provider: 'whatsapp-web-qr',
  };
};

module.exports = {
  initWhatsAppWebClient,
  restartWhatsAppWebClient,
  getWhatsAppWebStatus,
  sendViaWhatsAppWeb,
};
