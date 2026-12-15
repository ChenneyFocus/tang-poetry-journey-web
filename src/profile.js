/* The same local edition is rendered in the reader, social map and offline catalogue. */
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const terms={
 '拾遗':'shí yí','谏官':'jiàn guān','谏议':'jiàn yì','校书郎':'jiào shū láng','行卷':'xíng juàn','翰林':'hàn lín','供奉':'gòng fèng',
 '节度使':'jié dù shǐ','幕僚':'mù liáo','参军':'cān jūn','及第':'jí dì','贬谪':'biǎn zhé','谪居':'zhé jū','贬谪地':'biǎn zhé dì',
 '宦游':'huàn yóu','羁旅':'jī lǚ','应举':'yìng jǔ','唱和':'chàng hè','酬和':'chóu hè','酬答':'chóu dá','酬赠':'chóu zèng','悼亡':'dào wáng','挽歌':'wǎn gē',
 '辋川':'wǎng chuān','辋口':'wǎng kǒu','蓝田':'lán tián','夔州':'kuí zhōu','巫峡':'wū xiá','浣花溪':'huàn huā xī','秦陇':'qín lǒng','陇西':'lǒng xī','涪陵':'fú líng','岷江':'mín jiāng','蜀中':'shǔ zhōng','汴州':'biàn zhōu','汴河':'biàn hé','邠州':'bīn zhōu','黔中':'qián zhōng','郴州':'chēn zhōu','滁州':'chú zhōu','鄜州':'fū zhōu','嵩山':'sōng shān','鄠县':'hù xiàn','鄱阳':'pó yáng','泾阳':'jīng yáng','蕲州':'qí zhōu','鄂州':'è zhōu','襄阳':'xiāng yáng','岐王':'qí wáng','阆州':'láng zhōu','京兆':'jīng zhào','鄢陵':'yān líng','樊川':'fán chuān','渭城':'wèi chéng','汝州':'rǔ zhōu','兖州':'yǎn zhōu','吴兴':'wú xīng','涿郡':'zhuō jùn','颍川':'yǐng chuān','梓州':'zǐ zhōu','河朔':'hé shuò','姑苏':'gū sū','江淮':'jiāng huái','安史之乱':'ān shǐ zhī luàn',
 '折戟':'zhé jǐ','周瑜':'zhōu yú','铜雀':'tóng què','二乔':'èr qiáo','杜樊川':'dù fán chuān','白乐天':'bái lè tiān','谪仙':'zhé xiān','工部':'gōng bù','太尉':'tài wèi','裴迪':'péi dí','孟郊':'mèng jiāo','韦应物':'wéi yìng wù','高适':'gāo shì','岑参':'cén shēn','令狐':'líng hú','元稹':'yuán zhěn'
 };
 const sheets=[
  '李白 杜甫 王之涣 柳中庸 陈陶 崔颢 李颀 孟浩然 王维 高适 王昌龄 贺知章',
  '张九龄 严武 李龟年 诸葛亮 李端 柳宗元 刘禹锡 贯休 张乔 陈章甫 元稹 白居易',
  '王建 李商隐 宋之问 金昌绪 韦应物 祖咏 张祜 贾岛 裴迪 刘长卿 权德舆 王翰 朱庆余 岑参 李益 杜牧',
  '韦庄 张旭 张泌 张继 温庭筠 刘方平 郑畋 韩翃 韩偓 顾况 王勃 王湾 司空曙 杜荀鹤 杜审言 沈佺期',
  '唐玄宗 马戴 崔涂 常建 张籍 许浑 皎然 刘眘虚 卢纶 钱起 骆宾王 戴叔伦 皇甫冉 秦韬玉 崔曙 薛逢',
  '元结 丘为 綦毋潜 陈子昂 韩愈 孟郊'
 ].map(s=>s.split(' '));
 function portrait(name,cls='lifeFace'){
  for(let k=0;k<sheets.length;k++){
   const i=sheets[k].indexOf(name);
   if(i<0)continue;
   const cols=k===5?3:4,rows=sheets[k].length/cols;
   const file=k<2?'friends-'+(k?'b':'a'):'circle-'+(k-1);
   return '<i aria-hidden="true" class="'+cls+'" style="background-image:url(assets/journey/'+file+'.webp);background-size:'+cols*100+'% '+rows*100+'%;background-position:'+(i%cols*100/(cols-1))+'% '+(Math.floor(i/cols)*100/(rows-1))+'%"></i>'
  }
  return ''
 }
 function render(name,{open=false,records=window.POET_PROFILES,lead='',context='',face=false}={}){
  const a=records?.[name]; if(!a)return '';
  const life=a.timeline||[], chars=Array.from(name), py=a.pinyin?.trim().split(/\s+/)||[];
  const title=py.length===chars.length?chars.map((c,i)=>'<ruby>'+esc(c)+'<rt>'+esc(py[i])+'</rt></ruby>').join(''):esc(name)+' '+esc(a.pinyin);
  const sources=(a.sources||[]).filter(s=>/^https?:\/\//.test(s.url)).map(s=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">'+esc(s.title)+' ↗</a>').join('　');
  const words=Object.entries(terms).filter(([term])=>(context+lead+a.intro+a.origin+JSON.stringify(life)).includes(term)).slice(0,10);
  return '<section class="poetLeaf">'+
   '<div class="lifeTitle">'+(face?portrait(name):'')+'<strong>'+title+'</strong><span>'+esc(a.gender)+'</span></div>'+
   '<dl>'+[['生',a.birth],['卒',a.death],['籍贯',a.origin]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v||'未详')+'</dd>').join('')+'</dl>'+
   '<p>'+esc(lead||a.intro)+'</p>'+
   '<details class="lifeRecord"'+(open?' open':'')+'><summary>生平与交游'+(life.length?'　·　'+life.length+' 则':'')+'</summary>'+
   (lead&&lead!==a.intro?'<p>'+esc(a.intro)+'</p>':'')+
   '<ol>'+life.map(([t,v])=>'<li><b>'+esc(t)+'</b>'+esc(v)+'</li>').join('')+'</ol>'+
   (words.length?'<div class="lifeGloss"><b>字词读音</b>'+words.map(([t,v])=>'<span>'+t+' <i>'+v+'</i></span>').join('')+'</div>':'')+
   (a.notes?'<div class="lifeNote">'+esc(a.notes)+'</div>':'')+
   (sources?'<div class="lifeNote">延伸阅读　'+sources+'</div>':'')+
   '</details></section>'
 }
 window.PoetPage={render,portrait}
})();