document.querySelector('.share-site').onclick=async event=>{
  const url=new URL('index.html',location.href).href,button=event.currentTarget;
  try{
    if(navigator.share){await navigator.share({title:'FlowList',url});return;}
    await navigator.clipboard.writeText(url);
    button.textContent='链接已复制';setTimeout(()=>{button.textContent='分享';},1800);
  }catch(error){if(error.name!=='AbortError')prompt('复制网页链接',url);}
};
