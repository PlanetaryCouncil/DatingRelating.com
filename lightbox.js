/* Lightbox for images. Any <a data-lb="slug" href="/media/...webp" data-title="..."> opens
   in an overlay instead of a new tab. The page URL becomes #slug (shareable; back button closes).
   "Copy link" copies the share page /<section>/<slug>/ (made by build.py, carries the preview image)
   when it exists, else the #slug link. "Image" opens the raw file for hotlinking. */
(function () {
  const items = [...document.querySelectorAll('a[data-lb]')];
  if (!items.length) return;

  const css = `
  .lb{position:fixed;inset:0;z-index:1000;display:none;flex-direction:column;align-items:center;justify-content:center;
    background:rgba(10,8,14,.92);padding:56px 12px 70px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
  .lb.open{display:flex}
  .lb img{max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.5);cursor:zoom-out}
  .lb .lb-bar{position:absolute;left:0;right:0;bottom:14px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 12px}
  .lb button,.lb a.lb-btn{font:500 14px/1 Inter,system-ui,sans-serif;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);
    border-radius:999px;padding:10px 16px;cursor:pointer;text-decoration:none}
  .lb button:hover,.lb a.lb-btn:hover{background:rgba(255,255,255,.26)}
  .lb .lb-x{position:absolute;top:12px;right:12px;width:40px;height:40px;padding:0;font-size:22px}
  .lb .lb-t{position:absolute;top:18px;left:16px;right:64px;color:#fff;font:500 15px/1.3 Inter,system-ui,sans-serif;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85}
  body.lb-lock{overflow:hidden}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const box = document.createElement('div');
  box.className = 'lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = '<div class="lb-t"></div><button class="lb-x" aria-label="Close">×</button><img alt="">' +
    '<div class="lb-bar"><button class="lb-copy">Copy link</button><a class="lb-btn lb-raw" target="_blank" rel="noopener">Image only</a><button class="lb-close">Close</button></div>';
  document.body.appendChild(box);
  const img = box.querySelector('img'), title = box.querySelector('.lb-t'), copy = box.querySelector('.lb-copy'), raw = box.querySelector('.lb-raw');

  const bySlug = Object.fromEntries(items.map(a => [a.dataset.lb, a]));
  let current = null, pushed = false;
  const base = location.pathname.replace(/\/?$/, '/');

  function show(a) {
    current = a;
    const inner = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = inner ? inner.alt : '';
    title.textContent = a.dataset.title || '';
    raw.href = a.getAttribute('href');
    copy.textContent = 'Copy link';
    box.classList.add('open'); document.body.classList.add('lb-lock');
  }
  function hide() {
    current = null; box.classList.remove('open'); document.body.classList.remove('lb-lock'); img.removeAttribute('src');
  }
  function close() {
    if (!current) return;
    if (pushed) { pushed = false; history.back(); return; }   // popstate hides it
    history.replaceState(null, '', location.pathname + location.search);
    hide();
  }

  items.forEach(a => {
    a.removeAttribute('target');
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;   // let "open in new tab" work
      e.preventDefault();
      history.pushState({ lb: a.dataset.lb }, '', '#' + a.dataset.lb); pushed = true;
      show(a);
    });
  });

  window.addEventListener('popstate', () => {
    const a = bySlug[location.hash.slice(1)];
    if (a) show(a); else { pushed = false; hide(); }
  });
  window.addEventListener('hashchange', () => { const a = bySlug[location.hash.slice(1)]; if (a && current !== a) show(a); });

  box.addEventListener('click', e => { if (e.target === box || e.target === img || e.target.closest('.lb-x,.lb-close')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  copy.addEventListener('click', async () => {
    const a = current; if (!a) return;
    const url = location.origin + (a.dataset.share === 'none' ? base + '#' + a.dataset.lb : base + a.dataset.lb + '/');
    try { await navigator.clipboard.writeText(url); copy.textContent = 'Copied ✓'; }
    catch { prompt('Copy this link', url); }
  });

  const start = bySlug[location.hash.slice(1)];
  if (start) show(start);
})();
