(()=>{
  const button=document.getElementById('sync-open');
  if(!button)return;
  const KEY='daily-map-sync-key-v1',REV='daily-map-sync-revision-v1',BASE='daily-map-sync-base-v1',PREV='daily-map-sync-previous-key-v1';
  const SESSION='daily-map-supabase-session-v1';
  const SUPABASE=window.SUPABASE_CONFIG||{};
  const SUPABASE_URL=String(SUPABASE.url||'').replace(/\/$/,'');
  const SUPABASE_GATEWAY_URL=String(SUPABASE.gatewayUrl||'');
  const TASKS='daily-task-map-v1',REFLECTIONS='daily-task-map-reflections-v1',DB_NAME='daily-map-knowledge';
  const originalSet=Storage.prototype.setItem;
  let active=false,busy=false,queued=false,timer;
  const status=text=>{const node=document.getElementById('status');if(node)node.textContent=text;};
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
      tasks:safeJson(localStorage.getItem(TASKS)),
      reflections:safeJson(localStorage.getItem(REFLECTIONS)),
      knowledge:await readTopics()
    };
  }
  async function writeKnowledge(knowledge){
    await new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB_NAME,2);
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction(['topics','entries'],'readwrite');
        for(const name of ['topics','entries']){
          const store=tx.objectStore(name);store.clear();
          for(const item of knowledge?.[name]||[])store.put(item);
        }
        tx.oncomplete=()=>{db.close();resolve();};
        tx.onerror=()=>{db.close();reject(tx.error);};
      };
    });
  }
  async function apply(bundle){
    active=true;
    try {
    if(bundle.tasks)originalSet.call(localStorage,TASKS,JSON.stringify(bundle.tasks));
    if(bundle.reflections)originalSet.call(localStorage,REFLECTIONS,JSON.stringify(bundle.reflections));
    await writeKnowledge(bundle.knowledge||{topics:[],entries:[]});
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
  function mergePlanValue(l,r,b){
    if(stable(l)===stable(b))return r;
    if(stable(r)===stable(b)||stable(l)===stable(r))return l;
    if(Array.isArray(l)&&Array.isArray(r)){
      const lists=[l,r,b||[]];
      if(lists.every(rows=>Array.isArray(rows)&&rows.every(item=>item&&typeof item.id==='string'))){
        const maps=lists.map(rows=>Object.fromEntries(rows.map(item=>[item.id,item])));
        return Object.values(mergePlanValue(...maps));
      }
    }else if(l&&r&&typeof l==='object'&&typeof r==='object'){
      const result={};
      for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
        const value=mergePlanValue(l[k],r[k],b?.[k]);
        if(value!==undefined)result[k]=value;
      }
      return result;
    }
    return l;
  }
  function mergeBundle(local,remote,base){
    const result={};
    result.tasks=mergePlanValue(local.tasks||{},remote.tasks||{},base?.tasks||{});
    result.reflections=mergeReflectionMap(local.reflections,remote.reflections,base?.reflections);
    const topics=mergeMap(
      Object.fromEntries((local.knowledge?.topics||[]).map(item=>[item.id,item])),
      Object.fromEntries((remote.knowledge?.topics||[]).map(item=>[item.id,item])),
      Object.fromEntries((base?.knowledge?.topics||[]).map(item=>[item.id,item]))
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
    const entries=mergeMap(
      Object.fromEntries((local.knowledge?.entries||[]).map((item,i)=>[item.id??'legacy-'+i,item])),
      Object.fromEntries((remote.knowledge?.entries||[]).map((item,i)=>[item.id??'legacy-'+i,item])),
      Object.fromEntries((base?.knowledge?.entries||[]).map((item,i)=>[item.id??'legacy-'+i,item]))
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
      return saveSession(next);
    }catch{localStorage.removeItem(SESSION);return null;}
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
      const row=await accountState(session);
      if(method==='GET')return {status:200,body:{bundle:row?.encrypted_bundle||null,revision:Number(row?.revision||0)}};
      const input=JSON.parse(options.body||'{}');
      const saved=await apiRequest('/rest/v1/rpc/save_daily_map_bundle',{method:'POST',session,body:{p_bundle:input.bundle,p_expected_revision:Number(input.revision||0)}});
      if(saved?.length)return {status:200,body:{revision:saved[0].revision,updatedAt:saved[0].updated_at}};
      const current=await accountState(session);
      return {status:409,body:{revision:Number(current?.revision||0)}};
    }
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

  async function syncNow(retries=2){
    if(busy){queued=true;return {ok:false,message:'同步正在进行，请稍后查看页面顶部状态。'};}
    const hex=localStorage.getItem(KEY);if(!hex)return {ok:false,message:'尚未设置个人同步口令。'};
    busy=true;
    try{
      const id=await identify(hex);
      for(let attempt=0;;attempt++){
        const base=safeJson(localStorage.getItem(BASE)),revision=Number(localStorage.getItem(REV)||0);
        const remoteData=(await requestRemote(id)).body;
        const remote=remoteData.bundle?await decode(remoteData.bundle,hex):null;
        const local=await collect();
        if(localStorage.getItem(KEY)!==hex)throw new Error('同步身份已切换。');
        const merged=remote&&remoteData.revision>revision?mergeBundle(local,remote,base):local;
        let savedRevision=remoteData.revision||0;
        if(!remote||stable(merged)!==stable(remote)){
          const bundle=await encode(merged,hex);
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
        const next=stable(current)===stable(local)?merged:mergeBundle(current,merged,local);
        if(stable(next)!==stable(current))await apply(next);
        if(stable(next)!==stable(merged))queued=true;
        localStorage.setItem(BASE,JSON.stringify(merged));
        localStorage.setItem(REV,String(savedRevision));
        break;
      }
      const done='已同步 '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
      status(done);return {ok:true,message:done};
    }catch(error){const reason=error.message||'同步失败，请检查网络。';status(reason);return {ok:false,message:reason};}
    finally{busy=false;if(queued){queued=false;syncNow();}}
  }
  function queue(){if(!localStorage.getItem(KEY))return;clearTimeout(timer);timer=setTimeout(()=>syncNow(),900);}
  const dialog=document.createElement('dialog');dialog.className='sync-dialog';
  dialog.innerHTML=`<form method="dialog"><button type="button" class="sync-close" aria-label="关闭">×</button><h2>跨设备同步</h2><p class="sync-intro">建议先在已有同步数据的设备注册，系统会关联原口令；其他设备登录同一账号即可自动同步。数据仍在设备端加密后同步。</p><section class="account-pane"><div class="account-auth"><label>账号名（可用昵称）<input class="account-username" maxlength="32" autocomplete="username" autocapitalize="off" placeholder="2–32 个中英文、数字或 _ -"></label><label>密码<input class="account-password" type="password" minlength="6" maxlength="128" autocomplete="current-password" placeholder="至少 6 位"></label><div class="account-actions"><button type="button" class="account-login">登录并同步</button><button type="button" class="account-register">注册账号</button></div><p class="account-hint">密码由 Supabase 验证；忘记密码且没有可用的恢复方式时无法解锁加密数据，请妥善保管。</p><details class="legacy-migration"><summary>导入旧网站的账号与历史数据</summary><p>选择单独保存的旧站迁移备份文件，并输入旧网站账号和密码。文件仅在此设备读取，密码不会写入文件。</p><label>旧站迁移备份<input class="migration-file" type="file" accept="application/json,.json"></label><p class="migration-status" role="status"></p></details></div><div class="account-current" hidden><p class="account-status" role="status"></p><button type="button" class="account-sync-now">立即同步</button><button type="button" class="account-logout">退出账号</button></div></section><details class="legacy-sync"><summary>使用旧的个人同步口令</summary><section class="sync-current" hidden><label>个人同步口令<input class="sync-code" readonly></label><button type="button" class="copy-code">复制口令</button><p>可将旧口令迁移到网页账号。</p><button type="button" class="sync-now">立即同步</button><button type="button" class="restore-code" hidden>恢复上一个口令</button></section><section class="sync-start"><button type="button" class="create-code">生成个人口令</button><p>已有个人口令？粘贴后连接此设备。</p><label>已有个人口令<input class="sync-input" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="粘贴 64 位口令"></label><button type="button" class="join-code">连接此设备</button></section><section class="sync-switch" hidden><p>粘贴另一台设备的原口令，恢复同一组同步。</p><label>另一台设备的个人口令<input class="switch-input" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="长按此处粘贴 64 位口令"></label><button type="button" class="join-code">连接此设备</button></section></details><p class="sync-message" role="status"></p></form>`
  document.body.append(dialog);
  const current=dialog.querySelector('.sync-current'),start=dialog.querySelector('.sync-start'),switchPane=dialog.querySelector('.sync-switch'),message=dialog.querySelector('.sync-message');
  const ACCOUNT_USER='daily-map-account-user-v1',accountAuth=dialog.querySelector('.account-auth'),accountCurrent=dialog.querySelector('.account-current'),accountStatus=dialog.querySelector('.account-status'),accountName=dialog.querySelector('.account-username'),accountPassword=dialog.querySelector('.account-password'),legacyPane=dialog.querySelector('.legacy-sync'),migrationFile=dialog.querySelector('.migration-file'),migrationStatus=dialog.querySelector('.migration-status');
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
    accountAuth.hidden=!!user;accountCurrent.hidden=!user;legacyPane.hidden=!!user;
    if(user){localStorage.setItem(ACCOUNT_USER,user.id);accountStatus.textContent='已登录：'+user.username+(localStorage.getItem(KEY)?' · 同步已连接':' · 请重新登录以解锁同步');}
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
      const session=saveSession(result);
      const salt=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
      const wrappedKey=legacyMigration?legacyMigration.wrapped_key:await wrapSyncKey(syncKey,password,salt),accountSalt=legacyMigration?legacyMigration.password_salt:salt,syncId=legacyMigration?legacyMigration.sync_id:await identify(syncKey);
      const imported=legacyMigration;
      await createAccountState(session,{user_id:session.user.id,username:imported?.username||username,password_salt:accountSalt,sync_id:syncId,wrapped_key:wrappedKey,encrypted_bundle:imported?.encrypted_bundle||null,revision:Number(imported?.revision||0),updated_at:imported?.updated_at||new Date().toISOString()});
      legacyMigration=null;migrationFile.value='';migrationStatus.textContent='';
      if(!oldKey||oldKey!==syncKey){localStorage.removeItem(REV);localStorage.removeItem(BASE);}
      localStorage.setItem(KEY,syncKey);localStorage.setItem(ACCOUNT_USER,session.user.id);accountPassword.value='';
      window.dispatchEvent(new Event('sync:identity-changed'));showCurrent();setAccountView({id:session.user.id,username});
      const syncResult=await syncNow();message.textContent=syncResult.ok?'账号已创建并完成同步。其他设备登录同一账号即可同步。':'账号已创建，但同步失败：'+syncResult.message;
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
      const session=saveSession(result),row=await accountState(session);
      if(!row)throw new Error('账号已登录，但同步资料尚未初始化。请从已有数据设备导入一次历史备份。');
      let wrappedKey=row.wrapped_key;
      if(typeof wrappedKey==='string')wrappedKey=JSON.parse(wrappedKey);
      const syncKey=await unwrapSyncKey(wrappedKey,password,row.password_salt);
      if(await identify(syncKey)!==row.sync_id)throw new Error('账号同步密钥校验失败，请检查账号密码或历史备份。');
      const oldKey=localStorage.getItem(KEY);
      if(oldKey&&oldKey!==syncKey&&!confirm('此设备将切换到账号「'+row.username+'」的同步数据。本机现有记录会保留并合并，同一天冲突时优先保留本机内容。继续吗？')){await authRequest('/auth/v1/logout',{});message.textContent='已取消登录。';return;}
      if(!oldKey&&await hasLocalContent()&&!confirm('此设备已有本地待办、手记或知识流。登录后将与账号数据合并，同一天冲突时优先保留本机内容。继续吗？')){await authRequest('/auth/v1/logout',{});message.textContent='已取消登录。';return;}
      if(oldKey!==syncKey){localStorage.removeItem(REV);localStorage.removeItem(BASE);}
      localStorage.setItem(KEY,syncKey);localStorage.setItem(ACCOUNT_USER,session.user.id);accountPassword.value='';
      window.dispatchEvent(new Event('sync:identity-changed'));showCurrent();setAccountView({id:session.user.id,username:row.username});
      message.textContent='正在连接账号数据…';const syncResult=await syncNow();message.textContent=syncResult.ok?'登录成功并完成同步。':'已登录，但同步失败：'+syncResult.message;
    }catch(error){message.textContent=error.message||'登录失败，请检查网络后重试。';}
  }
  async function logoutAccount(){
    try{const session=await activeSession();if(session)await authRequest('/auth/v1/logout',{},session);}catch{}
    for(const name of [KEY,REV,BASE,PREV,ACCOUNT_USER,SESSION])localStorage.removeItem(name);
    accountPassword.value='';setAccountView(null);showCurrent();status('已退出网页账号，本机记录仍保留');message.textContent='已退出账号。';
  }

  button.onclick=()=>{showCurrent();dialog.showModal();refreshAccount();};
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
    if(old&&old!==code&&!confirm('此设备将切换到输入的口令。本机现有待办、手记和知识流会保留，并与该口令下的数据合并；同一天内容冲突时优先保留本机内容。继续吗？'))return;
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
  window.addEventListener('focus',()=>syncNow());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow();});
  setInterval(()=>{if(!document.hidden)syncNow();},45000);
  showCurrent();
  if(localStorage.getItem(KEY))syncNow();
})();
