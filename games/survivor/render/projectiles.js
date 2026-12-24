function drawProjectileArt(shot) {
  return SurvivorArt.paint('projectile/water', {context:ctx,...{x:shot.x-shot.r,y:shot.y-shot.r,width:shot.r*2,height:shot.r*2,time:state.elapsed,animation:'active',aim:{x:shot.vx,y:shot.vy}}}, () => {
      SurvivorNeon.projectile(ctx,shot,state.projectiles.length<=60);
      if (shot.schools && shot.schools.includes("wind")) {const speed=Math.max(1,Math.hypot(shot.vx,shot.vy));const ux=shot.vx/speed,uy=shot.vy/speed;ctx.lineWidth=2;ctx.beginPath();for(const side of [-6,6]){ctx.moveTo(shot.x-ux*14-uy*side,shot.y-uy*14+ux*side);ctx.lineTo(shot.x-ux*28-uy*side,shot.y-uy*28+ux*side);}SurvivorNeon.stroke(ctx,'green');}
      if ((shot.colors || shot.schools || []).includes("thunder") || shot.charged) drawBolt(shot.x - 5, shot.y - 12, shot.x + 5, shot.y + 12);
      if (shot.transformed) { ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(shot.x,shot.y,shot.r+7,0,Math.PI*2);SurvivorNeon.stroke(ctx,'green'); }
      if (shot.piercing) {
        // 會貫穿的水球後面拖兩條速度線。
        const speed = Math.max(1, Math.hypot(shot.vx, shot.vy)), ux = shot.vx / speed, uy = shot.vy / speed;
        ctx.lineWidth = 2; ctx.beginPath();
        for (const side of [-5, 5]) { ctx.moveTo(shot.x - ux * (shot.r + 7) - uy * side, shot.y - uy * (shot.r + 7) + ux * side); ctx.lineTo(shot.x - ux * (shot.r + 18) - uy * side, shot.y - uy * (shot.r + 18) + ux * side); }
        SurvivorNeon.stroke(ctx, 'blue');
      }
  });
}

function drawGemArt(gem,glowEnabled=true) {
  return SurvivorArt.paint('pickup/gem', {context:ctx,...{x:gem.x-7,y:gem.y-7,width:14,height:14,time:state.elapsed}}, () => {
      SurvivorNeon.gem(ctx,gem,glowEnabled);
  });
}

function drawEnemyShotArt(shot) {
  return SurvivorArt.paint('projectile/enemy', {context:ctx,...{x:shot.x-shot.r,y:shot.y-shot.r,width:shot.r*2,height:shot.r*2,time:state.elapsed,animation:'active',aim:{x:shot.vx,y:shot.vy}}}, () => {
      ctx.save(); ctx.textAlign = "center";
      const font='"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif', INK=SurvivorNeon.INK;
      ctx.lineJoin="round";
      if(shot.phaseShot) {
        // 敵人丟過來的東西一律紅底黑邊，跟我方的水藍色分開。
        ctx.beginPath();ctx.arc(shot.x,shot.y,shot.r+1.5,0,Math.PI*2);ctx.fillStyle='#fff8e4';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.stroke();
        ctx.beginPath();ctx.arc(shot.x,shot.y,Math.max(2,shot.r-1.5),0,Math.PI*2);ctx.fillStyle=shot.candy?'#f0679c':'#ff4a2b';ctx.fill();
        ctx.beginPath();ctx.arc(shot.x-shot.r*.3,shot.y-shot.r*.3,shot.r*.22,0,Math.PI*2);ctx.fillStyle='#fff8e4';ctx.fill();
      } else if (shot.source === "book") {
        // 小兵丟的是生字卡：米色紙、紅格線、黑字。
        ctx.translate(shot.x, shot.y); ctx.rotate(Math.sin((shot.x + shot.y) * .02) * .25);
        ctx.fillStyle = "#fff8e4"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.fillRect(-13, -13, 26, 26); ctx.strokeRect(-13, -13, 26, 26);
        ctx.strokeStyle = "#e23a2e"; ctx.lineWidth = 1.4; ctx.strokeRect(-10, -10, 20, 20);
        ctx.font = "900 18px " + font; ctx.textBaseline = "middle"; ctx.fillStyle = INK; ctx.fillText(shot.text, 0, 1);
      } else if (shot.text === "粉筆") {
        ctx.translate(shot.x, shot.y); ctx.rotate(Math.atan2(shot.vy, shot.vx));
        ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
        ctx.fillRect(-12, -4.5, 24, 9); ctx.strokeRect(-12, -4.5, 24, 9); ctx.fillStyle = "#ff4a2b"; ctx.fillRect(4, -3.2, 6, 6.4);
      } else {
        ctx.font = "900 18px " + font; ctx.textBaseline = "middle"; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeText(shot.text, shot.x, shot.y); ctx.strokeStyle = "#fff8e4"; ctx.lineWidth = 4.5; ctx.strokeText(shot.text, shot.x, shot.y); ctx.fillStyle = "#e23a2e"; ctx.fillText(shot.text, shot.x, shot.y);
      }
      ctx.restore();
  });
}

function drawParticleArt(effect) {
  return SurvivorArt.paint(SurvivorArt.lookup('effect/'+effect.kind)?'effect/'+effect.kind:'effect/particle', {context:ctx,...{x:effect.x-16,y:effect.y-16,width:32,height:32,time:effect.maxLife-effect.life,animation:'active',phaseElapsed:effect.maxLife-effect.life,phaseDuration:effect.maxLife}}, () => {
      const alpha = Math.max(0, effect.life / effect.maxLife); ctx.globalAlpha = alpha; ctx.fillStyle = effect.color;
      if (effect.kind === "water-hit") {
        SurvivorNeon.hit(ctx,effect,Math.min(alpha,effect.life/.12));SurvivorNeon.lettering(ctx,effect.text,effect.x,effect.y-14,17,'#bfeaff');
      }
      else if (effect.kind === "number") SurvivorNeon.damageNumber(ctx,effect,alpha);
      else if (effect.kind === "spark") {SurvivorNeon.hit(ctx,effect,Math.min(alpha,effect.life/.12));}
      else if (effect.kind === "heal") { SurvivorNeon.lettering(ctx,effect.text,effect.x,effect.y,15,'#b9f28f'); }
      else if (effect.kind === "evaporate") { ctx.beginPath(); ctx.ellipse(effect.x, effect.y, 13 * (1.5 - alpha), 18 * alpha, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillRect(effect.x - 2, effect.y - 2, 4, 4); }
      ctx.globalAlpha = 1;
  });
}

// Module accessors; legacy global functions and world facade remain unchanged.
globalThis.Survivor.render = globalThis.Survivor.render || {};
globalThis.Survivor.render['projectiles'] = globalThis.Survivor.render['projectiles'] || {};
Object.defineProperties(globalThis.Survivor.render['projectiles'], {
  drawProjectileArt: { enumerable: true, get: () => drawProjectileArt },
  drawGemArt: { enumerable: true, get: () => drawGemArt },
  drawEnemyShotArt: { enumerable: true, get: () => drawEnemyShotArt },
  drawParticleArt: { enumerable: true, get: () => drawParticleArt }
});
