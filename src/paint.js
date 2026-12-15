/* One authoritative plate per poem, for cover, theatre, relationship graph and export.
   Local scripts provide the decoded texture without fetching file:// URLs. */
window.PoemPaint=(()=>{
 const indoor=new Set([1,3,4,5,7,9,11,12,14,18,19,23,27,29,31,32,34,35,36,37,42,44,45,46,47,48,50,51,54,55,65,66,72,74,76,79,80,92,93,98,103,107,108,116,118,119,120,122,127,131,132,138,147,158,159,160,161,162,163,164,165,169,171,172,173,174,175,176,177,179,187,189,193,196,199,211,212,215,225,226,228,234,236,240,250,251,258,260,261,264,266,267,268,275,281,283,284,287,288,289,290,293,294,295,296,302,310,311,312,313,320]);
 const focal={294:[.705,.42],4:[.59,.50],7:[.668,.5],46:[.684,.50],6:[.52,.40],40:[.57,.53],68:[.63,.55],313:[.60,.47],223:[.7,.47],95:[.52,.55],17:[.68,.49],24:[.56,.50],127:[.6,.54],141:[.63,.46],251:[.52,.46],250:[.64,.47],298:[.66,.52],39:[.62,.53],101:[.6,.52],277:[.64,.47],228:[.55,.46]};
 const ready=new Map(),inFlight=new Map();
 const file=n=>String(n).padStart(3,'0');
 function scene(id){
   id=+id;if(!Number.isInteger(id)||!book.poems[id-1])throw Error('未知诗号 '+id);
   const z=book.depth[id],url=z?'assets/art/'+file(id)+'.png':'assets/landscapes/'+file(id)+'.webp';
   return {id,url,z,hero:true,indoor:indoor.has(id),focalUV:focal[id]||[.61,.5]}
 }
 function register(id,z){
   if(z?.length!==35840)throw Error('深度数据不完整 '+id);
   ready.set(id,{url:scene(id).url,z});
   while(ready.size>6)ready.delete(ready.keys().next().value)
 }
 function packet(id){
   if(ready.has(id))return Promise.resolve(ready.get(id));
   if(!inFlight.has(id))inFlight.set(id,new Promise((ok,fail)=>{
     const el=document.createElement('script');el.src='assets/offline/'+file(id)+'.js';
     function finish(){
       el.remove();
       if(book.depth[id]&&embedded[id])ready.set(id,{url:embedded[id],z:book.depth[id]});
       const cell=ready.get(id);
       if(cell)ok(cell);else fail(new Error('缺少画面包 '+id))
     }
     el.onload=finish;el.onerror=finish;document.head.append(el)
   }).finally(()=>inFlight.delete(id)));
   return inFlight.get(id)
 }
 async function image(r){
   const data=(!r.z)?await packet(r.id):r;
   const img=new Image();img.src=data.url;await img.decode();r.z=data.z;
   return img
 }
 async function canvas(id){
   const img=await image(scene(id)),cv=document.createElement('canvas');
   cv.width=img.naturalWidth;cv.height=img.naturalHeight;
   cv.getContext('2d').drawImage(img,0,0);return cv
 }
 return {register,scene,image,canvas}
})();
