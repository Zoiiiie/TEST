(()=>{
  const user='daily-map-account-user-v1', owner='flowlist-original-owner';
  const id=localStorage.getItem(user), original=localStorage.getItem(owner);
  if(id&&!original){
    localStorage.setItem(owner,id);
    if(localStorage.getItem('daily-map-sync-key-v1'))localStorage.setItem('flow-trusted','1');
  }
  const prefix=original&&original!==id?'flowlist:'+ (id||'guest')+':':'';
  window.flowSpace=prefix;
  const scoped=k=>/^(daily-task-map-|daily-map-sync-(base|revision|previous)|flow-base-id|flow-trusted|flow-history|flow-last|flow-pending|flow-review)/.test(k);
  const raw=Storage.prototype.getItem;
  for(const method of ['getItem','setItem','removeItem']){
    const fn=Storage.prototype[method];
    Storage.prototype[method]=function(k,...args){
      if(this===localStorage&&scoped(k)){
        if(raw.call(this,user)!==id)throw Error('账号已切换，请重新加载');
        k=prefix+k;
      }
      return fn.call(this,k,...args);
    };
  }
  const originalTasks=localStorage.getItem('daily-task-map-v1');
  const backup='daily-task-map-v27-before';
  if(originalTasks&&!localStorage.getItem(backup)){
    try{localStorage.setItem(backup,originalTasks);}
    catch{window.flowBackupFailed=true;}
  }
  window.addEventListener('storage',e=>{
    if(e.key===user){location.reload();return;}
    if(!prefix||!e.key?.startsWith(prefix))return;
    window.dispatchEvent(new StorageEvent('storage',{key:e.key.slice(prefix.length),oldValue:e.oldValue,newValue:e.newValue,storageArea:localStorage}));
  });
})();
