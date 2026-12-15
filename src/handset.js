/* Navigation stays in the document that owns each action. Only the layout
   travels between the game and the reader, including when opened via file:. */
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const html = document.documentElement;
  const origin = location.protocol === 'file:' ? 'null' : location.origin;
  const target = origin === 'null' ? '*' : origin;
  const mobile = matchMedia('(max-width: 760px), (max-width: 1024px) and (max-height: 550px), (max-aspect-ratio: 4/5) and (max-width: 1024px)');

  if (get('game')) {
    let attached, previous;
    const update = () => {
      const root = get('explore');
      if (!root) { previous = attached = null; return }
      for (const id of ['expClose','expGo']) {
        const button = get(id);
        if (!button) return;
        const name = button.textContent.replace(/^‹\s*/, '');
        if (button.getAttribute('aria-label') !== name) button.setAttribute('aria-label',name);
      }
      const frame = get('readerFrame');
      const merged = !!frame?.dataset.joined && !frame.dataset.panel;
      root.classList.toggle('bookJoined', merged);
      if (!merged) { previous = attached = null; return }
      // Measure actual labels, including larger system fonts and safe insets.
      const bar = root.querySelector('.expBar');
      const left = (get('expStep').hidden ? get('expClose') : get('expStep')).getBoundingClientRect().right;
      const right = innerWidth - get('expGo').getBoundingClientRect().left;
      const dims = [Math.ceil(left), Math.ceil(right), bar.offsetHeight, parseFloat(getComputedStyle(bar).paddingTop)];
      const key = dims.join('/');
      if (frame !== attached || previous !== key) {
        attached = frame; previous = key;
        frame.contentWindow.postMessage({type:'tang-header', dims}, target);
      }
    };
    addEventListener('message', e => {
      const frame = get('readerFrame');
      if (e.origin !== origin || !frame || e.source !== frame.contentWindow) return;
      if (e.data?.type === 'tang-header-ready') frame.dataset.joined = '1';
      else if (e.data?.type === 'poetry-state') frame.dataset.panel = e.data.panel || '';
      else return;
      update();
    });
    // Explorer temporarily clears IDs while a relation opens a station. Keep
    // watching suspended roots as well so returning restores the same bar.
    const layers = new MutationObserver(update);
    const sizes = window.ResizeObserver ? new ResizeObserver(update) : null;
    const watchDialogs = () => {
      layers.disconnect(); sizes?.disconnect();
      for (const bar of document.querySelectorAll('body > * > .expBar')) {
        layers.observe(bar.parentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['id','hidden']});
        for (const button of bar.querySelectorAll('button')) sizes?.observe(button);
      }
      update();
    };
    new MutationObserver(watchDialogs).observe(document.body,{childList:true});
    addEventListener('resize', update);
    document.fonts?.ready.then(update);
    watchDialogs();
    return;
  }

  const tray = get('sceneButtons');
  if (!tray) return;
  const header = document.querySelector('main > header');
  for (const id of ['library','atlas']) get(id).setAttribute('aria-label',get(id).textContent);
  const menu = document.createElement('section');
  menu.id = 'bookMenu';
  menu.setAttribute('aria-label','更多阅读功能');
  menu.hidden = true;
  const disclosure = (id, text, ids, graphic) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.title = text;
    b.setAttribute('aria-label',text);
    b.setAttribute('aria-expanded','false');
    b.setAttribute('aria-controls',ids);
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+graphic+'</svg>';
    return b;
  };
  const more = disclosure('bookMore','更多阅读功能','bookMenu',
    '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>');
  const toggle = disclosure('sceneTrayToggle','展开画境工具','world pure postcard orbitIn orbitOut orbitReset',
    '<path d="M3 15l5-7 3 4 4-7 6 10M4 19c5-4 10 1 16-1"/><circle cx="6" cy="4" r="1.6"/>');
  toggle.insertAdjacentHTML('beforeend','<span>画境</span>');
  tray.prepend(toggle);
  header.querySelector('.right').append(more);
  header.append(menu);
  const secondary = ['routes','shelf','fs'].map(id => {
    const btn = get(id);
    const anchor = document.createComment(id);
    btn.before(anchor);
    return {btn,anchor};
  });
  const setTray = show => {
    show = mobile.matches && !!show;
    if (tray.classList.contains('expanded') === show) return;
    tray.classList.toggle('expanded',show);
    document.body.classList.toggle('trayOpen',show);
    toggle.setAttribute('aria-expanded',String(show));
    toggle.title = show ? '收起画境工具' : '展开画境工具';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('span').textContent = show ? '收起' : '画境';
    if (!show) tray.scrollTop = 0;
  };
  const setMenu = show => {
    menu.hidden = !show;
    more.setAttribute('aria-expanded', String(show));
  };
  const close = () => { setTray(false); setMenu(false) };
  const arrange = () => {
    close();
    for (const {btn,anchor} of secondary) {
      if (mobile.matches) menu.append(btn);
      else anchor.after(btn);
    }
  };
  if (mobile.addEventListener) mobile.addEventListener('change', arrange);
  else mobile.addListener(arrange);
  arrange();
  toggle.onclick = () => { setMenu(false); setTray(!tray.classList.contains('expanded')) };
  more.onclick = () => { setTray(false); setMenu(menu.hidden) };
  menu.addEventListener('click', () => setMenu(false));
  get('postcard').addEventListener('click', () => setTray(false));
  get('postcardSheet')?.addEventListener('close', () => {
    if (mobile.matches) toggle.focus({preventScroll:true});
  });
  document.addEventListener('pointerdown', e => {
    if (!tray.contains(e.target)) setTray(false);
    if (!menu.contains(e.target) && !more.contains(e.target)) setMenu(false);
  }, {capture:true, passive:true});
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (!tray.classList.contains('expanded') && menu.hidden)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const focus = menu.hidden ? toggle : more;
    close(); focus.focus({preventScroll:true});
  }, true);
  addEventListener('tang-playback', e => { if (e.detail?.playing) close() }, true);
  get('play').addEventListener('click', close, true);
  let playingBefore = false;
  const status = new MutationObserver(() => {
    const active = document.body.classList.contains('playing') || get('play').getAttribute('aria-label') === '暂停';
    if ((active && !playingBefore) || document.body.classList.contains('loading') || document.querySelector('main').inert) close();
    playingBefore = active;
  });
  for (const node of [document.body,document.querySelector('main'),get('play')]) {
    status.observe(node, {attributes:true,attributeFilter:['inert','aria-label','class']});
  }
  if (parent !== window && document.body.classList.contains('inReader')) {
    addEventListener('message', e => {
      if (e.origin !== origin || e.source !== parent || e.data?.type !== 'tang-header') return;
      const dims = e.data.dims;
      if (!Array.isArray(dims) || dims.length !== 4 || !dims.every(n => Number.isFinite(n) && n >= 0 && n <= 600)) return;
      for (const [i,k] of ['bookLeft','bookRight','bookHeight','bookInset'].entries()) html.style.setProperty('--'+k,dims[i]+'px');
      html.classList.add('withMap');
    });
    parent.postMessage({type:'tang-header-ready'},target);
  }
})();
