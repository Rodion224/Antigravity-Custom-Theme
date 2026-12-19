(function () {
  'use strict';
  if (window !== window.top) return;
  if (typeof location === 'object' && location.protocol !== 'https:' && location.protocol !== 'http:') return;

  const bridge = window.__agyRustBridge;
  if (!bridge || typeof bridge.invoke !== 'function') return;

  window.__AG_RUST_HOST__ = true;

  try {
    const rawStore = localStorage.getItem('ag_custom_model_names_v1');
    if (rawStore && rawStore.includes('"__language__":"') && !rawStore.includes('"__language__":"en"')) {
      const attachCloak = () => {
        const rootEl = document.documentElement;
        if (!rootEl || document.getElementById('ag-pre-cloak')) return Boolean(rootEl);
        const cloak = document.createElement('style');
        cloak.id = 'ag-pre-cloak';
        cloak.textContent = 'body{opacity:0!important}';
        rootEl.appendChild(cloak);
        setTimeout(() => {
          try {
            const el = document.getElementById('ag-pre-cloak');
            if (el) el.remove();
          } catch {}
        }, 180);
        return true;
      };
      if (!attachCloak()) {
        const cloakObs = new MutationObserver(() => {
          if (attachCloak()) cloakObs.disconnect();
        });
        cloakObs.observe(document, { childList: true });
      }
    }
  } catch {}

  function makeCoalescedSaver(channel) {
    let inFlight = false;
    let queued = null;
    let hasQueued = false;

    async function flush() {
      if (inFlight) return;
      inFlight = true;
      try {
        while (hasQueued) {
          const nextPayload = queued;
          queued = null;
          hasQueued = false;
          try {
            await bridge.invoke(channel, nextPayload);
          } catch (err) {
            console.warn('[AG Theme] save failed on ' + channel + ':', err);
          }
        }
      } finally {
        inFlight = false;
      }
    }

    return function save(data) {
      queued = data || {};
      hasQueued = true;
      return flush();
    };
  }

  const saveModelNames = makeCoalescedSaver('ag-theme:save-model-names');
  const saveI18nCache = makeCoalescedSaver('ag-theme:save-i18n-cache');

  window.__AG_THEME_STORE__ = {
    load: () => bridge.invoke('ag-theme:load-model-names'),
    save: (data) => saveModelNames(data),
    loadI18nCache: () => bridge.invoke('ag-theme:load-i18n-cache'),
    saveI18nCache: (data) => saveI18nCache(data),
    startExport: (opts) => bridge.invoke('ag-theme:start-export-job', opts || {}),
    getExportStatus: (jobId) => bridge.invoke('ag-theme:export-job-status', { jobId }),
    revealFile: (filePath) => bridge.invoke('ag-theme:reveal-file', { path: filePath }),
    getAccountStats: () => bridge.invoke('ag-theme:get-account-stats'),
  };
})();
