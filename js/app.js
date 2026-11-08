/**
 * KasbonTracker - Application Entry Point (app.js)
 * Initializes DB, Parser, UI, and registers PWA Service Worker.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize core modules
  const db = new window.KasbonDB();
  const parser = window.KasbonParser;
  const ui = new window.KasbonUI(db, parser);

  // Store in global window for debugging & inline onclick handlers
  window.kasbonApp = {
    db,
    parser,
    ui
  };

  // 2. Register Service Worker for Offline PWA
  if ('serviceWorker' in navigator) {
    // Kalau SW baru mengambil alih, muat ulang sekali agar langsung pakai file terbaru
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then((reg) => {
          console.log('[KasbonTracker] Service Worker registered with scope:', reg.scope);
          reg.update(); // cek versi SW terbaru setiap app dibuka
        })
        .catch((err) => {
          console.warn('[KasbonTracker] Service Worker registration failed:', err);
        });
    });
  }

  // 3. PWA Installation Handler (beforeinstallprompt)
  let deferredPrompt = null;
  const btnInstall = document.getElementById('btn-install-pwa');

  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent default mini-infobar
    e.preventDefault();
    deferredPrompt = e;

    // Show custom install button in header
    if (btnInstall) {
      btnInstall.classList.remove('hidden');
      btnInstall.classList.add('inline-flex');
    }
  });

  if (btnInstall) {
    btnInstall.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        ui.showToast('KasbonTracker berhasil diinstal!', 'success');
      }
      deferredPrompt = null;
      btnInstall.classList.add('hidden');
    });
  }

  window.addEventListener('appinstalled', () => {
    console.log('[KasbonTracker] App was successfully installed.');
    if (btnInstall) btnInstall.classList.add('hidden');
  });

  // 4. Online / Offline Status Detection
  const badgeOffline = document.getElementById('badge-offline-status');
  const updateOnlineStatus = () => {
    if (!navigator.onLine) {
      if (badgeOffline) {
        badgeOffline.classList.remove('hidden');
        badgeOffline.classList.add('inline-flex');
      }
      ui.showToast('Mode Offline aktif: Data kasbon tetap tersimpan aman di perangkat', 'info');
    } else {
      if (badgeOffline) {
        badgeOffline.classList.add('hidden');
        badgeOffline.classList.remove('inline-flex');
      }
    }
  };

  window.addEventListener('online', () => {
    updateOnlineStatus();
    ui.showToast('Koneksi internet kembali terhubung', 'success');
  });

  window.addEventListener('offline', () => {
    updateOnlineStatus();
  });

  // Check initial offline status
  if (!navigator.onLine) {
    updateOnlineStatus();
  }

  // 5. Global Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    // Esc closes open modals
    if (e.key === 'Escape') {
      ui.closeAllModals();
    }

    // Ctrl+N or Cmd+N: Catat Kasbon Baru
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      ui.openTransactionModal();
    }

    // Ctrl+K or Cmd+K or '/': Fokus ke pencarian kontak
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA')) {
      e.preventDefault();
      const search = document.getElementById('search-person-input');
      if (search) {
        ui.switchTab('tab-kasbon');
        search.focus();
        search.select();
      }
    }
  });

  console.log('[KasbonTracker] Application successfully started.');
});

