import assert from 'node:assert/strict';

// Compare literal syntax trees, including the order and length of arrays.
export function compare(zh, en, path) {
  assert.equal(en?.type, zh.type, path);
  if (zh.type === 'StringLiteral') {
    const slots = node => (node.value.match(/\{\w+\}/g) || []).sort();
    assert.deepEqual(slots(en), slots(zh), path + ' placeholders');
    assert(en.value.trim() && !/\p{Script=Han}/u.test(en.value), path + ' expected English');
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
  const toggle=document.getElementById('language');
  if (!toggle || toggle.textContent!=='繁體中文') issues.add('language switch');
  if (toggle?.checkVisibility()) {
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
        if (/\p{Script=Han}/u.test(s) && !(el.id==='language' && n.nodeType===3 && s==='繁體中文'))
          issues.add('DOM: '+s);
        if (n.nodeType!==3 || !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
        if (el.closest('#banner:not(.on),#gsay:not(.on),#pop:not(.on),#live')) continue;
        const range=document.createRange();
        range.selectNodeContents(n);
        const box=el.closest('button,a,.card,#banner,#hint');
        for (const rect of range.getClientRects()) {
          if (!rect.width || !rect.height) continue;
          if (outside(rect,screen)) issues.add('screen: '+s);
          if (box && outside(rect,box.getBoundingClientRect())) issues.add('box: '+s);
        }
      }
    }
  }
  scan(document);
  return [...issues];
}
