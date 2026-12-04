const el = id => document.getElementById(id);
const editor = el('editor');
const topics = new Map();
let db, current, image;
const readFile = file => new Promise((resolve,reject)=>{
  const reader = new FileReader();
  reader.onload = ()=>resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});
function request(req) {
  return new Promise((resolve,reject)=>{
    req.onsuccess = ()=>resolve(req.result);
    req.onerror = ()=>reject(req.error);
  });
}
function storeTopic(topic) {
  const tx = db.transaction('topics','readwrite');
  tx.objectStore('topics').put(topic);
  return new Promise((resolve,reject)=>{tx.oncomplete=()=>{window.dispatchEvent(new Event('app:datachange'));resolve();};tx.onabort=()=>reject(tx.error);});
}
function makeTopic(name) { return {id:crypto.randomUUID(),name,html:''}; }
function menu() {
  el('topics').replaceChildren(...Array.from(topics.values(),topic=>{
    const b = document.createElement('button');
    b.textContent = topic.name || '未命名类目';
    b.setAttribute('aria-current',String(topic===current));
    b.onclick = ()=>{openTopic(topic);el('topics').querySelector('[aria-current=true]').focus();};
    b.setAttribute('aria-keyshortcuts','Delete');b.title='选中类目，按 Delete 删除';
    b.onkeydown = e=>{
      if(e.key!=='Delete'||e.repeat)return;
      e.preventDefault();
      const dialog=el('confirm-delete');
      el('delete-question').textContent='删除「'+b.textContent+'」及其中的笔记？';
      dialog.returnValue='cancel';dialog.showModal();
      dialog.onclose=()=>{if(dialog.returnValue!=='delete')return;
      const replacement=topics.size===1?makeTopic('我的笔记'):null;
      const tx=db.transaction('topics','readwrite'),store=tx.objectStore('topics');
      store.delete(topic.id);if(replacement)store.put(replacement);
      tx.oncomplete=()=>{
        window.dispatchEvent(new Event('app:datachange'));
        topics.delete(topic.id);if(replacement)topics.set(replacement.id,replacement);
        if(current===topic)openTopic(topics.values().next().value);else menu();
        el('topics').querySelector('[aria-current=true]').focus();
      };
      tx.onabort=()=>{el('status').textContent='删除失败，请重试。';};
      };
    };
    return b;
  }));
}
function openTopic(topic) {
  savedRange=null;current=topic; resetBrush();selectImage(null);
  editor.innerHTML=topic.html;
  editor.querySelectorAll('img').forEach(img=>{img.draggable=false;img.classList.remove('floating');for(const key of ['position','left','top','margin'])img.style.removeProperty(key);});
  fitCanvas();
  el('title').value=topic.name;
  el('status').textContent='';
  menu();
}
function save() {
  current.name=el('title').value;
  const copy=editor.cloneNode(true);
  copy.querySelectorAll('.chosen').forEach(node=>node.classList.remove('chosen'));
  current.html=copy.innerHTML;
  storeTopic(current).catch(()=>{el('status').textContent='保存失败，请检查浏览器存储空间。';});
}
function link(url,label) {
  const a=document.createElement('a');
  a.href=url; a.textContent=label; a.target='_blank'; a.rel='noopener noreferrer';
  return a;
}
function plain(text) {
  const fragment=document.createDocumentFragment();
  for(const part of text.split(/(https?:\/\/[^\s<>]+)/gi)) {
    fragment.append(/^https?:\/\//i.test(part)?link(part,part):document.createTextNode(part));
  }
  return fragment;
}
function picture(src,alt='图片') {
  const img=document.createElement('img');
  img.src=src; img.alt=alt; img.style.width='65%'; img.draggable=false;
  return img;
}
function clean(node) {
  if(node.nodeType===3)return plain(node.textContent);
  const f=document.createDocumentFragment();
  if(node.nodeType!==1 || /^(SCRIPT|STYLE|NOSCRIPT|IFRAME|OBJECT)$/.test(node.tagName))return f;
  if(node.tagName==='IMG' && /^(https?:\/\/|data:image\/(png|jpeg|gif|webp|avif);base64,)/i.test(node.getAttribute('src')||''))return picture(node.src,node.alt);
  if(node.tagName==='A' && /^https?:\/\//i.test(node.getAttribute('href')||''))return link(node.href,node.textContent||node.href);
  if(node.tagName==='BR')return document.createElement('br');
  for(const child of node.childNodes)f.append(clean(child));
  if(/^(P|DIV|LI|H[1-6])$/.test(node.tagName))f.append(document.createElement('br'));
  return f;
}
function caret() {
  const selection=getSelection();
  if(selection.rangeCount && editor.contains(selection.getRangeAt(0).commonAncestorContainer))return selection.getRangeAt(0).cloneRange();
  const range=document.createRange();range.selectNodeContents(editor);range.collapse(false);return range;
}
function insert(range,fragment) {
  const last=fragment.lastChild;
  if(!last)return;
  range.deleteContents();range.insertNode(fragment);range.setStartAfter(last);range.collapse(true);
  const selection=getSelection();selection.removeAllRanges();selection.addRange(range);save();
}
editor.onpaste=async event=>{
  event.preventDefault();
  const owner=current, range=caret(),data=event.clipboardData;
  const files=Array.from(data.files).filter(file=>file.type.startsWith('image/'));
  const html=data.getData('text/html'), text=data.getData('text/plain');
  const fragment=document.createDocumentFragment();
  if(html) {
    const source=new DOMParser().parseFromString(html,'text/html');
    for(const child of source.body.childNodes)fragment.append(clean(child));
  } else fragment.append(plain(text));
  try {
    if(!fragment.querySelector('img'))for(const file of files)fragment.append(picture(await readFile(file),file.name));
    if(owner===current)insert(range,fragment);
  } catch {el('status').textContent='图片读取失败，请重新粘贴。';}
};
function selectImage(img){
  image?.classList.remove('chosen');image=img;
  el('controls').hidden=true;
  el('format').style.visibility=img?'hidden':'';
  if(img){img.classList.add('chosen');resetBrush();}
  positionGrips();
}
const marker=document.createElement('div');
marker.className='drop-guide';marker.hidden=true;document.body.append(marker);
function fitCanvas(){positionGrips();}
function destination(x,y,img){
  const box=editor.getBoundingClientRect();
  x=Math.max(box.left+1,Math.min(box.right-1,x));
  const range=document.createRange();
  const edge=end=>{range.selectNodeContents(editor);range.collapse(!end);return range;};
  if(y<=box.top)return edge(false);
  if(y>=box.bottom)return edge(true);
  const hit=document.elementFromPoint(x,y);
  if(hit===img)return null;
  if(hit?.tagName==='IMG'&&editor.contains(hit)){
    const r=hit.getBoundingClientRect();
    if(y<r.top+r.height/2)range.setStartBefore(hit);else range.setStartAfter(hit);
  }else{
    const pos=document.caretPositionFromPoint?.(x,y);
    const legacy=pos?null:document.caretRangeFromPoint?.(x,y);
    const node=pos?.offsetNode||legacy?.startContainer;
    if(!node||!editor.contains(node))return edge(y>box.top+box.height/2);
    range.setStart(node,pos?.offset??legacy.startOffset);
  }
  range.collapse(true);return range;
}
let drag=null;
editor.onpointerdown=e=>{
  if(e.target.tagName!=='IMG'){selectImage(null);return;}
  const img=e.target;editor.focus({preventScroll:true});selectImage(img);
  if(e.button!==0)return;
  e.preventDefault();drag={img,id:e.pointerId,x:e.clientX,y:e.clientY};
  img.setPointerCapture(e.pointerId);
};
editor.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
  if(e.clientY<42)window.scrollBy(0,-16);else if(e.clientY>innerHeight-42)window.scrollBy(0,16);
  drag.range=destination(e.clientX,e.clientY,drag.img);
  marker.hidden=!drag.range;
  if(!drag.range)return;
  const rect=drag.range.getBoundingClientRect(),box=editor.getBoundingClientRect();
  marker.style.left=box.left+'px';marker.style.width=box.width+'px';
  marker.style.top=(rect.height?rect.bottom:e.clientY)+'px';
};
editor.onpointerup=e=>{
  if(drag?.range&&e.pointerId===drag.id){
    drag.range.insertNode(drag.img);save();positionGrips();
  }
  drag=null;marker.hidden=true;
};
editor.onlostpointercapture=()=>{drag=null;marker.hidden=true;};
editor.ondragstart=e=>{if(e.target.tagName==='IMG')e.preventDefault();};
editor.onclick=e=>{
  const a=e.target.closest('a');
  if(a&&!e.target.closest('img')&&!getSelection().toString()&&/^https?:$/.test(a.protocol)){
    e.preventDefault();window.open(a.href,'_blank','noopener,noreferrer');
  }
};
function preview(){
  if(!image)return;
  const viewer=el('viewer'),large=viewer.querySelector('img');
  large.src=image.src;large.alt=image.alt;
  large.style.width='auto';
  el('controls').hidden=true;viewer.showModal();fitPreview();
}
editor.ondblclick=e=>{if(e.target.tagName==='IMG'){e.preventDefault();selectImage(e.target);preview();}};
el('preview').onclick=preview;
el('close-view').onclick=()=>el('viewer').close();
const viewport=el('viewer').querySelector('.viewport');
const enlarged=viewport.querySelector('img');
let magnification=1,offsetX=0,offsetY=0,pan=null;
function drawPreview(){
  enlarged.style.width=(enlarged.naturalWidth*magnification)+'px';
  enlarged.style.transform='translate('+offsetX+'px,'+offsetY+'px)';
  el('magnification').textContent=Math.round(magnification*100)+'%';
}
function scalePreview(scale,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
  const next=Math.max(.01,Math.min(16,scale));
  offsetX=x-(x-offsetX)*next/magnification;offsetY=y-(y-offsetY)*next/magnification;
  magnification=next;drawPreview();
}
function fitPreview(){
  if(!el('viewer').open||!enlarged.naturalWidth)return;
  magnification=Math.min(1,viewport.clientWidth/enlarged.naturalWidth,viewport.clientHeight/enlarged.naturalHeight);
  offsetX=(viewport.clientWidth-enlarged.naturalWidth*magnification)/2;
  offsetY=(viewport.clientHeight-enlarged.naturalHeight*magnification)/2;drawPreview();
}
enlarged.onload=fitPreview;
el('larger').onclick=()=>scalePreview(magnification*1.3);
el('smaller').onclick=()=>scalePreview(magnification/1.3);
el('zoom').onclick=fitPreview;
viewport.addEventListener('wheel',e=>{
  e.preventDefault();const box=viewport.getBoundingClientRect();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1);
  scalePreview(magnification*Math.exp(-Math.max(-400,Math.min(400,delta))*.002),e.clientX-box.left,e.clientY-box.top);
},{passive:false});
viewport.onpointerdown=e=>{
  if(e.button!==0||pan)return;
  pan={id:e.pointerId,x:e.clientX-offsetX,y:e.clientY-offsetY};
  viewport.setPointerCapture(e.pointerId);
};
viewport.onpointermove=e=>{
  if(pan?.id!==e.pointerId)return;
  offsetX=e.clientX-pan.x;offsetY=e.clientY-pan.y;drawPreview();
};
viewport.onlostpointercapture=()=>{pan=null;};
viewport.ondblclick=()=>el('viewer').close();
window.addEventListener('resize',fitPreview);
editor.addEventListener('keydown',e=>{
  if(e.key!=='Delete'||!image||el('viewer').open)return;
  e.preventDefault();const target=image;selectImage(null);target.remove();fitCanvas();save();
});
editor.oncontextmenu=e=>{
  if(e.target.tagName!=='IMG')return;
  e.preventDefault();selectImage(e.target);
  const controls=el('controls');controls.hidden=false;
  controls.style.left=Math.max(0,Math.min(e.clientX,innerWidth-controls.offsetWidth-8))+'px';
  controls.style.top=Math.max(0,Math.min(e.clientY,innerHeight-controls.offsetHeight-8))+'px';
};
el('delete-pic').onclick=()=>{
  if(!image)return;
  const target=image;selectImage(null);target.remove();save();
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#controls'))el('controls').hidden=true;
});
editor.addEventListener('load',()=>{fitCanvas();positionGrips();},true);
el('sidebar-toggle').onclick=()=>{
  const hide=!el('sidebar').hidden;
  el('sidebar').hidden=hide;document.querySelector('.desk').classList.toggle('collapsed',hide);
  el('sidebar-toggle').setAttribute('aria-expanded',String(!hide));
  el('sidebar-toggle').textContent=hide?'》':'《';
  el('sidebar-toggle').setAttribute('aria-label',hide?'展开类目':'收起类目');
};
editor.oninput=save;
el('title').oninput=()=>{save();menu();};
el('add').onclick=async()=>{
  const topic=makeTopic('未命名类目');await storeTopic(topic);
  topics.set(topic.id,topic);openTopic(topic);el('title').focus();el('title').select();
};
async function start() {
  const req=indexedDB.open('daily-map-knowledge',2);
  req.onupgradeneeded=()=>{
    if(!req.result.objectStoreNames.contains('entries'))req.result.createObjectStore('entries',{keyPath:'id',autoIncrement:true});
    req.result.createObjectStore('topics',{keyPath:'id'});
  };
  db=await request(req);
  for(const topic of await request(db.transaction('topics').objectStore('topics').getAll()))topics.set(topic.id,topic);
  if(!topics.size) {
    const entries=await request(db.transaction('entries').objectStore('entries').getAll());
    const topic={...makeTopic(entries.length?'以往收藏':'我的笔记'),id:'initial'};
    const container=document.createElement('div');
    for(const entry of entries.reverse()){
      const p=document.createElement('p');p.append(plain(entry.note||''));container.append(p);
      if(/^https?:\/\//i.test(entry.link))container.append(link(entry.link,entry.link));
      for(const file of entry.images||[])container.append(picture(await readFile(file),file.name));
    }
    topic.html=container.innerHTML;await storeTopic(topic);topics.set(topic.id,topic);
  }
  editor.contentEditable='true';el('title').disabled=false;el('add').disabled=false;
  openTopic(topics.values().next().value);
}
start().catch(()=>{el('status').textContent='无法加载本地笔记，请检查浏览器存储。';});

let savedRange=null;
document.addEventListener('selectionchange',()=>{
  const selection=getSelection();
  if(selection.rangeCount && editor.contains(selection.getRangeAt(0).commonAncestorContainer)){
    savedRange=selection.getRangeAt(0).cloneRange();
  }
});
function applyFormat(command,value){
  editor.focus();
  if(savedRange && editor.contains(savedRange.commonAncestorContainer)){
    const selection=getSelection();
    selection.removeAllRanges();selection.addRange(savedRange);
  }
  document.execCommand(command,false,value);
  save();
}
for(const control of el('format').querySelectorAll('[data-cmd]')){
  if(control.tagName==='BUTTON'){
    control.onmousedown=e=>e.preventDefault();
    control.onclick=()=>applyFormat(control.dataset.cmd,null);
  }else{
    control.onchange=()=>{
      if(control.value)applyFormat(control.dataset.cmd,control.value);
      if(control.tagName==='SELECT')control.selectedIndex=-1;
    };
  }
}
const grips=[];
for(const corner of ['nw','ne','sw','se']){
  const grip=document.createElement('button');
  grip.className='resize-grip';grip.hidden=true;grip.tabIndex=-1;
  grip.title='拖动调整图片大小';grip.style.cursor=corner==='nw'||corner==='se'?'nwse-resize':'nesw-resize';
  grip.dataset.corner=corner;document.body.append(grip);grips.push(grip);
  grip.onpointerdown=e=>{
    if(!image)return;
    e.preventDefault();grip.setPointerCapture(e.pointerId);
    const target=image,box=target.getBoundingClientRect(),width=editor.clientWidth;
    const startX=e.clientX,startY=e.clientY;
    grip.onpointermove=event=>{
      const dx=(event.clientX-startX)*(corner.endsWith('e')?1:-1);
      const dy=(event.clientY-startY)*(corner.startsWith('s')?1:-1);
      const delta=Math.abs(dx)>=Math.abs(dy)?dx:dy*box.width/Math.max(1,box.height);
      const percent=Math.max(10,Math.min(100,(box.width+delta)/width*100));
      target.style.width=percent+'%';
      positionGrips();
    };
    grip.onlostpointercapture=()=>{grip.onpointermove=null;save();};
  };
}
function positionGrips(){
  const box=image?.isConnected?image.getBoundingClientRect():null;
  for(const grip of grips){
    grip.hidden=!box;if(!box)continue;
    grip.style.left=(grip.dataset.corner.endsWith('e')?box.right:box.left)+'px';
    grip.style.top=(grip.dataset.corner.startsWith('s')?box.bottom:box.top)+'px';
  }
}
window.addEventListener('scroll',positionGrips,true);
window.addEventListener('resize',positionGrips);
new ResizeObserver(positionGrips).observe(editor);
window.addEventListener('resize',fitCanvas);
editor.addEventListener('input',()=>{fitCanvas();positionGrips();});
const palette=[['墨灰','#414946'],['灰玫瑰','#8e5c68'],['陶棕','#8a664e'],['橄榄','#707247'],['鼠尾草','#54725f'],['雾蓝','#536f83'],['灰紫','#766584'],['烟粉','#966579'],['青石','#50797a'],['杏褐','#8a6b48'],['莓灰','#88687b'],['靛灰','#646d91'],['苔绿','#707953'],['藕褐','#8a6c70'],['雾松','#477a71'],['铅蓝','#58778b']];
for(const [name,color] of palette){
  const btn=document.createElement('button');btn.className='swatch';btn.title=name;btn.setAttribute('aria-label',name+'字色');btn.style.setProperty('--color',color);
  btn.onmousedown=e=>e.preventDefault();btn.onclick=()=>applyFormat('foreColor',color);el('swatches').append(btn);
}
let brush=null;
function resetBrush(){
  brush=null;el('brush').setAttribute('aria-pressed','false');editor.classList.remove('painting');
}
el('brush').onmousedown=e=>e.preventDefault();
el('brush').onclick=()=>{
  if(brush){resetBrush();el('status').textContent='';return;}
  if(!savedRange||!editor.contains(savedRange.startContainer)){el('status').textContent='先选中一段样本文字。';return;}
  let node=savedRange.startContainer;
  if(node.nodeType===1)node=node.childNodes[savedRange.startOffset]||node;
  const style=getComputedStyle(node.nodeType===3?node.parentElement:node);
  brush={color:style.color,fontSize:style.fontSize,fontWeight:style.fontWeight,fontStyle:style.fontStyle,textDecorationLine:style.textDecorationLine,fontFamily:style.fontFamily};
  el('brush').setAttribute('aria-pressed','true');editor.classList.add('painting');el('status').textContent='选中要套用格式的文字，按 Esc 取消。';
};
function paintSelection(){
  const sel=getSelection();
  if(!brush||!sel.rangeCount||sel.isCollapsed)return;
  const range=sel.getRangeAt(0);if(!editor.contains(range.commonAncestorContainer))return;
  const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT),parts=[];
  while(walker.nextNode()){
    const node=walker.currentNode;if(!range.intersectsNode(node))continue;
    const from=node===range.startContainer?range.startOffset:0,to=node===range.endContainer?range.endOffset:node.length;
    if(to>from)parts.push({node,from,to});
  }
  for(const {node,from,to} of parts.reverse()){
    if(to<node.length)node.splitText(to);
    const text=from?node.splitText(from):node,span=document.createElement('span');
    Object.assign(span.style,brush);text.replaceWith(span);span.append(text);
  }
  resetBrush();el('status').textContent='';save();
}
editor.addEventListener('pointerup',()=>{if(brush)requestAnimationFrame(paintSelection);});
editor.addEventListener('keyup',e=>{if(brush&&e.key==='Shift')paintSelection();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){resetBrush();el('controls').hidden=true;el('status').textContent='';}});

const format=el('format'),slot=el('format-slot');
function locateTools(){
  const sel=getSelection(),range=sel.rangeCount?sel.getRangeAt(0):null;
  if(format.contains(document.activeElement)&&format.classList.contains('floating-tools'))return;
  const show=range&&!range.collapsed&&editor.contains(range.commonAncestorContainer)&&!image;
  if(!show){format.classList.remove('floating-tools');slot.style.minHeight='';return;}
  if(!format.classList.contains('floating-tools'))slot.style.minHeight=format.offsetHeight+'px';
  format.classList.add('floating-tools');
  const rect=range.getBoundingClientRect(),w=format.offsetWidth,h=format.offsetHeight;
  format.style.left=Math.max(6,Math.min(innerWidth-w-6,rect.right+6))+'px';
  format.style.top=Math.max(6,Math.min(innerHeight-h-6,rect.top>h+10?rect.top-h-8:rect.bottom+8))+'px';
}
document.addEventListener('selectionchange',()=>requestAnimationFrame(locateTools));
window.addEventListener('resize',locateTools);
window.addEventListener('scroll',locateTools,true);
if(matchMedia('(max-width:680px)').matches)el('sidebar-toggle').click();

window.addEventListener('sync:updated',async()=>{
  const all=await request(db.transaction('topics').objectStore('topics').getAll());
  topics.clear();for(const topic of all)topics.set(topic.id,topic);
  if(topics.size)openTopic(topics.get(current?.id)||topics.values().next().value);
});
