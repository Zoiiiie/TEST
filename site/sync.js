(()=>{
  const button=document.getElementById('sync-open');
  if(!button)return;
  const KEY='daily-map-sync-key-v1',REV='daily-map-sync-revision-v1',BASE='daily-map-sync-base-v1',PREV='daily-map-sync-previous-key-v1';
  const SESSION='daily-map-supabase-session-v1';
  const SUPABASE=window.SUPABASE_CONFIG||{};
  const SUPABASE_URL=String(SUPABASE.url||'').replace(/\/$/,'');
  const SUPABASE_GATEWAY_URL=String(SUPABASE.gatewayUrl||'');
  const TASKS='daily-task-map-v1',REFLECTIONS='daily-task-map-reflections-v1',DB_NAME=(window.flowSpace||'')+'daily-map-knowledge';
  const originalSet=Storage.prototype.setItem;
  let active=false,busy=false,queued=false,timer;
  const decisions=new Map();
  const status=text=>{syncReport.dataset.state=text;const node=document.getElementById('status');if(node&&!node.querySelector('button'))node.textContent=text;};
  const stable=value=>JSON.stringify(value,(key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a.localeCompare(b))):item);
  const safeJson=value=>{try{return JSON.parse(value)||{};}catch{return {};}}
  function binaryText(bytes){
    const view=new Uint8Array(bytes);
    let text='';
    for(let start=0;start<view.length;start+=8192)text+=String.fromCharCode(...view.subarray(start,start+8192));
    return text;
  }
  const b64=bytes=>btoa(binaryText(bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const unb64=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((value.length+3)%4)),c=>c.charCodeAt(0));
  function bytesFromHex(hex){return Uint8Array.from(hex.match(/.{2}/g)||[],part=>parseInt(part,16));}
  async function cryptoKey(hex){return crypto.subtle.importKey('raw',bytesFromHex(hex),{name:'AES-GCM'},false,['encrypt','decrypt']);}
  async function identify(hex){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytesFromHex(hex)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
  async function encode(bundle,hex){
    let data=new TextEncoder().encode(JSON.stringify(bundle)),compressed=false;
    if('CompressionStream'in window){
      const stream=new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'));
      data=new Uint8Array(await new Response(stream).arrayBuffer());compressed=true;
    }
    const iv=crypto.getRandomValues(new Uint8Array(12)),key=await cryptoKey(hex);
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,data);
    return JSON.stringify({iv:b64(iv),data:b64(cipher),compressed});
  }
  async function decode(value,hex){
    const packet=JSON.parse(value),key=await cryptoKey(hex);
    let data=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(packet.iv)},key,unb64(packet.data)));
    if(packet.compressed&&'DecompressionStream'in window){
      const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
      data=new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return JSON.parse(new TextDecoder().decode(data));
  }
  function readTopics(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB_NAME,2);
      req.onupgradeneeded=()=>{
        if(!req.result.objectStoreNames.contains('entries'))req.result.createObjectStore('entries',{keyPath:'id',autoIncrement:true});
        if(!req.result.objectStoreNames.contains('topics'))req.result.createObjectStore('topics',{keyPath:'id'});
      };
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction(['topics','entries'],'readonly');
        const topics=tx.objectStore('topics').getAll(),entries=tx.objectStore('entries').getAll();
        tx.oncomplete=()=>{db.close();resolve({topics:topics.result||[],entries:entries.result||[]});};
        tx.onerror=()=>{db.close();reject(tx.error);};
      };
    });
  }
  async function collect(){
    return {
      tasks:JSON.parse(localStorage.getItem(TASKS)||'{}'),
      reflections:JSON.parse(localStorage.getItem(REFLECTIONS)||'{}'),
      knowledge:await readTopics()
    };
  }
  async function writeKnowledge(knowledge,expected){
    await new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB_NAME,2);
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction(['topics','entries'],'readwrite');
        for(const name of ['topics','entries']){
          const store=tx.objectStore(name);
          const before=new Map((expected?.[name]||[]).map(item=>[item.id,item]));
          const after=new Map((knowledge?.[name]||[]).map(item=>[item.id,item]));
          for(const id of new Set([...before.keys(),...after.keys()])){
            if(stable(before.get(id))===stable(after.get(id)))continue;
            const request=store.get(id);
            request.onsuccess=()=>{
              if(stable(request.result)!==stable(before.get(id))){queued=true;return;}
              if(after.has(id))store.put(after.get(id));else store.delete(id);
            };
          }
        }
        tx.oncomplete=()=>{db.close();resolve();};
        tx.onerror=()=>{db.close();reject(tx.error);};
      };
    });
  }
  async function apply(bundle,expected){
    active=true;
    try {
    for(const [part,key] of [['tasks',TASKS],['reflections',REFLECTIONS]]){
      const current=JSON.parse(localStorage.getItem(key)||'{}');
      if(stable(current)!==stable(expected[part])){queued=true;continue;}
      if(stable(current)!==stable(bundle[part]))originalSet.call(localStorage,key,JSON.stringify(bundle[part]));
    }
    await writeKnowledge(bundle.knowledge,expected.knowledge);
    } finally {active=false;}
    window.dispatchEvent(new Event('sync:updated'));
  }
  function mergeMap(local,remote,base){
    const result={};
    for(const key of new Set([...Object.keys(local||{}),...Object.keys(remote||{})])){
      const l=local?.[key],r=remote?.[key],b=base?.[key];
      if(stable(l)===stable(b)) {if(r!==undefined)result[key]=r;}
      else if(stable(r)===stable(b)) {if(l!==undefined)result[key]=l;}
      else if(l!==undefined)result[key]=l;
    }
    return result;
  }
  function mergeReflectionMap(local,remote,base){
    const result={};
    for(const date of new Set([...Object.keys(local||{}),...Object.keys(remote||{})])){
      const l=local?.[date],r=remote?.[date],b=base?.[date];
      if(stable(l)===stable(b)){if(r!==undefined)result[date]=r;}
      else if(stable(r)===stable(b)){if(l!==undefined)result[date]=l;}
      else if(b===undefined&&l&&r&&typeof l==='object'&&typeof r==='object'&&!Array.isArray(l)&&!Array.isArray(r))result[date]={...r,...l};
      else if(l!==undefined)result[date]=l;
    }
    return result;
  }
  function mergePlanValue(l,r,b,path=[],resolve=(p,l)=>l){
    if(b!==undefined&&(l===undefined)!==(r===undefined)&&resolve.review)return resolve([...path,'确认移除或保留'],l,r,b);
    if(stable(l)===stable(r))return l;
    const inspect=resolve.review&&l&&r&&typeof l==='object'&&typeof r==='object'&&
      ((!Array.isArray(l)&&!Array.isArray(r))||[l,r,b||[]].every(a=>Array.isArray(a)&&a.every(v=>v?.id!=null)));
    if(!inspect&&stable(l)===stable(b))return r;
    if(!inspect&&stable(r)===stable(b))return l;
    if(Array.isArray(l)&&Array.isArray(r)){
      const lists=[l,r,b||[]];
      if(lists.every(rows=>Array.isArray(rows)&&rows.every(item=>item&&['string','number'].includes(typeof item.id)))){
        const maps=lists.map(rows=>Object.fromEntries(rows.map(item=>[item.id,item])));
        return Object.values(mergePlanValue(...maps,path,resolve));
      }
    }else if(l&&r&&typeof l==='object'&&typeof r==='object'){
      const result={};
      for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
        const value=mergePlanValue(l[k],r[k],b?.[k],[...path,k],resolve);
        if(value!==undefined)result[k]=value;
      }
      return result;
    }
    return resolve(path,l,r,b);
  }
  function mergeBundle(local,remote,base,resolve){
    const result={};
    result.tasks=mergePlanValue(local.tasks||{},remote.tasks||{},base?.tasks||{},['待办与计划'],resolve);
    // A task moved on two offline devices may now occur under two date keys.
    const locations=data=>{
      const map=new Map();
      function walk(list,day,parent){for(const t of list||[]){if(t.id){const rows=map.get(t.id)||[];rows.push({list,t,day,parent});map.set(t.id,rows);}walk(t.children,day,t.id);}}
      for(const [day,record] of Object.entries(data||{}))if(/^\d{4}-\d\d-\d\d$/.test(day)){walk(record.work,day,'work');walk(record.life,day,'life');}
      return map;
    };
    // Clone before removing references so input snapshots remain available for comparison.
    const mergedLocations=locations(result.tasks);
    if([...mergedLocations.values()].some(rows=>rows.length>1)){
      result.tasks=JSON.parse(JSON.stringify(result.tasks));const left=locations(local.tasks),right=locations(remote.tasks);
      for(const [id,rows] of locations(result.tasks)){
        if(rows.length<2)continue;
        const l=left.get(id),r=right.get(id);
        if(l?.length>1||r?.length>1)throw Error('发现已有重复任务 ID，已停止同步，请导出备份核对。');
        const describe=x=>x&&({day:x.day,parent:x.parent,task:x.t});
        const a=describe(l?.[0]),b=describe(r?.[0]);
        const chosen=a&&b&&resolve?resolve(['任务迁移',id,'日期与上级'],a,b):a||b;
        const keep=rows.find(x=>x.day===chosen?.day&&x.parent===chosen.parent);
        if(!keep)throw Error('任务位置存在冲突，已暂停同步');
        keep.list[keep.list.indexOf(keep.t)]=JSON.parse(JSON.stringify(chosen.task));
        for(const item of rows)if(item!==keep)item.list.splice(item.list.indexOf(item.t),1);
      }
    }
    result.reflections=mergePlanValue(local.reflections||{},remote.reflections||{},base?.reflections||{},['手记与花园'],resolve);
    const topics=mergePlanValue(
      Object.fromEntries((local.knowledge?.topics||[]).map(item=>[item.id,item])),
      Object.fromEntries((remote.knowledge?.topics||[]).map(item=>[item.id,item])),
      Object.fromEntries((base?.knowledge?.topics||[]).map(item=>[item.id,item])),['知识流分类'],(p,l,r,b)=>p.at(-1)==='html'&&typeof b==='string'?l:(resolve?resolve(p,l,r,b):l)
    );
    // Keep a second readable copy when two devices edit the same note offline.
    const remoteTopics=new Map((remote.knowledge?.topics||[]).map(t=>[t.id,t]));
    const originalTopics=new Map((base?.knowledge?.topics||[]).map(t=>[t.id,t]));
    for(const note of local.knowledge?.topics||[]){
      const other=remoteTopics.get(note.id), original=originalTopics.get(note.id);
      if(!other || !original)continue;
      if(other.html!==note.html && other.html!==original.html && note.html!==original.html){
        let suffix=1,copyId=note.id+'-conflict-'+suffix;
        while(topics[copyId] && topics[copyId].html!==other.html)copyId=note.id+'-conflict-'+(++suffix);
        topics[copyId]={...other,id:copyId,name:(other.name||'未命名笔记')+'（另一设备的版本）'};
      }
    }
    const entries=mergePlanValue(
      Object.fromEntries((local.knowledge?.entries||[]).map((item,i)=>[item.id??'legacy-'+i,item])),
      Object.fromEntries((remote.knowledge?.entries||[]).map((item,i)=>[item.id??'legacy-'+i,item])),
      Object.fromEntries((base?.knowledge?.entries||[]).map((item,i)=>[item.id??'legacy-'+i,item])),['知识流条目'],resolve
    );
    result.knowledge={topics:Object.values(topics),entries:Object.values(entries)};
    return result;
  }
  function requireSupabase(){if(!SUPABASE_URL||!SUPABASE_GATEWAY_URL)throw new Error('Supabase 尚未配置，请按部署说明部署网关函数。');}
  async function apiRequest(path,{method='GET',body,session,prefer}={}){
    requireSupabase();
    const headers={'content-type':'application/json'};
    if(session?.access_token)headers.authorization='Bearer '+session.access_token;
    const response=await fetch(SUPABASE_GATEWAY_URL,{method:'POST',headers,body:JSON.stringify({path,method,body,prefer})});
    let data=null;try{data=await response.json();}catch{}
    if(!response.ok)throw new Error(data?.msg||data?.message||data?.error_description||data?.error||'Supabase 请求失败（'+response.status+'）');
    return data;
  }
  function saveSession(session){
    if(!session?.access_token||!session?.refresh_token||!session?.user?.id)throw new Error('Supabase 未返回登录会话；请关闭邮箱确认后重试。');
    const normalized={...session,expires_at:session.expires_at||Math.floor(Date.now()/1000)+Number(session.expires_in||3600)};
    localStorage.setItem(SESSION,JSON.stringify(normalized));
    return normalized;
  }
  async function activeSession(){
    const saved=safeJson(localStorage.getItem(SESSION));if(!saved.access_token)return null;
    if(Number(saved.expires_at||0)>Math.floor(Date.now()/1000)+60)return saved;
    if(!saved.refresh_token){localStorage.removeItem(SESSION);return null;}
    try{
      const next=await apiRequest('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:saved.refresh_token}});
      if(safeJson(localStorage.getItem(SESSION)).refresh_token!==saved.refresh_token)return null;return saveSession(next);
    }catch{throw Error("会话刷新失败，请检查网络或重新登录。");}
  }
  async function accountEmail(username){
    const normalized=username.normalize('NFKC').trim().toLowerCase();
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('daily-map-user:'+normalized));
    return 'u'+[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')+'@users.daily-map.invalid';
  }
  async function accountState(session){
    const rows=await apiRequest('/rest/v1/daily_map_sync?select=user_id,username,password_salt,sync_id,wrapped_key,encrypted_bundle,revision,updated_at&user_id=eq.'+encodeURIComponent(session.user.id),{session});
    return rows?.[0]||null;
  }
  async function createAccountState(session,row){
    return apiRequest('/rest/v1/daily_map_sync?on_conflict=user_id',{method:'POST',session,prefer:'resolution=merge-duplicates,return=representation',body:row});
  }
  async function requestRemote(id,options={}){
    const method=options.method||'GET',session=await activeSession();
    if(session){
      if(session.user.id!==localStorage.getItem(ACCOUNT_USER))throw Error('登录身份已变化');
      const row=await accountState(session);
      if(!row||row.sync_id!==id)throw Error('同步账号与密钥不一致，请重新登录。');
      if(method==='GET')return {status:200,body:{bundle:row?.encrypted_bundle||null,revision:Number(row?.revision||0)}};
      const input=JSON.parse(options.body||'{}');
      const saved=await apiRequest('/rest/v1/rpc/save_daily_map_bundle',{method:'POST',session,body:{p_bundle:input.bundle,p_expected_revision:Number(input.revision||0)}});
      if(saved?.length)return {status:200,body:{revision:saved[0].revision,updatedAt:saved[0].updated_at}};
      const current=await accountState(session);
      return {status:409,body:{revision:Number(current?.revision||0)}};
    }
    if(localStorage.getItem(ACCOUNT_USER))throw Error('账号登录已过期，请重新登录后同步。');
    if(method==='GET'){
      const rows=await apiRequest('/rest/v1/rpc/get_daily_map_legacy_sync',{method:'POST',body:{p_sync_id:id}});
      const row=rows?.[0];return {status:200,body:{bundle:row?.encrypted_bundle||null,revision:Number(row?.revision||0)}};
    }
    const input=JSON.parse(options.body||'{}');
    const saved=await apiRequest('/rest/v1/rpc/save_daily_map_legacy_sync',{method:'POST',body:{p_sync_id:id,p_bundle:input.bundle,p_expected_revision:Number(input.revision||0)}});
    if(saved?.length)return {status:200,body:{revision:saved[0].revision,updatedAt:saved[0].updated_at}};
    const rows=await apiRequest('/rest/v1/rpc/get_daily_map_legacy_sync',{method:'POST',body:{p_sync_id:id}});
    return {status:409,body:{revision:Number(rows?.[0]?.revision||0)}};
  }

  // Keep deletion decisions inside the encrypted packet, outside application records.
  function removedPaths(previous,next,path=[],out=[]){
    if(!previous||typeof previous!=='object'||stable(previous)===stable(next))return out;
    const indexed=value=>Array.isArray(value)&&value.every(v=>v?.id!=null);
    if(Array.isArray(previous)){
      if(!indexed(previous)||!indexed(next))return out;
      previous=Object.fromEntries(previous.map(v=>[v.id,v]));
      next=Object.fromEntries(next.map(v=>[v.id,v]));
    }
    for(const k of Object.keys(previous)){
      const location=[...path,k];
      if(!Object.hasOwn(next||{},k))out.push(location);
      else removedPaths(previous[k],next[k],location,out);
    }
    return out;
  }
  function valueAt(record,path){
    return path.reduce((v,k)=>Array.isArray(v)?v.find(x=>String(x?.id)===k):v?.[k],record);
  }
  async function syncNow(retries=2){
    if(navigator.locks)return navigator.locks.request('flowlist-sync-v2',()=>runSync(retries));
    return runSync(retries);
  }
  async function runSync(retries){
    if(busy){queued=true;return {ok:false,message:'同步正在进行，请稍后查看页面顶部状态。'};}
    const hex=localStorage.getItem(KEY);if(!hex)return {ok:false,message:'尚未设置个人同步口令。'};
    busy=true;status('云端同步中…');
    try{
      const id=await identify(hex);
      if(!localStorage.getItem('flow-base-id')&&Number(localStorage.getItem(REV))>0&&localStorage.getItem(BASE)&&localStorage.getItem('flow-trusted')==='1')localStorage.setItem('flow-base-id',id);
      for(let attempt=0;;attempt++){
        const revision=localStorage.getItem('flow-base-id')===id?Number(localStorage.getItem(REV)||0):0;
        const base=revision>0&&localStorage.getItem('flow-base-id')===id?JSON.parse(localStorage.getItem(BASE)||'{}'):{};
        const remoteData=(await requestRemote(id)).body;
        const remote=remoteData.bundle?await decode(remoteData.bundle,hex):null;
        const removed=remote?.removed||[];
        if(remote)delete remote.removed;
        const local=await collect();
        validate(local);
        if(localStorage.getItem(KEY)!==hex)throw new Error('同步身份已切换。');
        if(remoteData.revision<revision||(!remote&&revision>0))throw Error('云端版本异常，保留本机数据');
        if(remote)validate(remote);
        const issues=[];
        if(stable(local)!==stable(remote)){
          await snapshot(local,'同步前本机');
          if(remote)await snapshot(remote,'同步前云端');
        }
        const resolve=(path,l,r)=>{
          const key=JSON.stringify([id,path,l,r]);
          if(decisions.has(key))return decisions.get(key)==='cloud'?r:l;
          issues.push({key,path,local:l,cloud:r});return r;
        };
        if(!base.tasks&&remote&&stable(local)!==stable(remote)&&hasRecords(local)){
          const approval=JSON.stringify([id,'首次比较',local,remote]);
          if(!decisions.has(approval)){
            showConflicts([{key:approval,path:['缺少共同版本，展开比较'],local,cloud:remote,review:true}]);
            throw Error('同步暂停，请核对首次合并');
          }
        }
        resolve.review=true;
        const merged=remote?mergeBundle(local,remote,base,resolve):local;
        const retained=[];
        for(const path of removed){
          const item=valueAt(merged,path);
          if(item===undefined){retained.push(path);continue;}
          const key=JSON.stringify([id,'restore',path,item]);
          if(!decisions.has(key))issues.push({key,path:['已删除记录再次出现，确认恢复或取消同步',...path],local:item,review:true});
        }
        if(issues.length){showConflicts(issues);throw Error('同步已暂停：请打开「同步」核对 '+issues.length+' 处差异。');}
        let savedRevision=remoteData.revision||0;
        if(!remote||stable(merged)!==stable(remote)){
          if(stable(await collect())!==stable(local)){queued=true;throw Error('重新比较本机修改');}
          const removals=removedPaths(remote,merged);
          const bundle=await encode({...merged,removed:[...retained,...removals]},hex);
          if(localStorage.getItem(KEY)!==hex)throw new Error('同步身份已切换。');
          const saved=await requestRemote(id,{method:'PUT',body:JSON.stringify({bundle,revision:savedRevision})});
          if(saved.status===409){
            if(attempt<retries)continue;
            throw new Error('其他设备也在保存，本机更改将于下次同步重试。');
          }
          savedRevision=saved.body.revision;
        }
        if(localStorage.getItem(KEY)!==hex)throw new Error('同步身份已切换。');
        const current=await collect();
        if(stable(current)!==stable(local)){
          // Only advance to an acknowledged local snapshot. Incoming changes still need comparison.
          if(stable(merged)===stable(local)){
            localStorage.setItem(BASE,JSON.stringify(local));
            localStorage.setItem('flow-base-id',id);
            localStorage.setItem(REV,String(savedRevision));
          }
          queued=true;throw Error('同步期间有新编辑，正在重新比较');
        }
        const next=merged;
        for(const name of ['topics','entries'])next.knowledge[name].sort((a,b)=>indexedDB.cmp(a.id,b.id));
        if(stable(next)!==stable(current))await apply(next,current);
        if(localStorage.getItem(KEY)!==hex)throw Error('会话已变更');
        if(queued||stable(await collect())!==stable(merged)){queue();throw Error('本机仍有待同步内容');}
        localStorage.setItem(BASE,JSON.stringify(merged));localStorage.setItem('flow-base-id',id);
        localStorage.setItem(REV,String(savedRevision));localStorage.setItem('flow-last',new Date().toISOString());
        const parts=[
          ['每日待办与日程',v=>Object.fromEntries(Object.entries(v?.tasks||{}).filter(([k])=>k!=='@plans-v2'))],
          ['计划中心',v=>v?.tasks?.['@plans-v2']],['手记与内在花园',v=>v?.reflections],['知识流',v=>v?.knowledge]
        ];
        const direction=(from,to)=>parts.filter(([,get])=>stable(get(from))!==stable(get(to))).map(([name])=>name).join('、')||'无变更';
        syncReport.textContent='最近同步　上传：'+direction(remote,merged)+'；接收：'+direction(local,merged);
        break;
      }
      decisions.clear();showConflicts([]);const done='云端已同步 '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
      status(done);return {ok:true,message:done};
    }catch(error){const reason=error.message||'同步失败，请检查网络。';status('云端待重试 · '+reason);return {ok:false,message:reason};}
    finally{busy=false;if(queued){queued=false;queue();}report();}
  }
  function queue(){if(!localStorage.getItem(KEY))return;clearTimeout(timer);timer=setTimeout(()=>syncNow(),900);}
  const dialog=document.createElement('dialog');dialog.className='sync-dialog';
  dialog.innerHTML=`<form method="dialog"><button type="button" class="sync-close" aria-label="关闭">×</button><h2>跨设备同步</h2><p class="sync-intro">建议先在已有同步数据的设备注册，系统会关联原口令；其他设备登录同一账号即可自动同步。数据仍在设备端加密后同步。</p><section class="account-pane"><div class="account-auth"><label>账号名（可用昵称）<input class="account-username" maxlength="32" autocomplete="username" autocapitalize="off" placeholder="2–32 个中英文、数字或 _ -"></label><label>密码<input class="account-password" type="password" minlength="6" maxlength="128" autocomplete="current-password" placeholder="至少 6 位"></label><div class="account-actions"><button type="button" class="account-login">登录并同步</button><button type="button" class="account-register">注册账号</button></div><p class="account-hint">密码由 Supabase 验证；忘记密码且没有可用的恢复方式时无法解锁加密数据，请妥善保管。</p><details class="legacy-migration"><summary>导入旧网站的账号与历史数据</summary><p>选择单独保存的旧站迁移备份文件，并输入旧网站账号和密码。文件仅在此设备读取，密码不会写入文件。</p><label>旧站迁移备份<input class="migration-file" type="file" accept="application/json,.json"></label><p class="migration-status" role="status"></p></details></div><div class="account-current" hidden><p class="account-status" role="status"></p><button type="button" class="account-sync-now">立即同步</button><button type="button" class="account-logout">退出账号</button></div></section><details class="legacy-sync"><summary>使用旧的个人同步口令</summary><section class="sync-current" hidden><label>个人同步口令<input class="sync-code" readonly></label><button type="button" class="copy-code">复制口令</button><p>可将旧口令迁移到网页账号。</p><button type="button" class="sync-now">立即同步</button><button type="button" class="restore-code" hidden>恢复上一个口令</button></section><section class="sync-start"><button type="button" class="create-code">生成个人口令</button><p>已有个人口令？粘贴后连接此设备。</p><label>已有个人口令<input class="sync-input" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="粘贴 64 位口令"></label><button type="button" class="join-code">连接此设备</button></section><section class="sync-switch" hidden><p>粘贴另一台设备的原口令，恢复同一组同步。</p><label>另一台设备的个人口令<input class="switch-input" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="长按此处粘贴 64 位口令"></label><button type="button" class="join-code">连接此设备</button></section></details><p class="sync-message" role="status"></p></form>`
  document.body.append(dialog);
  const current=dialog.querySelector('.sync-current'),start=dialog.querySelector('.sync-start'),switchPane=dialog.querySelector('.sync-switch'),message=dialog.querySelector('.sync-message');
  const ACCOUNT_USER='daily-map-account-user-v1',accountAuth=dialog.querySelector('.account-auth'),accountCurrent=dialog.querySelector('.account-current'),accountStatus=dialog.querySelector('.account-status'),accountName=dialog.querySelector('.account-username'),accountPassword=dialog.querySelector('.account-password'),legacyPane=dialog.querySelector('.legacy-sync'),migrationFile=dialog.querySelector('.migration-file'),migrationStatus=dialog.querySelector('.migration-status');
  const scope=document.createElement('details'),scopeTitle=document.createElement('summary');
  scopeTitle.textContent='查看同步范围与方向';scope.open=true;scope.append(scopeTitle);
  for(const text of ['同一账号的设备通过 Supabase 双向同步已保存的数据。','每日待办和计划看板共用任务；年度与月度目标、人生板块、习惯和打卡记录也参与同步。','手记参与同步；在花园隐私设置中开启后，也同步该账号的花园测评、实验及说明书；知识流同步已保存的分类、正文、图片和表格。','编辑器未保存的草稿、当前页面、展开状态和本机显示偏好留在设备上。']){const p=document.createElement('p');p.textContent=text;scope.append(p);}
  const syncReport=document.createElement('p');scope.append(syncReport);
  const issuesPane=document.createElement('section');
  dialog.querySelector('.sync-intro').after(scope,issuesPane);
  const hasRecords=b=>Object.keys(b.tasks).length||Object.keys(b.reflections).length||b.knowledge.topics.length||b.knowledge.entries.length;
  function validate(b){
    if(!b||![b.tasks,b.reflections].every(x=>x&&typeof x==='object'&&!Array.isArray(x))||
       ![b.knowledge?.topics,b.knowledge?.entries].every(a=>Array.isArray(a)&&a.every(x=>x&&x.id!=null)))throw Error('数据结构不完整，已停止写入');
    JSON.stringify(b,(k,v)=>{if(['__proto__','prototype','constructor'].includes(k))throw Error('非法字段');return v;});
  }
  function historyStore(write,run){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('flow-history-v25'+(window.flowSpace||''),1);
      req.onupgradeneeded=()=>req.result.createObjectStore('copies',{autoIncrement:true});
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('copies',write?'readwrite':'readonly');
        const store=tx.objectStore('copies'),result=run(store);
        tx.oncomplete=()=>{db.close();resolve(result?.result);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
  }
  async function snapshot(data,label){
    validate(data);
    if(!hasRecords(data))return;
    await historyStore(true,store=>{
      const keys=store.getAllKeys();
      keys.onsuccess=()=>{
        const ids=keys.result;
        const add=()=>{store.add({data,label,date:new Date().toISOString()});for(const id of ids.slice(0,-9))store.delete(id);};
        if(!ids.length)return add();
        const recent=store.getAll(IDBKeyRange.lowerBound(ids[Math.max(0,ids.length-2)]));
        recent.onsuccess=()=>{if(!recent.result.some(x=>stable(x.data)===stable(data)))add();};
      };
    });
  }
  const management=document.createElement('details');
  management.innerHTML='<summary>账号与数据管理</summary><p></p><button type="button">导出全部个人数据</button> <button type="button">历史备份</button><label>导入备份 JSON<input type="file" accept=".json"></label><section></section>';
  scope.after(management);
  const info=management.querySelector('p'),preview=management.querySelector('section');
  function action(parent,label,fn){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.onclick=()=>Promise.resolve().then(fn).catch(e=>info.textContent=e.message);parent.append(b);
  }
  function differences(a,b){
    const changes=[];
    function visit(x,y,path){
      if(stable(x)===stable(y))return;
      if(x&&y&&typeof x==='object'&&typeof y==='object'&&!Array.isArray(x)&&!Array.isArray(y)&&path.length<3){
        for(const k of new Set([...Object.keys(x),...Object.keys(y)]))visit(x[k],y[k],[...path,k]);
      }else changes.push({path,x,y});
    }
    visit(a,b,[]);return changes;
  }
  async function report(){
    try{
      const count=differences({tasks:{},reflections:{},knowledge:{topics:[],entries:[]},...safeJson(localStorage.getItem(BASE))},await collect()).length;
      info.textContent=(syncReport.dataset.state||'等待同步')+' · 本机已读取 · 与基准不同 '+count+' 项 · 上次同步 '+(localStorage.getItem('flow-last')||'暂无记录');
    }catch{info.textContent='本机读取失败，暂缓同步';}
  }
  management.ontoggle=()=>{if(management.open)report();};
  function gardenKey(){return 'inner-garden-v1:'+(localStorage.getItem(ACCOUNT_USER)||localStorage.getItem(KEY)||'local');}
  async function fullData(){
    const data=await collect(),garden=localStorage.getItem(gardenKey());
    if(garden)data.privateGarden=JSON.parse(garden);
    return data;
  }
  const [download,historyButton]=management.querySelectorAll('button');
  download.onclick=async()=>{try{exportBackup({...await fullData(),exportedAt:new Date().toISOString()});}catch(e){info.textContent=e.message;}};
  historyButton.onclick=async()=>{
    preview.replaceChildren();
    const rows=await historyStore(false,s=>s.getAll());
    if(!rows.length)preview.textContent='暂无快照';
    for(const row of rows.reverse())action(preview,row.date+' '+row.label,()=>compare(row.data,row.date));
  };
  const file=management.querySelector('input');
  file.onchange=async()=>{
    try{const f=file.files[0];if(f)await compare(JSON.parse(await f.text()),f.name);}
    catch(e){info.textContent=e.message;}
    finally{file.value='';}
  };
  async function compare(input,date){
    validate(input);
    const before=await fullData(),picked=[];
    const incoming={tasks:input.tasks,reflections:input.reflections,knowledge:input.knowledge};
    if(input.privateGarden)incoming.privateGarden=input.privateGarden;
    const rows=differences(before,incoming).filter(c=>c.y!==undefined);
    preview.replaceChildren(document.createTextNode((input.exportedAt||date)+' · '+rows.length+' 项可恢复差异'));
    for(const row of rows){
      const d=document.createElement('details'),title=document.createElement('summary'),check=document.createElement('input'),text=document.createElement('pre');
      check.type='checkbox';title.append(check,row.path.join(' / '));row.check=check;
      text.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';text.textContent=JSON.stringify({本机:row.x,备份:row.y},null,2);
      d.append(title,text);preview.append(d);
    }
    if(rows.length)action(preview,'恢复勾选内容',async()=>{
      picked.length=0;if(busy||stable(before)!==stable(await fullData()))throw Error('数据已更新，请重新比较');
      const next=structuredClone(before);
      for(const {path,y,check} of rows){
        if(!check.checked)continue;
        const parent=path.slice(0,-1).reduce((o,k)=>o[k],next),key=path.at(-1);
        parent[key]=mergePlanValue(parent[key],y,undefined,path,(p,l,r)=>confirm(p.join('/')+' 有差异，采用备份值？取消保留本机。')?r:l);
        picked.push(path);
      }
      if(!picked.length||!confirm('恢复所选内容？将先保留本机快照。'))return;
      await snapshot(before,'恢复前');
      if(busy||stable(before)!==stable(await fullData()))throw Error('数据已更新，请重新比较');
      await apply(next,before);
      if(next.privateGarden)localStorage.setItem(gardenKey(),JSON.stringify(next.privateGarden));
      if(stable(await fullData())!==stable(next))throw Error('写入后存在差异，请核对历史快照');
      location.reload();
    });
  }
  function exportBackup(bundle){
    const url=URL.createObjectURL(new Blob([JSON.stringify(bundle)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='FlowList-登录前本机备份-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function showConflicts(issues){
    issuesPane.replaceChildren();
    for(const issue of issues){
      const block=document.createElement('details'),name=document.createElement('summary');name.textContent=issue.path.join(' / ');block.append(name);
      for(const [label,side,value] of issue.review?[['确认合并，继续核对冲突','merge',{本机:issue.local,云端:issue.cloud}]]:[['保留本机','local',issue.local],['保留云端','cloud',issue.cloud]]){
        const preview=document.createElement('pre');preview.style.whiteSpace='pre-wrap';preview.style.overflowWrap='anywhere';preview.textContent=JSON.stringify(value,null,2)??'（已删除）';
        const choose=document.createElement('button');choose.type='button';choose.textContent=label;choose.onclick=()=>{decisions.set(issue.key,side);block.remove();if(!issuesPane.childElementCount)syncNow();};block.append(preview,choose);
      }
      issuesPane.append(block);
    }
  }
  let legacyMigration=null;
  migrationFile.onchange=async()=>{legacyMigration=null;const file=migrationFile.files?.[0];if(!file){migrationStatus.textContent='';return;}try{const record=JSON.parse(await file.text());if(record?.format!=='daily-map-account-migration-v1'||!record?.username||!record?.password_salt||!record?.sync_id||!record?.wrapped_key)throw new Error('备份文件格式不正确。');if(!/^[a-f0-9]{64}$/.test(record.sync_id)||!record.wrapped_key.iv||!record.wrapped_key.data)throw new Error('备份文件缺少有效的加密密钥数据。');legacyMigration=record;migrationStatus.textContent='已读取 '+file.name+'。注册时会在本机解锁并迁移旧数据。';}catch(error){migrationStatus.textContent=error.message||'无法读取迁移文件。';}};
  function showCurrent(){
    const key=localStorage.getItem(KEY);current.hidden=!key;start.hidden=!!key;
    if(key)dialog.querySelector('.sync-code').value=key;
    dialog.querySelector('.restore-code').hidden=!localStorage.getItem(PREV);
    switchPane.hidden=!key;
  }
  async function deriveWrapKey(password,salt){
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt:bytesFromHex(salt),iterations:100000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function wrapSyncKey(syncKey,password,salt){
    const wrapping=await deriveWrapKey(password,salt),iv=crypto.getRandomValues(new Uint8Array(12));
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},wrapping,bytesFromHex(syncKey));
    return {iv:[...iv].map(x=>x.toString(16).padStart(2,'0')).join(''),data:[...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,'0')).join('')};
  }
  async function unwrapSyncKey(packet,password,salt){
    const wrapping=await deriveWrapKey(password,salt);
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytesFromHex(packet.iv)},wrapping,bytesFromHex(packet.data));
    return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  function setAccountView(user){
    const expired=!user&&!!localStorage.getItem(ACCOUNT_USER);
    accountAuth.hidden=!!user;accountCurrent.hidden=!user&&!expired;legacyPane.hidden=!!user||expired;
    dialog.querySelector('.account-register').hidden=expired;
    if(expired)accountStatus.textContent='会话待重新验证，请用原账号登录或退出本机';
    if(user){if(localStorage.getItem(ACCOUNT_USER)!==user.id)return;accountStatus.textContent='已登录：'+user.username+(localStorage.getItem(KEY)?' · 同步已连接':' · 请重新登录以解锁同步');}
  }
  async function refreshAccount(){
    try{
      const session=await activeSession();if(!session){setAccountView(null);return null;}
      const user={id:session.user.id,username:session.user.user_metadata?.username||session.user.email||'账号'};
      setAccountView(user);return user;
    }catch{setAccountView(null);return null;}
  }

  function randomSyncKey(){return [...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');}
  async function hasLocalContent(){
    const tasks=safeJson(localStorage.getItem(TASKS));
    if(Object.values(tasks).some(day=>(day?.work||[]).length||(day?.life||[]).length))return true;
    const notes=safeJson(localStorage.getItem(REFLECTIONS));
    if(Object.values(notes).some(day=>day&&(day.journal||day.focus||(day.practices||[]).some(item=>Object.values(item||{}).some(Boolean)))))return true;
    try{const knowledge=await readTopics();return knowledge.topics.length>0||knowledge.entries.length>0;}catch{return false;}
  }
  async function authRequest(path,payload,session){
    return apiRequest(path,{method:'POST',body:payload,session});
  }
  function validateUsername(username){
    return [...username].length>=2&&[...username].length<=32&&/^[\p{L}\p{N}_-]+$/u.test(username);
  }
  async function registerAccount(){
    const username=accountName.value.trim(),password=accountPassword.value;
    if(!username||!password){message.textContent='请填写账号名和密码。';return;}
    if(!validateUsername(username)){message.textContent='账号名需为 2–32 个中英文字符、数字、下划线或连字符。';return;}
    if([...password].length<6){message.textContent='密码至少需要 6 位。';return;}
    const oldKey=localStorage.getItem(KEY);let syncKey=oldKey;
    if(legacyMigration){
      if(username.normalize('NFKC').trim().toLowerCase()!==String(legacyMigration.username).normalize('NFKC').trim().toLowerCase()){message.textContent='账号名与旧站迁移备份不匹配。';return;}
      try{syncKey=await unwrapSyncKey(legacyMigration.wrapped_key,password,legacyMigration.password_salt);if(await identify(syncKey)!==legacyMigration.sync_id)throw new Error('密码无法解锁此备份；请核对旧站账号密码。');}
      catch(error){message.textContent=error.message||'无法解锁旧站备份。';return;}
      if(oldKey&&oldKey!==syncKey&&!confirm('将改用旧网站账号中的同步数据。本机已有内容会与旧记录合并。继续吗？'))return;
    }else if(oldKey){message.textContent='正在确认本机数据已同步…';const result=await syncNow();if(!result.ok){message.textContent='当前口令还未同步成功，请先修复同步后再注册。'+result.message;return;}}
    else syncKey=randomSyncKey();
    try{
      requireSupabase();message.textContent='正在创建 Supabase 账号…';
      const email=await accountEmail(username);
      const result=await authRequest('/auth/v1/signup',{email,password,data:{username}});
      const session=result;
      const salt=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
      const wrappedKey=legacyMigration?legacyMigration.wrapped_key:await wrapSyncKey(syncKey,password,salt),accountSalt=legacyMigration?legacyMigration.password_salt:salt,syncId=legacyMigration?legacyMigration.sync_id:await identify(syncKey);
      const imported=legacyMigration;
      await createAccountState(session,{user_id:session.user.id,username:imported?.username||username,password_salt:accountSalt,sync_id:syncId,wrapped_key:wrappedKey,encrypted_bundle:imported?.encrypted_bundle||null,revision:Number(imported?.revision||0),updated_at:imported?.updated_at||new Date().toISOString()});
      saveSession(result);
      legacyMigration=null;migrationFile.value='';migrationStatus.textContent='';
      if(!oldKey||oldKey!==syncKey)localStorage.removeItem('flow-base-id');
      localStorage.setItem(KEY,syncKey);localStorage.setItem(ACCOUNT_USER,session.user.id);accountPassword.value='';
      sessionStorage.setItem('flow-login','1');location.reload();
    }catch(error){message.textContent=error.message||'注册失败，请检查 Supabase 配置。';}
  }
  async function loginAccount(){
    const username=accountName.value.trim(),password=accountPassword.value;
    if(!username||!password){message.textContent='请填写账号名和密码。';return;}
    if(!validateUsername(username)){message.textContent='账号名格式不正确。';return;}
    if([...password].length<6){message.textContent='密码至少需要 6 位。';return;}
    try{
      requireSupabase();message.textContent='正在登录…';
      const email=await accountEmail(username);
      const result=await authRequest('/auth/v1/token?grant_type=password',{email,password});
      const session=result,row=await accountState(session);
      if(!row)throw new Error('账号已登录，但同步资料尚未初始化。请从已有数据设备导入一次历史备份。');
      let wrappedKey=row.wrapped_key;
      if(typeof wrappedKey==='string')wrappedKey=JSON.parse(wrappedKey);
      const syncKey=await unwrapSyncKey(wrappedKey,password,row.password_salt);
      if(await identify(syncKey)!==row.sync_id)throw new Error('账号同步密钥校验失败，请检查账号密码或历史备份。');
      const oldKey=localStorage.getItem(KEY);
      if(busy)throw Error('当前同步正在进行，请稍后重新登录。');
      if(localStorage.getItem(ACCOUNT_USER)&&localStorage.getItem(ACCOUNT_USER)!==session.user.id)throw Error('请先退出当前账号。');
      if(!localStorage.getItem('flowlist-original-owner')){
        const local=await collect();
        await snapshot(local,'首次登录前');
        if(oldKey!==syncKey&&hasRecords(local)&&!confirm('确认本机原有数据属于此账号？确认后将比较差异。取消可先导出。'))return;
        localStorage.setItem('flowlist-original-owner',session.user.id);
      }
      saveSession(result);
      localStorage.setItem(KEY,syncKey);localStorage.setItem(ACCOUNT_USER,session.user.id);accountPassword.value='';
      sessionStorage.setItem('flow-login','1');location.reload();
    }catch(error){message.textContent=error.message||'登录失败，请检查网络后重试。';}
  }
  async function logoutAccount(){
    if(busy){message.textContent='正在同步，请稍后退出';return;}
    clearTimeout(timer);
    for(const name of [KEY,ACCOUNT_USER,SESSION])localStorage.removeItem(name);
    location.reload();
  }

  button.onclick=()=>{report();showCurrent();dialog.showModal();refreshAccount();};
  dialog.querySelector('.account-register').onclick=registerAccount;
  dialog.querySelector('.account-login').onclick=loginAccount;
  dialog.querySelector('.account-sync-now').onclick=async()=>{message.textContent='正在同步…';const result=await syncNow();message.textContent=result.ok?'同步完成。':'同步失败：'+result.message;};
  dialog.querySelector('.account-logout').onclick=logoutAccount;
  accountPassword.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();loginAccount();}};
  dialog.querySelector('.sync-close').onclick=()=>dialog.close();
  dialog.querySelector('.restore-code').onclick=async()=>{
    const previous=localStorage.getItem(PREV);if(!previous)return;
    localStorage.setItem(KEY,previous);localStorage.removeItem(PREV);localStorage.removeItem(REV);localStorage.removeItem(BASE);showCurrent();
    message.textContent='正在恢复上一个口令…';const result=await syncNow();message.textContent=result.ok?'已恢复上一个口令并完成同步。':'口令已恢复，但同步失败：'+result.message;
  };
  dialog.querySelector('.create-code').onclick=async()=>{
    const code=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');
    const previous=localStorage.getItem(KEY);if(previous)localStorage.setItem(PREV,previous);
    localStorage.removeItem(REV);localStorage.removeItem(BASE);
    localStorage.setItem(KEY,code);window.dispatchEvent(new Event('sync:identity-changed'));showCurrent();message.textContent='已生成口令，复制到手机或电脑后，在另一台设备选择“连接此设备”。';
    const result=await syncNow();message.textContent=result.ok?'新口令已生成并同步。请在其他设备连接此口令。':'口令已生成，但同步失败：'+result.message;
  };
  async function joinCode(input){
    const code=input.value.replace(/[\s\u200B-\u200D\uFEFF]/g,'').toLowerCase();
    if(!/^[a-f0-9]{64}$/.test(code)){message.textContent='请输入完整的 64 位口令。';input.focus();return;}
    const old=localStorage.getItem(KEY);
    if(old&&old!==code&&!confirm('此设备将切换到输入的口令。本机现有待办、手记和知识流会保留，并与该口令下的数据合并；同一字段发生冲突时需要选择保留的版本。继续吗？'))return;
    if(old!==code){localStorage.removeItem(REV);localStorage.removeItem(BASE);}
    localStorage.setItem(KEY,code);window.dispatchEvent(new Event('sync:identity-changed'));showCurrent();
    message.textContent='正在连接此口令的同步数据…';
    const result=await syncNow();
    message.textContent=result.ok?'已连接并完成同步。页面顶部也会显示同步状态。':'连接失败：'+result.message;
  }
  dialog.querySelectorAll('.join-code').forEach(join=>join.onclick=()=>{
    const input=switchPane.hidden?dialog.querySelector('.sync-input'):dialog.querySelector('.switch-input');
    joinCode(input);
  });
  for(const input of dialog.querySelectorAll('.sync-input,.switch-input'))input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();joinCode(input);}};
  dialog.querySelector('.sync-now').onclick=async()=>{message.textContent='正在同步…';const result=await syncNow();message.textContent=result.ok?'同步完成。':'同步失败：'+result.message;};
  dialog.querySelector('.copy-code').onclick=async()=>{
    const input=dialog.querySelector('.sync-code');
    input.focus();input.select();input.setSelectionRange(0,input.value.length);
    try{
      if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(input.value);
      else if(!document.execCommand('copy'))throw new Error('copy unavailable');
      message.textContent='口令已复制。若手机无法粘贴，请长按口令框并选择“全选/复制”。';
    }catch{
      input.focus();input.select();input.setSelectionRange(0,input.value.length);
      message.textContent='已选中完整口令。请长按口令框复制，再到另一台设备长按输入框粘贴。';
    }
  };
  dialog.querySelector('.sync-code').onclick=e=>{e.currentTarget.focus();e.currentTarget.select();e.currentTarget.setSelectionRange(0,e.currentTarget.value.length);};
  dialog.addEventListener('close',()=>{if(localStorage.getItem(KEY))syncNow();});
  window.addEventListener('app:datachange',queue);
  const storageSet=function(key,value){originalSet.call(this,key,value);if(this===localStorage&&[TASKS,REFLECTIONS].includes(key)&&!active)queue();};
  Storage.prototype.setItem=storageSet;
  window.addEventListener('storage',e=>{if([TASKS,REFLECTIONS].includes(e.key))syncNow();});
  window.addEventListener('online',queue);window.addEventListener('focus',queue);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow();});
  setInterval(()=>{if(!document.hidden)syncNow();},45000);
  showCurrent();
  if(sessionStorage.getItem('flow-login')){sessionStorage.removeItem('flow-login');button.click();message.textContent='已登录。请核对数据后点击立即同步。';}
  else if(localStorage.getItem(KEY))syncNow();
})();
