/* Temporary New Year greeting — 1 January 2027, mainland Portugal time. */
(() => {
  'use strict';
  const start = Date.parse('2027-01-01T00:00:00Z');
  const end = Date.parse('2027-01-02T00:00:00Z');
  const key = 'levocao-new-year-2027-dismissed';
  const inPeriod = now => now >= start && now < end;
  if (!inPeriod(Date.now())) return;
  if (/^\/admin(?:\/|$)/.test(location.pathname) || new URLSearchParams(location.search).get('view') === 'admin') return;
  try { if (sessionStorage.getItem(key)) return; } catch (_) {}
  const nav = document.querySelector('#app > nav') || document.querySelector('header.bar');
  if (!nav || document.getElementById('new-year-2027')) return;
  const en = /^\/en(?:\/|$)/.test(location.pathname) || document.documentElement.lang === 'en';
  const banner = document.createElement('aside');
  banner.id = 'new-year-2027';
  banner.setAttribute('aria-label', en ? 'New Year greeting' : 'Mensagem de Ano Novo');
  banner.style.cssText = 'background:#294638;color:#FFFDF7;padding:9px 16px;font-family:"DM Sans",system-ui,sans-serif;font-size:13px;line-height:1.35;';
  banner.innerHTML = '<div style="max-width:72rem;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:12px;">' +
    '<span aria-hidden="true" style="font-size:20px;flex-shrink:0;">🐾</span>' +
    '<div style="text-align:center;flex:0 1 auto;"><strong style="font-family:Fraunces,Georgia,serif;font-size:19px;line-height:1.2;font-weight:700;">' +
    (en ? 'Happy New Year!' : 'Feliz Ano Novo!') + '</strong> <span>' +
    (en ? 'May 2027 bring us many new adventures on four paws.' : 'Que 2027 nos leve a muitas aventuras de quatro patas.') +
    '</span></div><button type="button" aria-label="' + (en ? 'Close greeting' : 'Fechar mensagem') +
    '" style="min-width:36px;min-height:36px;flex-shrink:0;border:1px solid #FFFDF766;border-radius:50%;background:transparent;color:inherit;font-size:22px;line-height:1;cursor:pointer;">×</button></div>';
  const remove = () => banner.remove();
  banner.querySelector('button').addEventListener('click', () => {
    try { sessionStorage.setItem(key, '1'); } catch (_) {}
    remove();
  });
  nav.after(banner);
  const expire = () => { if (!inPeriod(Date.now())) remove(); };
  setTimeout(expire, Math.max(0, end - Date.now()));
  document.addEventListener('visibilitychange', expire);
  window.addEventListener('pageshow', expire);
})();
