/* Temporary Phoenixflames development notice. No external requests or tracking. */
(() => {
  'use strict';
  const key = 'pf-development-notice-v1';
  const de = document.documentElement.lang === 'de';
  function showNotice() {
    try { if (sessionStorage.getItem(key)) return; }
    catch (_) {
      // If storage is unavailable, avoid repeating on every subpage.
      if (!/^\/(?:en\/)?(?:index\.html)?$/.test(location.pathname)) return;
    }
    const dialog = document.createElement('dialog');
    if (typeof dialog.showModal !== 'function') return;
    dialog.className = 'pf-development-notice';
    dialog.setAttribute('aria-labelledby', 'pf-notice-title');
    dialog.setAttribute('aria-describedby', 'pf-notice-copy');
    dialog.innerHTML = de
      ? '<img src="/LogoBird.png" alt="" width="68" height="68"><p class="pf-notice-kicker">Phoenixflames · Work in progress</p><h2 id="pf-notice-title">Wir sind noch im Aufbau.</h2><p id="pf-notice-copy">Unsere Website wächst mit uns. Einige Inhalte werden nach &amp; nach ergänzt. Du kannst dich bereits umsehen &amp; uns wie gewohnt Anfragen senden.</p><form method="dialog"><button class="pf-notice-button" autofocus>Website entdecken</button></form>'
      : '<img src="/LogoBird.png" alt="" width="68" height="68"><p class="pf-notice-kicker">Phoenixflames · Work in progress</p><h2 id="pf-notice-title">Our website is still taking shape.</h2><p id="pf-notice-copy">Our website is growing with us. Some content will be added over time. Feel free to explore and send us inquiries as usual.</p><form method="dialog"><button class="pf-notice-button" autofocus>Explore the website</button></form>';
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    document.body.appendChild(dialog);
    try {
      dialog.showModal();
      try { sessionStorage.setItem(key, '1'); } catch (_) {}
    } catch (_) { dialog.remove(); }
  }
  // Wait until the existing incoming-page reveal is finished.
  const initialize = () => setTimeout(showNotice, 450);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, {once:true});
  else initialize();
})();
