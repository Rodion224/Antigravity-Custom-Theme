(function () {
  'use strict';
  if (window !== window.top) return;
  if (typeof location === 'object' && location.protocol !== 'https:' && location.protocol !== 'http:') return;

  const bridge = window.__agyRustBridge;
  if (!bridge || typeof bridge.invoke !== 'function') return;

  window.__AG_RUST_HOST__ = true;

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
  };
})();
