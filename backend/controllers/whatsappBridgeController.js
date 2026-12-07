const {
  initWhatsAppWebClient,
  restartWhatsAppWebClient,
  getWhatsAppWebStatus,
} = require('../utils/whatsappWebClient');

const getWhatsappBridgeStatus = (_req, res) => {
  const info = getWhatsAppWebStatus();
  if (info.status === 'idle') {
    initWhatsAppWebClient();
  }
  return res.json({
    success: true,
    ...getWhatsAppWebStatus(),
  });
};

const restartWhatsappBridge = async (_req, res) => {
  const status = await restartWhatsAppWebClient();
  return res.json({
    success: true,
    message: 'WhatsApp Web bridge restarted. Waiting for QR or session...',
    ...status,
  });
};

const renderWhatsappQrPage = (_req, res) => {
  const info = getWhatsAppWebStatus();
  if (info.status === 'idle') {
    initWhatsAppWebClient();
  }

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Trusify — WhatsApp 2FA QR Link</title>
  <style>
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #F8FAFC; color: #0F172A; margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px; }
    .card { width: 100%; max-width: 420px; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 18px; padding: 28px; box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08); text-align: center; }
    .pill { display: inline-flex; align-items: center; gap: 7px; padding: 5px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; margin-bottom: 14px; }
    .pill.ready { background: #ECFDF5; color: #059669; border: 1px solid #A7F3D0; }
    .pill.wait { background: #FFF7ED; color: #EA580C; border: 1px solid #FED7AA; }
    .pill.err { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 13.5px; color: #64748B; margin: 0 0 18px; line-height: 1.5; }
    .qr-box { display: grid; place-items: center; min-height: 280px; background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 14px; padding: 16px; margin-bottom: 16px; }
    .qr-box img { width: 256px; height: 256px; border-radius: 8px; }
    button { height: 40px; padding: 0 18px; border-radius: 10px; border: none; background: #0F172A; color: #FFFFFF; font-size: 13.5px; font-weight: 700; cursor: pointer; }
    button:hover { background: #1E293B; }
  </style>
</head>
<body>
  <div class="card">
    <div id="badge" class="pill wait">Initializing WhatsApp Bridge...</div>
    <h1>Trusify WhatsApp 2FA</h1>
    <p id="desc">Scan the QR code with WhatsApp → Linked Devices → Link a Device to send live 2FA OTPs.</p>
    <div class="qr-box" id="qrBox">Loading...</div>
    <button type="button" onclick="restartBridge()">Reconnect / New QR</button>
  </div>
  <script>
    async function pollStatus() {
      try {
        const res = await fetch('/api/auth/whatsapp/status', { cache: 'no-store' });
        const data = await res.json();
        const badge = document.getElementById('badge');
        const desc = document.getElementById('desc');
        const qrBox = document.getElementById('qrBox');

        if (data.ready) {
          badge.className = 'pill ready';
          badge.textContent = 'Connected: ' + (data.connectedName || 'WhatsApp') + (data.connectedNumber ? ' (' + data.connectedNumber + ')' : '');
          desc.textContent = 'Your WhatsApp Web bridge is active and delivering real 2FA OTP messages.';
          qrBox.innerHTML = '<div style="color:#059669;font-weight:700;font-size:15px;">✓ WhatsApp Linked & Ready</div>';
        } else if (data.qrDataUrl) {
          badge.className = 'pill wait';
          badge.textContent = 'Scan QR Code';
          desc.textContent = 'Open WhatsApp on your phone → Settings / Menu → Linked Devices → Link a Device.';
          qrBox.innerHTML = '<img src="' + data.qrDataUrl + '" alt="WhatsApp Link QR Code" />';
        } else if (data.status === 'error') {
          badge.className = 'pill err';
          badge.textContent = 'Error';
          desc.textContent = data.lastError || 'Bridge encountered an error.';
          qrBox.textContent = 'Click Reconnect / New QR below.';
        } else {
          badge.className = 'pill wait';
          badge.textContent = 'Status: ' + (data.status || 'initializing');
          qrBox.textContent = 'Starting headless WhatsApp Web session...';
        }
      } catch (e) {
        console.error(e);
      }
    }
    async function restartBridge() {
      await fetch('/api/auth/whatsapp/restart', { method: 'POST' });
      setTimeout(pollStatus, 800);
    }
    pollStatus();
    setInterval(pollStatus, 3000);
  </script>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
};

module.exports = {
  getWhatsappBridgeStatus,
  restartWhatsappBridge,
  renderWhatsappQrPage,
};
