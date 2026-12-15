// Reuse the reader's scene buttons. No second stage or rotated copy of the DOM.
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const body = document.body, main = document.querySelector('main'), tray = get('sceneButtons');
  if (!tray) return;
  const mobile = matchMedia('(max-width:760px),(max-width:1024px) and (max-height:550px),(max-aspect-ratio:4/5) and (max-width:1024px)');
  const fs = get('fs'), desktopFull = fs.onclick;
  const anchor = document.createComment('desktop fullscreen');
  fs.before(anchor);
  function tool(id, drawing, label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" stroke-width="1.6" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">'+drawing+'</svg>';
    b.title = label;
    b.setAttribute('aria-label', label);
    return b;
  }
  const handle = tool('sceneTrayToggle',
    '<circle cx="7.1" cy="6.2" r="1.8"/><path d="M2.6 16.1 8 9.6l3 3.3L15.6 6l5.8 10.2M5 18.7q3.5-1.8 7.4-.6t6.8-.2"/>',
    '展开画境工具，拖动可移位');
  const rotate = tool('sceneRotate',
    '<rect x="2" y="8" width="16" height="10" rx="2"/><path d="M15 12v2M8 4a10 10 0 0 1 14 9m-3-2 3 2 1-3"/>',
    '切换横屏');
  const leave = tool('leaveScene','<path d="m15 5-7 7 7 7"/>','退出全屏，返回阅读');
  leave.append('返回');
  main.append(leave);
  tray.append(handle,rotate);
  handle.setAttribute('aria-expanded','false');
  handle.setAttribute('aria-controls','world pure fs sceneRotate');
  tray.setAttribute('role','group');
  tray.setAttribute('aria-label','画境与屏幕方向');

  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const expanded = () => tray.classList.contains('expanded');
  let side = 1, ratio = .5, drag = null, suppressClick = false;
  const px = n => Math.round(n)+'px';
  const title = get('title'), lines = get('lines');
  const bar = main.querySelector('header'), footer = main.querySelector('footer');
  function layout() {
    if (!mobile.matches || drag || !main.offsetWidth) return;
    const w = main.clientWidth, h = main.clientHeight;
    const style = getComputedStyle(tray);
    const inset = key => parseFloat(style.getPropertyValue('--float-'+key))||0;
    const edge = Math.max(3,inset(side>0?'right':'left'));
    const top = Math.max(44+inset('top'),bar.offsetHeight)+2;
    const bottom = Math.min(h-4,footer.getBoundingClientRect().top - main.getBoundingClientRect().top)-2;
    const cell = clamp(Math.floor((bottom-top)/5),25,44);
    tray.style.setProperty('--float-cell',cell+'px');
    tray.classList.toggle('miniDock',cell<33);
    const half = tray.offsetHeight/2;
    tray.style.top = px(clamp(ratio*h,top+half,bottom-half));
    tray.style.left = px(side>0?w-edge-tray.offsetWidth:edge);
    body.classList.toggle('floatLeft',side<0);
    // Keep ordinary lines centered. Only shift text that would run under an edge.
    if (h>=w) {
      const clear = edge+tray.offsetWidth+2;
      const width = Math.max(0,w-clear-13);
      const move = used => px(-side*Math.max(0,Math.ceil((used-w)/2+clear)));
      title.style.setProperty('--float-width',px(width));
      title.style.setProperty('--float-shift',move(title.offsetWidth));
      let max = 0;
      for (const verse of lines.children) max = Math.max(max,verse.offsetWidth);
      lines.style.setProperty('--float-shift',move(max+(side<0?18:0)));
    }
  }
  function show(open) {
    if (expanded()===open) return;
    tray.classList.toggle('expanded',open);
    body.classList.toggle('trayOpen',open);
    handle.setAttribute('aria-expanded',String(open));
    handle.title = open?'收起画境工具':'展开画境工具，拖动可移位';
    handle.setAttribute('aria-label',handle.title);
    layout();
  }
  const close = () => show(false);
  handle.onclick = () => show(!expanded());

  // Capture on the pressed button so a light tap still reaches its normal handler.
  tray.addEventListener('pointerdown', e => {
    if (!mobile.matches || drag || e.button!==0 || !e.isPrimary) return;
    suppressClick = false;
    const rect = tray.getBoundingClientRect(), frame = main.getBoundingClientRect();
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:rect.left-frame.left, top:rect.top-frame.top+rect.height/2};
    (e.target.closest('button')||tray).setPointerCapture(e.pointerId);
  });
  tray.addEventListener('pointermove',e => {
    if (!drag || e.pointerId!==drag.id) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<6) return;
    drag.moved = true;
    tray.classList.add('moving');
    const half = tray.offsetHeight/2;
    const x = clamp(drag.left+dx,0,main.clientWidth-tray.offsetWidth);
    const y = clamp(drag.top+dy,half,main.clientHeight-half);
    tray.style.left = px(x);
    tray.style.top = px(y);
    side = x+tray.offsetWidth/2 < main.clientWidth/2 ? -1 : 1;
    ratio = y/main.clientHeight;
  });
  function release(e) {
    if (!drag || e.pointerId!==drag.id) return;
    suppressClick = !!drag.moved;
    drag = null;
    tray.classList.remove('moving');
    layout();
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) tray.addEventListener(name,release);
  tray.addEventListener('click',e => {
    if (suppressClick && e.detail) { e.preventDefault(); e.stopImmediatePropagation() }
    suppressClick = false;
  },true);

  const fullscreen = () => !!(document.fullscreenElement||document.webkitFullscreenElement);
  let fallback = false, locked = false, askedToRotate = false, busy = false;
  const active = () => fullscreen() || fallback;
  function unlock() {
    if (locked) {
      try {screen.orientation.unlock()} catch {}
      locked = false;
    }
  }
  function syncScreen() {
    const on = active() && mobile.matches;
    const wide = innerWidth>innerHeight;
    if (!active()) { unlock(); askedToRotate=false }
    if (body.classList.toggle('sceneImmersive',on)!==leave.classList.contains('present')) {
      leave.classList.toggle('present',on);
      readerMessage('tang-immersive',{detail:{active:on}});
    }
    const fsLabel = on?'退出全屏':'全屏';
    fs.dataset.caption = on?'退出':'全屏';
    fs.title = fsLabel;
    fs.setAttribute('aria-label',fsLabel);
    fs.setAttribute('aria-pressed',String(on));
    rotate.dataset.caption = wide?'竖屏':'横屏';
    rotate.title = '切换'+rotate.dataset.caption;
    rotate.setAttribute('aria-label',rotate.title);
    rotate.setAttribute('aria-pressed',String(wide));
    layout();
  }
  async function enter() {
    const element = document.documentElement;
    const start = element.requestFullscreen || element.webkitRequestFullscreen;
    if (!start) return false;
    try { await start.call(element); return true } catch { return false }
  }
  async function exit() {
    unlock();
    askedToRotate = false;
    fallback = false;
    if (fullscreen()) {
      const end = document.exitFullscreen||document.webkitExitFullscreen;
      try { await end.call(document) } catch { toast('请用系统返回手势退出全屏') }
    }
    syncScreen();
  }
  async function toggleScreen() {
    if (busy) return;
    busy = true;
    close();
    try {
      if (active()) await exit();
      else if (!await enter()) {
        fallback = true;
        toast('浏览器限制全屏，已进入沉浸阅读');
      }
    } finally { busy=false;syncScreen() }
  }
  leave.onclick = toggleScreen;
  rotate.onclick = async () => {
    if (busy) return;
    close();
    const next = innerWidth>innerHeight?'portrait':'landscape';
    const guide = () => toast(next==='landscape'?'请关闭竖屏锁定，横置手机':'请将手机转回竖屏');
    if (!screen.orientation?.lock) { guide(); return }
    busy = true;
    try {
      if (next==='portrait' && askedToRotate) { await exit();return }
      if (!active()) {
        if (!await enter()) {guide();return}
        askedToRotate = true;
      }
      await screen.orientation.lock(next);
      locked = true;
      if (!fullscreen()) unlock();
    } catch {
      if (askedToRotate) await exit();
      guide();
    } finally { busy=false;syncScreen() }
  };
  for (const key of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(key,syncScreen);
  function arrange() {
    drag=null;
    tray.classList.remove('moving');
    close();
    if (mobile.matches) {
      tray.append(fs);
      fs.onclick = toggleScreen;
    } else {
      anchor.after(fs);
      fs.onclick = desktopFull;
      if (fallback) fallback=false;
      tray.style.removeProperty('left');
      tray.style.removeProperty('top');
      body.classList.remove('floatLeft');
    }
    syncScreen();
  }
  arrange();
  if (mobile.addEventListener) mobile.addEventListener('change',arrange);
  else mobile.addListener(arrange);
  addEventListener('resize',syncScreen);
  if (window.ResizeObserver) {
    const sizes = new ResizeObserver(layout);
    for (const node of [main,title,lines,bar,footer]) sizes.observe(node);
  }
  const status = new MutationObserver(() => {
    if (main.inert || body.classList.contains('loading')) close();
  });
  status.observe(main,{attributes:true,attributeFilter:['inert']});
  status.observe(body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('pointerdown',e => {if(!tray.contains(e.target))close()},true);
  document.addEventListener('keydown',e => {
    if (!mobile.matches || main.inert || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if (e.key==='Escape' && (expanded()||active())) {
      e.preventDefault();e.stopImmediatePropagation();
      if (expanded()) {close();handle.focus({preventScroll:true})} else exit();
    } else if (e.key.toLowerCase()==='f' && !e.target.matches('input,textarea,select')) {
      e.preventDefault();e.stopImmediatePropagation();toggleScreen()
    }
  },true);
  addEventListener('tang-playback',e => {if(e.detail?.playing)close()},true);
  get('play').addEventListener('click',close,true);
})();
