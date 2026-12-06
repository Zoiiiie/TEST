/* Stored documents and clipboard content share the same schema. */
window.knowledgeDocument = (() => {
  const allowed = new Set('p div br h1 h2 h3 h4 h5 h6 strong b em i u s strike del sub sup span font blockquote pre code ul ol li hr table caption thead tbody tfoot tr td th a img figure figcaption mark'.split(' '));
  const discard = new Set('script style template link base meta head noscript iframe frame frameset embed object applet form input textarea select button audio video svg math canvas'.split(' '));
  const styles = new Map([
    ['color',/^(#[a-f\d]{3,8}|rgba?\([\d.,%\s/]+\)|[a-z]+)$/i],
    ['background-color',/^(#[a-f\d]{3,8}|rgba?\([\d.,%\s/]+\)|[a-z]+)$/i],
    ['font-size',/^(?:\d{1,2}(?:\.\d{1,2})?(?:px|pt)|[.\d]{1,4}(?:em|rem)|(?:x-)?(?:small|large)|medium)$/],
    ['font-weight',/^(normal|bold|[1-9]00)$/],
    ['font-style',/^(normal|italic|oblique)$/],
    ['text-decoration-line',/^(none|underline|line-through|underline line-through)$/],
    ['text-decoration',/^(none|underline|line-through|underline line-through)$/],
    ['text-align',/^(left|right|center|justify|start|end)$/],
    ['margin-left',/^(0|\d{1,3}(?:px|em))$/],
    ['white-space',/^(pre|pre-wrap|normal)$/]
  ]);
  function webUrl(value) {
    if(!/^https?:\/\//i.test(value||''))return '';
    try {const url=new URL(value);return !url.username&&!url.password ? url.href : '';} catch {return '';}
  }
  function imageUrl(value) {
    return webUrl(value)||(/^data:image\/(png|jpeg|gif|webp|avif);base64,[a-z\d+/=\s]+$/i.test(value||'') ? value : '');
  }
  function clean(node) {
    const fragment=document.createDocumentFragment();
    if(node.nodeType===3)return document.createTextNode(node.data);
    if(node.nodeType!==1||node.namespaceURI!=='http://www.w3.org/1999/xhtml')return fragment;
    let tag=node.localName;
    if(tag==='p'){
      const wordHeading=String(node.className).match(/(?:^|\s)MsoHeading([1-6])(?:$|\s)/i);
      if(wordHeading)tag='h'+wordHeading[1];
    }
    if(discard.has(tag))return fragment;
    let out=allowed.has(tag)?document.createElement(tag):fragment;
    if(tag==='img'){
      const src=imageUrl(node.getAttribute('src'));
      if(!src)return fragment;
      if(['left','center','right'].includes(node.dataset.align))out.dataset.align=node.dataset.align;
      out.src=src;out.alt=node.getAttribute('alt')||'图片';out.draggable=false;
      const width=node.style.width||node.getAttribute('width')||'65%';
      if(/^\d{1,4}(\.\d+)?(px|%)?$/.test(width))out.style.width=/^\d+$/.test(width)?width+'px':width;
      return out;
    }
    if(tag==='a'){
      const href=webUrl(node.getAttribute('href'));
      if(href){out.href=href;out.target='_blank';out.rel='noopener noreferrer';}
      else out=fragment;
    }
    if(out.nodeType===1){
      for(const [key,pattern] of styles){
        const value=node.style.getPropertyValue(key);
        if(pattern.test(value))out.style.setProperty(key,value);
      }
      if(tag==='font'){
        const color=node.getAttribute('color')||'',size=node.getAttribute('size')||'';
        if(styles.get('color').test(color))out.setAttribute('color',color);
        if(/^[1-7]$/.test(size))out.setAttribute('size',size);
      }
      if(tag==='th'&&['col','row'].includes(node.scope))out.scope=node.scope;
      if(tag==='ol' && /^\d{1,6}$/.test(node.getAttribute('start')||''))out.start=node.start;
    }
    for(const child of node.childNodes)out.append(clean(child));
    return out;
  }
  function parse(html) {
    // Template content is inert; only reconstructed nodes enter the live document.
    const template=document.createElement('template');template.innerHTML=String(html||'');
    // Word sometimes represents list items as paragraphs with a marker span.
    for(const parent of [template.content,...template.content.querySelectorAll('div,section,td,th')]){
      let list=null;
      for(const source of Array.from(parent.children)){
        if(source.localName!=='p'||!(/MsoListParagraph/i.test(source.className)||/mso-list:\s*l\d/i.test(source.getAttribute('style')||''))){list=null;continue;}
        const marker=Array.from(source.querySelectorAll('span')).find(span=>/mso-list:\s*Ignore/i.test(span.getAttribute('style')||''));
        if(!marker){list=null;continue;}
        const ordered=/^(?:\d+|[a-z]+)[.)]/i.test(marker.textContent.trim());
        const tag=ordered?'ol':'ul';
        if(list?.localName!==tag){list=document.createElement(tag);source.before(list);}
        const item=document.createElement('li');marker.remove();item.append(...source.childNodes);list.append(item);source.remove();
      }
    }
    const result=document.createDocumentFragment();
    for(const child of template.content.childNodes)result.append(clean(child));
    return result;
  }
  return {parse,webUrl,imageUrl};
})();
