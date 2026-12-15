/* Reuse the same controls across widths. Their handlers keep the current
   voice, selection, camera, and rate across orientation changes. */
(() => {
  'use strict';
  const phone = matchMedia('(max-width:760px), (max-width:1024px) and (max-height:550px), (max-aspect-ratio:4/5) and (max-width:1024px)');
  const footer = q('main footer');
  const left = tag('div', 'readingActions');
  left.setAttribute('role', 'group');
  left.setAttribute('aria-label', '阅读工具');
  footer.prepend(left);

  // Keep the moved controls connected even when another page replaces #inside.
  const sheet = tag('section');
  sheet.id = 'dockPanel';
  sheet.setAttribute('aria-label','画面与播放设置');
  sheet.innerHTML = `
    <div class="dockCurrent">
      <span id="dockCasting"></span>
      <button type="button" id="dockMotion" aria-label="画面动效"></button>
    </div>
    <div class="dockRow" id="dockCamera"><span>画面缩放</span></div>
    <div class="dockRow" id="dockPlayback"><span>播放方式</span></div>
    <div class="dockQueue">
      <div class="dockQueueLabel">
        <label for="dockPlaylist">播放列表</label><span id="dockCount"></span>
        <button type="button" id="dockResetQueue">恢复全卷</button>
      </div>
      <label class="dockChoice">
        <select id="dockPlaylist" aria-label="播放列表"></select>
        <i aria-hidden="true">${icon('down')}</i>
      </label>
    </div>
    <div id="dockShortcuts"></div>`;
  drawer.insertBefore(sheet,inner);
  const select = $('dockPlaylist');
  const options = $('options');
  options.setAttribute('aria-controls', 'drawer');
  $('pinyin').setAttribute('aria-label', '拼音');
  $('meaning').setAttribute('aria-label', '细读');
  $('pinyin').title = '拼音';
  $('meaning').title = '细读';

  // Keep a single set of playback controls in both layouts.
  root.classList.add('playerDock');
  left.append($('pinyin'),$('meaning'));
  options.before($('fav'));
  $('dockCamera').append(q('.orbitTools'));
  $('dockPlayback').append($('speed'),$('loop'));
  const shortcuts=$('dockShortcuts');
  shortcuts.append($('music'));
  const nav=$('atlas').parentNode;
  const notes=tag('details','dockNotes');
  notes.append(tag('summary','','赏读手记与出处'));
  const tips=tag('p','','点诗句可从该句起听。朗读由本地神经语音合成，多音字及语气可与老师的示范对照。山水画为诗意创作。');
  const keys=tag('p','deskKeys','空格播放，左右键换诗，上下键切句。P 切换拼音，K 看图谱，G 看金砂，I 入画，F 全屏，/ 搜索。');
  const source=tag('p','','唐诗、小传参校 ');
  source.append(ref('https://github.com/chinese-poetry/chinese-poetry','chinese-poetry'),'。细读为编者赏读。');
  notes.append(tips,keys,source);
  sheet.append(notes);

  function labelMotion(){
    const b = $('dockMotion');
    b.textContent = stage.active ? '动效开启' : '动效关闭';
    b.setAttribute('aria-pressed', String(stage.active));
  }
  $('dockMotion').onclick = () => {
    stage.motion(!stage.active);
    root.classList.toggle('still', !stage.active);
    labelMotion();
  };
  function labelLoop(){
    const label = ['读完暂停','单首循环','选集连播'][loop];
    $('loop').dataset.mode = label;
    $('loop').setAttribute('aria-label', '播放方式，'+label);
  }
  $('loop').addEventListener('click', () => {
    labelLoop();
    if(panel==='settings') clearToast();
  });
  function populatePlaylist(){
    const rows = document.createDocumentFragment();
    for(const [i,item] of queue.entries()){
      rows.append(new Option((i+1)+'　'+item.title+' · '+item.author, String(item.id), false, item.id===p.id));
    }
    select.replaceChildren(rows);
    $('dockCount').textContent = (routeName||'全卷')+' · '+queue.length+' 首';
    $('dockResetQueue').hidden = queue===all;
  }
  $('dockResetQueue').onclick = () => {
    resetList();
    $('prev').disabled = $('next').disabled = false;
    populatePlaylist();
  };
  select.onchange = () => {
    const id = Number(select.value);
    if(!id || id===p.id)return;
    dismiss();
    rememberReader();
    openPoem(id,playing);
  };
  function showSettings(){
    if(!p)return;
    openPanel('settings','阅读设置','dockSettings');
    sheet.scrollTop=0;
    $('dockCasting').textContent = track ? track.voice+' · '+track.scene : p.title;
    labelMotion();
    labelLoop();
    populatePlaylist();
  }
  options.onclick = showSettings;

  // When the player is in painting mode, turning on pinyin must reveal it.
  $('pinyin').addEventListener('click', () => {
    if(phone.matches && root.classList.contains('pure')) pure();
  },true);
  function arrange(){
    root.classList.toggle('readingPhone',phone.matches);
    if(phone.matches){
      shortcuts.append($('guide'),$('routes'),$('shelf'));
    } else {
      left.append($('guide'));
      nav.append($('routes'),$('shelf'));
    }
    if(panel==='settings')showSettings();
    if(p)requestAnimationFrame(()=>lineCenter(false));
  }
  if(phone.addEventListener)phone.addEventListener('change',arrange);
  else phone.addListener(arrange);
  arrange();
})();
