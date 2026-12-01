'use strict';
// PWA: registra il service worker e offre il pulsante "Installa app" dove il browser lo permette.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
let promptInstall = null;
const btn = document.getElementById('instbtn');
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); promptInstall = e;
  if (btn) btn.hidden = false;
});
if (btn) btn.addEventListener('click', async () => {
  if (!promptInstall) return;
  promptInstall.prompt();
  try { await promptInstall.userChoice; } catch (e) {}
  promptInstall = null; btn.hidden = true;
});
window.addEventListener('appinstalled', () => { promptInstall = null; if (btn) btn.hidden = true; });
