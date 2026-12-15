// Each station has a distinct scene, a contextual character study and an environmental cue.
// Portraits are artistic interpretations, never documentary likenesses.
(()=>{
 const shots = {
  // [cast, slot, scene sheet, cell, vista, stage prop/action, color, light]
  101:['libai',0,1,0,'春江晓渡','sail','#ffdc8a','dawn'],
  258:['cast',0,1,1,'酒肆柳絮','willow','#e9d595','spring'],
  39:['libai',0,1,2,'烟花三月','sail','#ffd5dc','spring'],
  287:['libai',1,1,3,'沉香亭畔','peony','#ffbd91','sunset'],
  255:['cast',0,2,0,'秋雁长风','geese','#ffa555','autumn'],
  40:['libai',2,2,1,'彩云归舟','rapids','#ffc6af','dawn'],
  256:['libai',2,2,2,'匡庐飞瀑','spray','#c0f2ff','summer'],
  277:['river',1,3,0,'大漠羌笛','sand','#ffc56e','sunset'],
  59:['river',0,3,1,'塞外春雪','snow','#d4eefc','winter'],
  69:['cast',1,3,2,'无定河月','moon','#c4d7fc','night'],
  2:['river',2,3,3,'落日登楼','geese','#ffbc5a','sunset'],
  203:['river',0,4,0,'华岳新晴','rain','#ceeed8','summer'],
  263:['river',2,4,1,'风雨阻渡','rain','#aad8d8','storm'],
  293:['cast',0,2,3,'山居月宴','lantern','#f2b26e','night'],
  227:['dufu',0,4,2,'岱宗朝晖','geese','#ffdc8a','dawn'],
  117:['dufu',1,4,3,'故城草木','willow','#c4ce9f','spring'],
  114:['dufu',1,5,0,'月夜闻鼓','moon','#bcd5f5','night'],
  192:['cast',2,5,1,'祠前碧草','leaves','#d6ee8a','spring'],
  189:['dufu',1,5,2,'春日捷报','peony','#f9d57a','spring'],
  190:['dufu',2,5,3,'夔州悲秋','maple','#ee995a','autumn'],
  109:['cast',2,6,0,'洞庭孤舟','sail','#b8d5ea','winter'],
  49:['dufu',2,6,1,'江南落花','peony','#ffd4e4','spring']
 };
 const path='assets/journey/';
 function get(id){
   if(!shots[id])return null;
   const [cast,slot,sheet,cell,vista,action,color,light]=shots[id];
   return {cast:path+cast+'.webp',slot,scene:path+'journey-'+sheet+'.webp',cell,vista,action,color,light,
    identity:cast==='river'?['行旅人','乐伎','艄公'][slot]:cast==='cast'?['李白','引路人','杜甫'][slot]:cast==='libai'?'李白':'杜甫'}
 }
 window.PoetryArt={get,ids:Object.keys(shots).map(Number)}
})();
