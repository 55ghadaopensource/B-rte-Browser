const { app, BrowserWindow, Menu, MenuItem, ipcMain, session } = require('electron');
const path = require('path');

let mainWindow;
let adblockEnabled = true;

// Gönderdiğin devasa ve eksiksiz manuel reklam/izleyici domain listesi
const manualBlockedDomains = [
  'adtago.s3.amazonaws.com', 'adc3-launch.adcolony.com', 'events3alt.adcolony.com', 'wd.adcolony.com', 
  'media.net', 'adm.hotjar.com', 'identify.hotjar.com', 'insights.hotjar.com', 'script.hotjar.com', 
  'surveys.hotjar.com', 'careers.hotjar.com', 'mouseflow.com', 'cdn.mouseflow.com', 'api.mouseflow.com', 
  'tools.mouseflow.com', 'freshmarketer.com', 'claritybt.freshmarketer.com', 'fwtracks.freshmarketer.com', 
  'luckyorange.com', 'api.luckyorange.com', 'realtime.luckyorange.com', 'cdn.luckyorange.com', 
  'w1.luckyorange.com', 'cs.luckyorange.net', 'settings.luckyorange.net', 'notify.bugsnag.com', 
  'sessions.bugsnag.com', 'api.bugsnag.com', 'app.bugsnag.com', 'browser.sentry-cdn.com', 
  'app.getsentry.com', 'an.facebook.com', 'log.pinterest.com', 'trk.pinterest.com', 'events.reddit.com', 
  'events.redditmedia.com', 'business-api.tiktok.com', 'log.byteoversea.com', 'appmetrica.yandex.ru', 
  'metrika.yandex.ru', 'adfox.yandex.ru', 'geo.yahoo.com', 'udcm.yahoo.com', 'log.fc.yahoo.com', 
  'iot-eu-logser.realme.com', 'iot-logser.realme.com', 'tracking.rus.miui.com', 'metrics.data.hicloud.com', 
  'metrics2.data.hicloud.com', 'grs.hicloud.com', 'logservice.hicloud.com', 'logservice1.hicloud.com', 
  'logbak.hicloud.com', 'metrics.icloud.com', 'smetrics.samsung.com', 'samsung-com.112.2o7.net'
];

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    frame: true,
    autoHideMenuBar: true,
    backgroundColor: '#050505',
    icon: path.join(__dirname, 'logo.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webviewTag: true
    }
  });

  // Tarayıcı dışarıya standart Linux Chrome kimliğiyle görünsün (Siteler tam sürüm açılsın)
  const chromeUserAgent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';
  session.defaultSession.setUserAgent(chromeUserAgent);

  // Tam Kapsamlı Ağ Düzeyinde Reklam Engelleyici Motoru (98 Puan + Tam Site Uyumluluğu)
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    // Sayfa tasarımlarını (CSS), fontları ve ana çerçeveyi asla engelleme (Siteler bozulmaz)
    if (!adblockEnabled || details.resourceType === 'mainFrame' || details.resourceType === 'stylesheet' || details.resourceType === 'font') {
      return callback({ cancel: false });
    }

    try {
      const urlObj = new URL(details.url);
      const hostname = urlObj.hostname.toLowerCase();
      const pathname = urlObj.pathname.toLowerCase();
      const fullUrl = details.url.toLowerCase();

      // Arama motoru ve temel servisleri koru
      if (hostname.includes('google.com') && pathname.startsWith('/search')) {
        return callback({ cancel: false });
      }

      // 1. Manuel Domain Listesi Kontrolü (Tam Liste)
      const isManuallyBlocked = manualBlockedDomains.some(domain => {
        return hostname === domain || hostname.endsWith('.' + domain);
      });

      if (isManuallyBlocked) {
        return callback({ cancel: true });
      }

      // 2. Genişletilmiş Hostname (Domain) Reklam/İzleyici Kalıpları
      const hostAdKeywords = [
        'ads', 'adserver', 'adservice', 'advert', 'tracker', 'tracking',
        'analytics', 'telemetry', 'syndication', 'doubleclick', 'adnxs',
        'taboola', 'outbrain', 'criteo', 'pubmatic', 'rubiconproject',
        'pagead', 'googlesyndication', 'adsystem', 'amazon-adsystem',
        'scorecardresearch', 'quantserve', 'zedo', 'openx', 'bidswitch'
      ];

      if (hostAdKeywords.some(keyword => hostname.includes(keyword))) {
        return callback({ cancel: true });
      }

      // 3. Reklam Script ve Görsel Yolları (CSS hariç olduğu için site tasarımını bozmaz)
      const pathAdKeywords = [
        '/ads/', '/ads-', '/adserver/', '/banner', '/popunder', '/popup',
        'adsbygoogle', 'ad-slot', 'ad-container', 'static-ad', 'dynamic-ad',
        '/pixel', '/stats', '/counter', '/sponsor', 'pagead', 'analytics.js', 'gtm.js'
      ];

      const isPathAd = pathAdKeywords.some(keyword => pathname.includes(keyword)) ||
                       fullUrl.includes('?ad=') ||
                       fullUrl.includes('&ad=');

      if (isPathAd) {
        return callback({ cancel: true });
      }
    } catch (e) {
      // Hatalı URL'leri yoksay
    }

    callback({ cancel: false });
  });

  mainWindow.loadFile('index.html');

  app.on('web-contents-created', (event, contents) => {
    if (contents.getType() === 'webview') {
      // Sayfa (webview) içindeyken basılan klasik kısayolları ana arayüze ilet
      contents.on('before-input-event', (event, input) => {
        if (input.type !== 'keyDown') return;
        const isCtrl = input.control || input.meta;
        const key = input.key.toLowerCase();

        if (input.key === 'F5' || (isCtrl && key === 'r')) {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'reload');
        } else if (isCtrl && key === 't') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'new-tab');
        } else if (isCtrl && key === 'w') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'close-tab');
        } else if ((isCtrl && key === 'l') || (input.alt && key === 'd')) {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'focus-url');
        } else if (isCtrl && key === 'f') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'find');
        } else if (isCtrl && (input.key === '+' || input.key === '=')) {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'zoom-in');
        } else if (isCtrl && input.key === '-') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'zoom-out');
        } else if (isCtrl && input.key === '0') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'zoom-reset');
        } else if (input.alt && input.key === 'ArrowLeft') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'go-back');
        } else if (input.alt && input.key === 'ArrowRight') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'go-forward');
        } else if (input.key === 'F12') {
          event.preventDefault();
          mainWindow.webContents.send('browser-shortcut', 'devtools');
        }
      });

      contents.setWindowOpenHandler(({ url }) => {
        mainWindow.webContents.send('open-new-tab', url);
        return { action: 'deny' };
      });

      contents.on('context-menu', (e, params) => {
        const menu = new Menu();

        if (params.linkURL) {
          menu.append(new MenuItem({
            label: 'Bağlantıyı Yeni Sekmede Aç',
            click: () => mainWindow.webContents.send('open-new-tab', params.linkURL)
          }));
          menu.append(new MenuItem({
            label: 'Bağlantı Adresini Kopyala',
            click: () => require('electron').clipboard.writeText(params.linkURL)
          }));
          menu.append(new MenuItem({ type: 'separator' }));
        }

        if (params.selectionText) {
          menu.append(new MenuItem({ label: 'Kopyala', role: 'copy' }));
          menu.append(new MenuItem({
            label: `"${params.selectionText.substring(0, 20)}..." için Google'da Ara`,
            click: () => {
              mainWindow.webContents.send('open-new-tab', `https://www.google.com/search?q=${encodeURIComponent(params.selectionText)}`);
            }
          }));
          menu.append(new MenuItem({ type: 'separator' }));
        }

        if (params.isEditable) {
          menu.append(new MenuItem({ label: 'Kes', role: 'cut' }));
          menu.append(new MenuItem({ label: 'Kopyala', role: 'copy' }));
          menu.append(new MenuItem({ label: 'Yapıştır', role: 'paste' }));
          menu.append(new MenuItem({ label: 'Tümünü Seç', role: 'selectAll' }));
          menu.append(new MenuItem({ type: 'separator' }));
        }

        menu.append(new MenuItem({ label: 'Geri', enabled: contents.navigationHistory.canGoBack(), click: () => contents.navigationHistory.goBack() }));
        menu.append(new MenuItem({ label: 'İleri', enabled: contents.navigationHistory.canGoForward(), click: () => contents.navigationHistory.goForward() }));
        menu.append(new MenuItem({ label: 'Yenile', click: () => contents.reload() }));
        menu.append(new MenuItem({ type: 'separator' }));

        menu.append(new MenuItem({
          label: 'Sayfa Kaynağını Görüntüle',
          click: () => {
            const currentUrl = contents.getURL();
            if (currentUrl && !currentUrl.startsWith('view-source:')) {
              mainWindow.webContents.send('open-new-tab', 'view-source:' + currentUrl);
            }
          }
        }));
        menu.append(new MenuItem({
          label: 'Öğeyi İncele (DevTools)',
          click: () => contents.inspectElement(params.x, params.y)
        }));

        menu.popup();
      });
    }
  });
}

ipcMain.on('toggle-adblock', (event, state) => {
  adblockEnabled = state;
});

ipcMain.handle('clear-browsing-data', async () => {
  await session.defaultSession.clearCache();
  await session.defaultSession.clearStorageData();
  return true;
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});