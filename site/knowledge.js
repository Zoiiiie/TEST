const el = id => document.getElementById(id);
const editor = el('editor');
const topics = new Map();
let db, current, image;
let editing=false;
function setEditing(on) {
  editing=Boolean(on);
  editor.contentEditable=String(editing);
  editor.dataset.reading=String(!editing);
  editor.setAttribute('aria-readonly',String(!editing));
  el('title').readOnly=!editing;
  el('format-slot').hidden=!editing; el('edit-help').hidden=!editing;
  el('edit-mode').textContent=editing?'完成编辑':'编辑笔记';
  el('edit-mode').setAttribute('aria-pressed',String(editing));
  if(!editing){el('more-tools').hidden=true;el('more-toggle').setAttribute('aria-expanded','false');el('table-tools').hidden=true;selectImage(null);resetBrush();}
}
function displaySaved(topic,timestamp){
  if(current===topic&&topic.updatedAt===timestamp)el('write-status').textContent='已保存至本机';
}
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
  savedRange=null;current=topic;sessionStorage.setItem('knowledge-active-topic',topic.id); resetBrush();selectImage(null);
  editor.replaceChildren(window.knowledgeDocument.parse(topic.html));
  editor.querySelectorAll('img').forEach(img=>{img.draggable=false;img.classList.remove('floating');for(const key of ['position','left','top','margin'])img.style.removeProperty(key);});
  fitCanvas();
  el('title').value=topic.name;
  el('status').textContent='';el('write-status').textContent='';
  setEditing(sessionStorage.getItem('knowledge-edit-topic')===topic.id);menu();
}
function save() {
  if(!current||!editing)return;
  current.name=el('title').value;
  const copy=editor.cloneNode(true);
  copy.querySelectorAll('.chosen').forEach(node=>node.classList.remove('chosen'));
  current.html=copy.innerHTML;
  const topic=current,timestamp=Date.now();topic.updatedAt=timestamp;
  el('write-status').textContent='正在保存…';
  storeTopic(topic).then(()=>displaySaved(topic,timestamp)).catch(()=>{el('write-status').textContent='保存失败，请检查浏览器存储空间。';});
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
function caret() {
  const selection=getSelection();
  if(selection.rangeCount && editor.contains(selection.getRangeAt(0).commonAncestorContainer))return selection.getRangeAt(0).cloneRange();
  const range=document.createRange();range.selectNodeContents(editor);range.collapse(false);return range;
}
function insert(range,fragment) {
  if(!editing||!fragment.hasChildNodes())return;
  const wrapper=document.createElement('div');wrapper.append(fragment);
  selectRange(range);
  document.execCommand('insertHTML',false,wrapper.innerHTML);save();
}
async function insertTransfer(data,range,owner) {
  const files=Array.from(data.files||[]).filter(f=>/^image\/(?:png|jpeg|gif|webp|avif)$/i.test(f.type));
  const html=data.getData('text/html');
  const fragment=html?window.knowledgeDocument.parse(html):plain(data.getData('text/plain'));
  try {
    if(!fragment.querySelector('img'))for(const file of files)fragment.append(picture(await readFile(file),file.name));
    if(owner===current&&editing&&editor.contains(range.commonAncestorContainer))insert(range,fragment);
  } catch {el('status').textContent='图片读取失败，请重新插入。';}
}
editor.onpaste=event=>{
  event.preventDefault();if(editing)insertTransfer(event.clipboardData,caret(),current);
};
editor.ondragover=event=>{if(editing)event.preventDefault();};
editor.ondrop=event=>{
  event.preventDefault();if(editing)insertTransfer(event.dataTransfer,destination(event.clientX,event.clientY,null)||caret(),current);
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
  if(!editing)return;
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
  if(drag&&!drag.range&&e.pointerId===drag.id)showImageTools(drag.img);
  drag=null;marker.hidden=true;
};
editor.onlostpointercapture=()=>{drag=null;marker.hidden=true;};
editor.ondragstart=e=>{if(e.target.tagName==='IMG')e.preventDefault();};
editor.onclick=e=>{
  if(!editing&&e.target.tagName==='IMG'){enlargePicture(e.target);return;}
  const a=e.target.closest('a');
  if(editing&&a&&!e.ctrlKey&&!e.metaKey){e.preventDefault();return;}
  if(a&&!e.target.closest('img')&&!getSelection().toString()&&/^https?:$/.test(a.protocol)){
    e.preventDefault();window.open(a.href,'_blank','noopener,noreferrer');
  }
};
function preview(){if(image)enlargePicture(image);}
function enlargePicture(target){
  if(el('viewer').open)return;
  const viewer=el('viewer'),large=viewer.querySelector('img');
  large.src=target.src;large.alt=target.alt;
  large.style.width='auto';
  el('controls').hidden=true;viewer.showModal();fitPreview();
}
editor.ondblclick=e=>{if(e.target.tagName==='IMG'){e.preventDefault();enlargePicture(e.target);}};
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
function showImageTools(target){
  if(!editing)return;
  selectImage(target);
  const controls=el('controls'),rect=target.getBoundingClientRect();
  controls.hidden=false;el('pic-size').value=Math.round(100*rect.width/editor.clientWidth);
  controls.style.left=Math.max(5,Math.min(rect.left,innerWidth-controls.offsetWidth-6))+'px';
  controls.style.top=Math.max(5,Math.min(rect.bottom+4,innerHeight-controls.offsetHeight-6))+'px';
}
editor.oncontextmenu=e=>{if(editing&&e.target.tagName==='IMG'){e.preventDefault();showImageTools(e.target);}};
el('delete-pic').onclick=()=>{
  if(!image)return;
  const target=image;selectImage(null);target.remove();save();
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#controls')&&e.target.tagName!=='IMG')el('controls').hidden=true;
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
  topics.set(topic.id,topic);sessionStorage.setItem('knowledge-edit-topic',topic.id);openTopic(topic);el('title').focus();el('title').select();
};
async function start() {
  const req=indexedDB.open((window.flowSpace||'')+'daily-map-knowledge',2);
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
  el('edit-mode').disabled=false;el('title').disabled=false;el('add').disabled=false;
  openTopic(topics.get(sessionStorage.getItem('knowledge-active-topic'))||topics.values().next().value);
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
  if(!current||!editing)return;
  editor.focus();
  if(savedRange && editor.contains(savedRange.commonAncestorContainer)){
    const selection=getSelection();
    selection.removeAllRanges();selection.addRange(savedRange);
  }
  document.execCommand(command,false,value);
  save();
}
for(const control of el('format-slot').querySelectorAll('[data-cmd]')){
  if(control.tagName==='BUTTON'){
    control.onmousedown=e=>e.preventDefault();
    control.onclick=()=>applyFormat(control.dataset.cmd,null);
  }else{
    control.onchange=()=>{
      if(control.value)applyFormat(control.dataset.cmd,control.value);
      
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

// Keep formatting controls above the title, including when text is selected.
if(matchMedia('(max-width:680px)').matches)el('sidebar-toggle').click();

window.addEventListener('sync:updated',async()=>{
  const all=await request(db.transaction('topics').objectStore('topics').getAll());
  topics.clear();for(const topic of all)topics.set(topic.id,topic);
  if(topics.size)openTopic(topics.get(current?.id)||topics.values().next().value);
});

function selectRange(range) {
  const selection = getSelection();
  editor.focus();
  selection.removeAllRanges();
  selection.addRange(range);
  savedRange = range.cloneRange();
}
function selectCell(cell) {
  const range = document.createRange();
  range.selectNodeContents(cell);
  range.collapse(true);
  selectRange(range);
}
function cellFor(range) {
  if (!range || !editor.contains(range.commonAncestorContainer)) return null;
  const node = range.startContainer;
  const cell = (node.nodeType === 1 ? node : node.parentElement)?.closest('td,th');
  return cell && cell.closest('table')?.contains(range.endContainer) ? cell : null;
}
function activeRange() {
  return savedRange && editor.contains(savedRange.commonAncestorContainer) ? savedRange.cloneRange() : caret();
}
function tabText(range, backwards) {
  selectRange(range);
  const node = range.startContainer;
  const element = node.nodeType === 1 ? node : node.parentElement;
  if (element.closest('li')) {
    document.execCommand(backwards ? 'outdent' : 'indent');
  } else if (!backwards) {
    document.execCommand('insertText', false, '    ');
  } else if (range.collapsed && node.nodeType === 3) {
    const preceding = node.data.slice(0,range.startOffset);
    const spaces = preceding.match(/[ \u00a0]{1,4}$/);
    const lineStart = preceding.lastIndexOf('\n')+1;
    const leading = node.data.slice(lineStart).match(/^[ \u00a0]{1,4}/);
    if (spaces || leading) {
      // Immediately after a tab, remove that tab. Else outdent the line.
      const start = spaces ? range.startOffset-spaces[0].length : lineStart;
      const length = (spaces || leading)[0].length;
      const oldOffset = range.startOffset;
      range.setStart(node,start);
      range.setEnd(node,start+length);
      selectRange(range);
      document.execCommand('delete');
      if (!spaces && node.isConnected && oldOffset > start+length) {
        range.setStart(node,Math.min(node.length,oldOffset-length));
        range.collapse(true);
        selectRange(range);
      }
    }
  }
  save();
}
for (const [id,backwards] of [['indent-text',false],['outdent-text',true]]) {
  const control = el(id);
  control.onmousedown = event => event.preventDefault();
  control.onclick = () => { if (current) tabText(activeRange(),backwards); };
}
const tableDialog = el('table-dialog');
let tableAnchor;
el('insert-table').onmousedown = event => event.preventDefault();
el('insert-table').onclick = () => {
  if (!current) return;
  tableAnchor = {topic:current,range:activeRange()};
  tableDialog.returnValue = '';
  tableDialog.showModal();
  el('table-rows').focus();
};
function appendEmptyCell(row, tag, before=null) {
  const cell = document.createElement(tag);
  if (tag === 'th') cell.scope = 'col';
  cell.append(document.createElement('br'));
  row.insertBefore(cell,before);
}
function insertTableMarkup(table,range,rowIndex,colIndex,extra='') {
  // insertHTML keeps the whole structural edit in the browser's undo history.
  const token = 'table-'+crypto.randomUUID();
  table.dataset.editToken = token;
  selectRange(range);
  document.execCommand('insertHTML',false,table.outerHTML+extra);
  const inserted = editor.querySelector('[data-edit-token="'+token+'"]');
  if (!inserted) return;
  delete inserted.dataset.editToken;
  selectCell(inserted.rows[rowIndex].cells[colIndex]);
  save();
}
tableDialog.onclose = () => {
  if (!tableAnchor || current !== tableAnchor.topic) return;
  const range = tableAnchor.range;
  tableAnchor = null;
  if (tableDialog.returnValue !== 'insert') { selectRange(range); return; }
  const rows = el('table-rows').valueAsNumber, cols = el('table-cols').valueAsNumber;
  const table = document.createElement('table');
  for (let i=0;i<rows;i++) {
    const row = table.insertRow();
    for (let j=0;j<cols;j++) appendEmptyCell(row,i===0 && el('header-row').checked ? 'th' : 'td');
  }
  const cell = cellFor(range);
  if (cell) { range.setStartAfter(cell.closest('table')); range.collapse(true); }
  insertTableMarkup(table,range,0,0,'<p><br></p>');
};
function editTable(cell,op,goToFirst=false) {
  const original = cell.closest('table');
  const table = original.cloneNode(true);
  let r = cell.parentElement.rowIndex, c = cell.cellIndex;
  const range = document.createRange();
  range.selectNode(original);
  if(op==='delTable'){
    if(!confirm('删除整张表格及其中的内容？'))return;
    selectRange(range);document.execCommand('delete');save();return;
  }
  if(op==='header'){
    const first=table.rows[0],tag=first.cells[0]?.tagName==='TH'?'td':'th';
    for(const old of Array.from(first.cells)){
      const next=document.createElement(tag);if(tag==='th')next.scope='col';
      next.style.cssText=old.style.cssText;next.append(...old.childNodes);old.replaceWith(next);
    }
    insertTableMarkup(table,range,r,c);return;
  }
  if(['cellLeft','cellCenter','cellRight'].includes(op)){
    table.rows[r].cells[c].style.textAlign=op.slice(4).toLowerCase();
    insertTableMarkup(table,range,r,c);return;
  }
  if (op === 'after') {
    let next = original.nextSibling;
    if (!next || next.nodeName === 'TABLE') {
      range.collapse(false); selectRange(range);
      document.execCommand('insertHTML',false,'<p><br></p>'); save();
      next = original.nextSibling;
    }
    if (next) selectCell(next);
    return;
  }
  if (op === 'addRow') {
    const cols = table.rows[r].cells.length;
    const row = table.insertRow(++r);
    for (let i=0;i<cols;i++) appendEmptyCell(row,'td');
    if (goToFirst) c=0;
  } else if (op === 'addCol') {
    c++;
    for (const row of table.rows) appendEmptyCell(row,row.cells[0]?.tagName.toLowerCase()==='th'?'th':'td',row.cells[c]||null);
  } else if (op === 'delRow' || op === 'delCol') {
    if ((op==='delRow' && table.rows.length===1) || (op==='delCol' && table.rows[r].cells.length===1)) {
      selectRange(range); document.execCommand('delete'); save(); return;
    }
    if (op==='delRow') table.deleteRow(r);
    else for (const row of table.rows) if(row.cells[c]) row.deleteCell(c);
    r=Math.min(r,table.rows.length-1);
    c=Math.min(c,table.rows[r].cells.length-1);
  }
  insertTableMarkup(table,range,r,c);
}
const tableTools = el('table-tools');
tableTools.onmousedown = event => event.preventDefault();
tableTools.onclick = event => {
  const op=event.target.closest('[data-op]')?.dataset.op;
  const cell=cellFor(activeRange());
  if (cell && op) editTable(cell,op);
};
document.addEventListener('selectionchange',()=>{tableTools.hidden=!editing||!cellFor(activeRange());});
editor.addEventListener('keydown',event=>{
  if (!editing||event.isComposing) return;
  if (event.key==='Escape') { event.preventDefault(); el('insert-table').focus(); return; }
  if (event.key!=='Tab' || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  const range=caret(), cell=cellFor(range);
  if (!cell) { tabText(range,event.shiftKey); return; }
  const table=cell.closest('table');
  const cells=Array.from(table.rows).flatMap(row=>Array.from(row.cells));
  const next=cells[cells.indexOf(cell)+(event.shiftKey?-1:1)];
  if(next) selectCell(next);
  else if(event.shiftKey) el('insert-table').focus();
  else editTable(cell,'addRow',true);
});

el('edit-mode').onclick=()=>{
  if(editing){save();sessionStorage.removeItem('knowledge-edit-topic');setEditing(false);}
  else {sessionStorage.setItem('knowledge-edit-topic',current.id);setEditing(true);editor.focus();}
};
el('more-toggle').onclick=()=>{
  el('more-tools').hidden=!el('more-tools').hidden;
  el('more-toggle').setAttribute('aria-expanded',String(!el('more-tools').hidden));
};
for(const input of document.querySelectorAll('[data-color]')){
  input.onchange=()=>applyFormat(input.dataset.color,input.value);
}
el('clear-style').onmousedown=e=>e.preventDefault();
el('clear-style').onclick=()=>{
  const r=activeRange();selectRange(r);
  document.execCommand('removeFormat');document.execCommand('formatBlock',false,'p');save();
};
const imageFile=el('image-file');
let pictureAnchor;
el('insert-image').onmousedown=e=>e.preventDefault();
el('insert-image').onclick=()=>{pictureAnchor={topic:current,range:activeRange()};imageFile.click();};
imageFile.onchange=async()=>{
  const file=imageFile.files[0],anchor=pictureAnchor;imageFile.value='';
  if(!file||!anchor)return;
  try{
    const src=await readFile(file);
    if(!window.knowledgeDocument.imageUrl(src)){el('status').textContent='请选择 PNG、JPEG、GIF、WebP 或 AVIF 图片。';return;}
    if(current!==anchor.topic||!editing||!editor.contains(anchor.range.commonAncestorContainer))return;
    const fragment=document.createDocumentFragment();fragment.append(picture(src,file.name));insert(anchor.range,fragment);
  }catch{el('status').textContent='图片读取失败，请重新选择。';}
};
for(const control of el('controls').querySelectorAll('[data-img-align]')){
  control.onclick=()=>{if(image&&editing){image.dataset.align=control.dataset.imgAlign;positionGrips();save();}};
}
el('pic-size').oninput=()=>{if(image&&editing){image.style.width=el('pic-size').value+'%';positionGrips();save();}};

const linkDialog=el('link-dialog');
let linkAnchor;
function editLink(){
  if(!editing)return;
  const range=activeRange(),node=range.startContainer;
  const existing=(node.nodeType===1?node:node.parentElement)?.closest('a');
  linkAnchor={topic:current,range,existing};
  el('link-label').value=existing?.textContent||range.toString();
  el('link-url').value=existing?.href||'';
  el('unlink-btn').hidden=!existing;el('link-url').setCustomValidity('');
  linkDialog.returnValue='';linkDialog.showModal();el('link-url').focus();
}
el('edit-link').onmousedown=e=>e.preventDefault();
el('edit-link').onclick=editLink;
linkDialog.querySelector('form').onsubmit=e=>{
  if(e.submitter?.value==='apply'&&!window.knowledgeDocument.webUrl(el('link-url').value.trim())){
    e.preventDefault();el('link-url').setCustomValidity('请输入以 https:// 或 http:// 开头的网址。');el('link-url').reportValidity();
  }
};
el('link-url').oninput=()=>el('link-url').setCustomValidity('');
linkDialog.onclose=()=>{
  if(!linkAnchor||linkAnchor.topic!==current||!editing)return;
  const {range,existing}=linkAnchor;linkAnchor=null;
  if(existing&&existing.isConnected)range.selectNode(existing);
  selectRange(range);
  if(linkDialog.returnValue==='remove'&&existing){
    const f=document.createDocumentFragment();f.append(...Array.from(existing.childNodes,n=>n.cloneNode(true)));insert(range,f);
  }else if(linkDialog.returnValue==='apply'){
    const url=window.knowledgeDocument.webUrl(el('link-url').value.trim());if(!url)return;
    const f=document.createDocumentFragment();f.append(link(url,el('link-label').value.trim()||url));insert(range,f);
  }
};
function selectionBlock(){
  const r=caret(),n=r.startContainer;
  return {r,block:(n.nodeType===1?n:n.parentElement)?.closest('p,div,h1,h2,h3,h4,h5,h6,li,blockquote,td,th')};
}
function markdownSpace(event){
  const {r,block}=selectionBlock();if(!r.collapsed||!block||cellFor(r)||block.closest('li,pre,blockquote'))return;
  const prefix=r.cloneRange();prefix.selectNodeContents(block);prefix.setEnd(r.startContainer,r.startOffset);
  const mark=prefix.toString();
  if(!['#','##','###','-','1.'].includes(mark))return;
  event.preventDefault();selectRange(prefix);document.execCommand('delete');
  if(mark[0]==='#')document.execCommand('formatBlock',false,'h'+mark.length);
  else document.execCommand(mark==='-'?'insertUnorderedList':'insertOrderedList');
  save();
}
editor.addEventListener('keydown',event=>{
  if(!editing||event.isComposing||event.keyCode===229)return;
  const mod=event.metaKey||event.ctrlKey;
  if(mod&&!event.altKey){
    if(event.key.toLowerCase()==='k'){event.preventDefault();editLink();return;}
    if(event.key.toLowerCase()==='s'){event.preventDefault();save();return;}
    if(event.shiftKey&&event.code==='KeyX'){event.preventDefault();applyFormat('strikeThrough');return;}
    if(event.altKey)return;
  }
  if(event.altKey&&mod&&['Digit1','Digit2','Digit3','Digit0'].includes(event.code)){
    event.preventDefault();applyFormat('formatBlock',event.code==='Digit0'?'p':'h'+event.code.slice(-1));return;
  }
  if(mod||event.altKey)return;
  if(event.key===' '&&!event.shiftKey){markdownSpace(event);return;}
  if(event.key==='Enter'&&!event.shiftKey){
    document.execCommand('defaultParagraphSeparator',false,'p');
    const {block}=selectionBlock();
    if(block&&/^H[1-6]$/.test(block.tagName)){
      event.preventDefault();document.execCommand('insertParagraph');document.execCommand('formatBlock',false,'p');save();
    }
  }
});
document.addEventListener('selectionchange',()=>{
  const sel=getSelection();
  if(!editing||!sel.rangeCount||!editor.contains(sel.anchorNode))return;
  const {block}=selectionBlock();
  el('format').querySelector('[data-cmd=formatBlock]').value=/^(H[1-3]|BLOCKQUOTE)$/.test(block?.tagName)?block.localName:'p';
  for(const control of el('format').querySelectorAll('[data-cmd]')){
    if(['bold','italic','underline','strikeThrough','insertOrderedList','insertUnorderedList','justifyLeft','justifyCenter','justifyRight'].includes(control.dataset.cmd))
      control.setAttribute('aria-pressed',String(document.queryCommandState(control.dataset.cmd)));
  }
});
