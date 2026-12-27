import assert from 'node:assert/strict';

// Compare literal syntax trees, including the order and length of arrays.
export function compare(zh, en, path) {
  assert.equal(en?.type, zh.type, path);
  if (zh.type === 'StringLiteral') {
    const slots = node => (node.value.match(/\{\w+\}/g) || []).sort();
    assert.deepEqual(slots(en), slots(zh), path + ' placeholders');
    const selfName = path.endsWith('.settings.languages.zh-Hant') &&
      en.value === zh.value && en.value === '繁體中文';
    assert(zh.value === '' ? en.value === '' : en.value.trim() && (selfName || !/\p{Script=Han}/u.test(en.value)), path + ' expected English');
  } else if (['NumericLiteral', 'BooleanLiteral'].includes(zh.type)) {
    assert.equal(en.value, zh.value, path + ' fixed value');
  } else if (zh.type === 'ArrayExpression') {
    assert.equal(en.elements.length, zh.elements.length, path);
    zh.elements.forEach((v,i) => compare(v,en.elements[i],path+'['+i+']'));
  } else {
    assert.equal(zh.type,'ObjectExpression',path);
    const fields = node => {
      const map = new Map();
      for (const prop of node.properties) {
        assert(prop.type === 'ObjectProperty' && !prop.computed, path);
        const key = String(prop.key.name ?? prop.key.value);
        assert(!map.has(key),path+' duplicate '+key);
        map.set(key,prop.value);
      }
      return map;
    };
    const a=fields(zh), b=fields(en);
    assert.deepEqual([...b.keys()].sort(),[...a.keys()].sort(),path+' keys');
    for (const [key,v] of a) compare(v,b.get(key),path+'.'+key);
  }
}

// Also watch offscreen textures. Moving scenery itself may leave the viewport.
export function watchEnglish() {
  window.textIssues = new Set();
  const proto = CanvasRenderingContext2D.prototype;
  for (const method of ['fillText','strokeText']) {
    const draw=proto[method];
    proto[method]=function(text,...args) {
      if (/\p{Script=Han}/u.test(text)) textIssues.add('canvas: '+text);
      return draw.call(this,text,...args);
    };
  }
}

export function auditEnglish(home) {
  const issues = new Set([...textIssues,...(window.buttonIssues || [])]);
  const toggle=document.querySelector('#titleLang,button#language');
  if (!toggle || toggle.textContent!=='繁體中文') issues.add('language switch');
  if (toggle?.checkVisibility({opacityProperty:true,visibilityProperty:true})) {
    const rect=toggle.getBoundingClientRect();
    if (rect.height<44 || document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)!==toggle)
      issues.add('language hit target');
  }
  if (MGI18N.lang !== 'en') issues.add('English did not load');
  const outside=(r,b)=>r.left<b.left-1 || r.right>b.right+1 || r.top<b.top-1 || r.bottom>b.bottom+1;
  const screen={left:0,top:0,right:innerWidth,bottom:home?document.documentElement.scrollHeight:innerHeight};
  function scan(root) {
    for (const el of root.querySelectorAll('*')) {
      if (['SCRIPT','STYLE'].includes(el.tagName)) continue;
      if (el.shadowRoot) scan(el.shadowRoot);
      for (const n of [...el.attributes,...el.childNodes]) {
        if (![2,3].includes(n.nodeType)) continue;
        const s=n.nodeValue.trim();
        if (!s) continue;
        if (/\p{Script=Han}/u.test(s) && !(n.nodeType===3 && s==='繁體中文' &&
            el.matches('button#language,button#titleLang,select#language > option[value="zh-Hant"]')))
          issues.add('DOM: '+s);
        if (n.nodeType!==3 || !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
        if (el.closest('#banner:not(.on),#gsay:not(.on),#pop:not(.on),#live')) continue;
        const range=document.createRange();
        range.selectNodeContents(n);
        const box=el.closest('button,a,.card,#banner,#hint');
        // Text within a scrollable list or dialog may extend below its viewport.
        // It still must fit its reachable content and the viewport must be on screen.
        let bounds=screen, scroll=el.parentElement;
        while (scroll && !/^(auto|scroll)$/.test(getComputedStyle(scroll).overflowY)) scroll=scroll.parentElement;
        if (scroll && scroll !== document.body && scroll !== document.documentElement) {
          const r=scroll.getBoundingClientRect();
          const top=r.top+scroll.clientTop-scroll.scrollTop;
          const left=r.left+scroll.clientLeft;
          bounds={left,right:left+scroll.clientWidth,top,bottom:top+scroll.scrollHeight};
          if (outside(r,screen)) issues.add('scroll: '+scroll.id);
        }
        // Survivor scrolls its cards and lists, rotated a quarter turn on portrait phones.
        // Scroll the real container and require each line to show at some position.
        const scroller=el.closest('.message-card, .settings-controls, .upgrade-loadout');
        if (scroller && /^(auto|scroll)$/.test(getComputedStyle(scroller).overflowY)) {
          const start=scroller.scrollTop, step=Math.max(1,scroller.clientHeight/4);
          let hidden=[...range.getClientRects()].map((_,i)=>i);
          for (let y=0; hidden.length && y<=scroller.scrollHeight; y+=step) {
            scroller.scrollTop=y;
            const rects=range.getClientRects(), view=scroller.getBoundingClientRect();
            hidden=hidden.filter(i=>rects[i].width && rects[i].height && (outside(rects[i],screen) || outside(rects[i],view)));
          }
          scroller.scrollTop=start;
          if (hidden.length) issues.add('screen: '+s);
          bounds=null;
        }
        for (const rect of range.getClientRects()) {
          if (!rect.width || !rect.height) continue;
          if (bounds && outside(rect,bounds)) issues.add('screen: '+s);
          if (box && outside(rect,box.getBoundingClientRect())) issues.add('box: '+s);
        }
      }
    }
  }
  scan(document);
  return [...issues];
}
