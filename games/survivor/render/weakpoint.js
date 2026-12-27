if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
// 弱點提示經美術清單；規則與命中不依賴此 Canvas 表現。
function drawBossWeakpoints(body, hop = 0) {
  const config = bossWeakpointConfig(body); if (!config || !body.weakpoints) return;
  const points = bossWeakpointPoints(body, config);
  for (const part of config.parts) {
    const value = body.weakpoints[part.id], point = points[part.anchor];
    if (!value || value.phase === 'closed' || !point) continue;
    const closing = value.phase === 'closing', warning = value.phase === 'warning';
    const artId=config.artId||'effect/weakpoint',palette=SurvivorArt.lookup(artId).palette||['#7dffdc','#fff0a5','#ffb85b'];
    const color = palette[closing?2:warning?1:0];
    const radius = 24, x = point.x, y = point.y - hop, pulse=.65+.35*Math.abs(Math.sin(state.elapsed*(closing?26:12)));
    SurvivorArt.paint(artId, {context: ctx, x: x-radius, y: y-radius, width:radius*2, height:radius*2, time:state.elapsed}, () => {
      // 一張貼歪的靶紙：黃圈、粉紅圈、中間一點。快關閉時整圈轉紅。
      ctx.save();ctx.globalAlpha=pulse;SurvivorNeon.glowAt(ctx,'pink',x,y,64,.9);
      ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,24,0,Math.PI*2);SurvivorNeon.stroke(ctx,closing?'orange':warning?'thunder':'pink');
      ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fillStyle='#fff8e4';ctx.fill();ctx.strokeStyle=SurvivorNeon.INK;ctx.lineWidth=2.4;ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      ctx.globalAlpha=1;SurvivorNeon.lettering(ctx,MGI18N.t('weakpoint.drawBossWeakpoints'),x+44,y+5,14,'#ffd3df');ctx.restore();
    });
    if(body.impactFlash>0&&body.feedbackNumberScale>1.35&&['open','closing'].includes(value.phase))SurvivorArt.paint(artId,{context:ctx,x:x-34,y:y-34,width:68,height:68,time:state.elapsed},()=>SurvivorNeon.weakpointBurst(ctx,x,y,body.impactFlash));
  }
}
Survivor.render.weakpoint={drawBossWeakpoints};
