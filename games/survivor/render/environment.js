if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
// 六個學校場景。每塊地由座標決定，鏡頭移動不會重畫；波數只多疊一層天色。
globalThis.SurvivorEnvironment=(()=>{
  const cache=new Map(),capacity=32,RES=1.5;
  const hash=(x,y,seed)=>{let n=Math.imul(x+17,374761393)^Math.imul(y+31,668265263)^seed;n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;};
  function chunk(stageId,cx,cy){
    const stage=STAGES.find(s=>s.id===stageId)||currentStage();
    const theme=SurvivorRoutes.theme(Math.max(0,STAGES.findIndex(s=>s.id===stage.id)));
    const cols=Math.max(1,Math.ceil(state.worldWidth/336)),rows=Math.max(1,Math.ceil(state.worldHeight/252));
    cx=((cx%cols)+cols)%cols;cy=((cy%rows)+rows)%rows;
    const width=state.worldWidth/cols,height=state.worldHeight/rows,key=[theme.id,cx,cy,width,height].join(':');
    if(cache.has(key))return cache.get(key);
    const seed=hash(cx,cy,theme.seed),colors=SurvivorArtManifest.environment[theme.id]||SurvivorArtManifest.environment['candy-forest'];
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(width*RES);canvas.height=Math.ceil(height*RES);
    const g=canvas.getContext('2d');g.scale(canvas.width/width,canvas.height/height);g.fillStyle=colors.base;g.fillRect(0,0,width,height);
    (GROUNDS[theme.id]||GROUNDS['candy-forest'])(brush(g),colors,width,height,seed,cx,cy,(cx*2+cy*3+theme.seed)%5);
    const result={canvas,width,height,cx,cy,seed,landmark:seed%5,themeId:theme.id,stageId:stage.id};
    cache.set(key,result);if(cache.size>capacity)cache.delete(cache.keys().next().value);
    return result;
  }
  // 地上的東西都畫得淡、畫得平：看得出是哪裡，又不會跟怪物和紅色預警搶。
  function brush(g){
    g.lineJoin='round';g.lineCap='round';
    const api={g};
    api.at=(x,y,a,draw)=>{g.save();g.translate(x,y);if(a)g.rotate(a);draw();g.restore();};
    api.box=(x,y,w,h,fill,line,lw=1.5)=>{if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h);}if(line){g.strokeStyle=line;g.lineWidth=lw;g.strokeRect(x,y,w,h);}};
    api.oval=(x,y,rx,ry,fill,line,lw=1.5)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill();}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke();}};
    api.line=(points,color,lw=2,dash)=>{g.strokeStyle=color;g.lineWidth=lw;if(dash&&g.setLineDash)g.setLineDash(dash);g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();if(dash&&g.setLineDash)g.setLineDash([]);};
    api.poly=(points,fill,line,lw=1.5)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke();}};
    api.text=(text,x,y,size,color,weight=900)=>{g.fillStyle=color;g.font=weight+' '+size+'px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y);};
    return api;
  }
  // 碎石、接縫都離開邊界，整張地圖繞一圈也接得起來。
  function chips(q,colors,w,h,seed,count,size=2.6){
    for(let i=0;i<count;i++){const n=hash(i,seed,97),x=4+n%Math.floor(w-8),y=4+(n>>>9)%Math.floor(h-8),r=size*(.5+(n%7)/9);q.at(x,y,n%6,()=>q.poly([[-r,-r*.5],[r*.4,-r],[r,r*.3],[-r*.3,r*.8]],colors[n%colors.length]));}
  }
  function seams(q,w,h,cols,rows,color,lw=1.5){for(let i=0;i<=cols;i++)q.line([[i*w/cols,0],[i*w/cols,h]],color,lw);for(let i=0;i<=rows;i++)q.line([[0,i*h/rows],[w,i*h/rows]],color,lw);}
  const spot=(i,seed,w,h,mx=46,my=40)=>{const n=hash(i,seed,53);return [mx+n%Math.max(1,Math.floor(w-mx*2)),my+(n>>>9)%Math.max(1,Math.floor(h-my*2)),((n>>>4)%9-4)*.09,n];};
  function sheetOfPaper(q,c,x,y,a,text,size=15,w=44,h=54){q.at(x,y,a,()=>{q.box(-w/2+2,-h/2+3,w,h,c.edge);q.box(-w/2,-h/2,w,h,c.light,c.leaf,1.2);for(let i=0;i<3;i++)q.line([[-w/2+6,h/2-8-i*7],[w/2-6-(i?0:12),h/2-8-i*7]],c.patch,1.4);q.text(text,0,-h/2+16,size,c.landmark);});}
  function leaf(q,c,x,y,a,size=8){q.at(x,y,a,()=>{q.g.beginPath();q.g.moveTo(-size,0);q.g.quadraticCurveTo(0,-size*.8,size,0);q.g.quadraticCurveTo(0,size*.8,-size,0);q.g.fillStyle=c.leaf;q.g.fill();q.line([[-size,0],[size*1.3,0]],c.edge,1);});}
  const GROUNDS={
    // 教室：磨石子地、掉在地上的考卷、粉筆頭和桌上那條楚河漢界。
    'candy-forest':(q,c,w,h,seed,cx,cy,kind)=>{
      chips(q,[c.patch,c.path,c.leaf,c.light],w,h,seed,150);seams(q,w,h,2,2,c.edge,2);
      const x=w*.5,y=h*.5;
      if(kind===0){ // 兩人共用的木桌，中間那條線誰都不准過。
        q.box(x-66,y-34,136,74,c.edge);q.box(x-68,y-38,136,74,c.wood,c.woodEdge,2);for(let i=1;i<4;i++)q.line([[x-62,y-38+i*18],[x+62,y-40+i*18]],c.woodEdge,.8);
        q.line([[x,y-38],[x,y+36]],c.light,3,[7,5]);q.text(MGI18N.t('environment.candy-forest5'),x-36,y-1,17,c.light);q.text(MGI18N.t('environment.candy-forest4'),x+36,y-1,17,c.light);
      }else if(kind===1){sheetOfPaper(q,c,x-34,y-12,-.18,'59');sheetOfPaper(q,c,x+22,y+16,.14,MGI18N.t('environment.candy-forest3'));}
      else if(kind===2){ // 粉筆畫的跳格子。
        for(let i=0;i<4;i++){const px=x-72+i*36;if(i%2){q.box(px,y-30,36,30,null,c.light,2.4);q.box(px,y,36,30,null,c.light,2.4);q.text(String(i*2),px+18,y-14,14,c.light);q.text(String(i*2+1),px+18,y+16,14,c.light);}else{q.box(px,y-15,36,30,null,c.light,2.4);q.text(i?'5':'1',px+18,y+1,14,c.light);}}
      }else if(kind===3){q.oval(x,y+8,46,20,c.path);q.oval(x-8,y+5,20,8,c.patch);q.at(x+18,y-4,.3,()=>{q.box(-20,-9,40,20,c.wood,c.woodEdge,1.5);q.line([[-14,-9],[-14,11]],c.light,2);q.line([[-4,-9],[-4,11]],c.light,2);});q.text(MGI18N.t('environment.candy-forest2'),x,y+42,15,c.edge);}
      else {const [px,py]=spot(3,seed,w,h);q.text(MGI18N.t('environment.candy-forest'),x,py,16,c.edge);}
      for(let i=0;i<5;i++){const [px,py,a,n]=spot(i,seed,w,h,18,18);q.at(px,py,a*6,()=>{if(n%3)q.box(-6,-2,12,4,n%2?c.light:c.chalk,c.edge,.8);else{q.box(-7,-4,14,8,c.chalk,c.edge,1);q.box(-7,-4,5,8,c.light);}});}
    },
    // 操場：草地，每隔幾排有一條跑道橫過去。
    'cookie-forest':(q,c,w,h,seed,cx,cy,kind)=>{
      for(let i=0;i<5;i++){const n=hash(i,seed,7);q.oval(60+n%Math.floor(w-120),45+(n>>>8)%Math.floor(h-90),36+n%22,15+n%9,c.patch);}
      for(let i=0;i<34;i++){const [x,y,,n]=spot(i,seed+3,w,h,8,10);q.line([[x-3,y],[x-4,y-5-n%3],[x,y],[x+1,y-7],[x+2,y],[x+5,y-4]],i%4?c.leaf:c.light,1.4);}
      if(cy%2===0){
        q.box(0,h*.28,w,h*.44,c.path);for(let i=0;i<=3;i++)q.line([[0,h*(.28+i*.1467)],[w,h*(.28+i*.1467)]],c.light,2.2);
        if(cx%3===0){for(let i=0;i<3;i++)q.text(String(i+1),w*.24,h*(.355+i*.1467),24,c.light);q.line([[w*.36,h*.28],[w*.36,h*.72]],c.light,4);q.text(MGI18N.t('environment.cookie-forest3'),w*.48,h*.5,18,c.light);}
        if(cx%3===2)q.text(MGI18N.t('environment.cookie-forest2'),w*.5,h*.5,20,c.light);
      }else{
                if(kind===0){q.box(w*.18,h*.18,w*.64,h*.64,null,c.light,3);q.line([[w*.5,h*.18],[w*.5,h*.82]],c.light,3);q.oval(w*.5,h*.5,30,30,null,c.light,3);q.text(MGI18N.t('environment.cookie-forest'),w*.32,h*.5,16,c.light);}
        else if(kind===1){q.oval(w*.5,h*.5,50,24,c.path);q.oval(w*.5,h*.48,34,14,c.edge);q.at(w*.62,h*.42,.6,()=>q.box(-14,-5,28,10,c.wood,c.woodEdge,1.4));}
        else if(kind===2){q.at(w*.5,h*.5,-.2,()=>{q.oval(3,5,21,21,c.edge);q.oval(0,0,20,20,c.wood,c.woodEdge,2);q.line([[-20,0],[20,0]],c.woodEdge,1.6);q.line([[0,-20],[0,20]],c.woodEdge,1.6);});}
      }
      for(let i=0;i<6;i++){const [x,y,a]=spot(i,seed+9,w,h,16,14);leaf(q,c,x,y,a*9);}
    },
    // 福利社：小方磚、飲料籃、瓶蓋和門口的踏墊。
    'soda-coast':(q,c,w,h,seed,cx,cy,kind)=>{
      const cols=12,rows=9,cw=w/cols,ch=h/rows;
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if((x+y)%2===0)q.box(x*cw,y*ch,cw,ch,c.patch);
      seams(q,w,h,cols,rows,c.path,1);
      const x=w*.5,y=h*.5;
      if(kind===0){q.box(x-52,y-26,108,60,c.edge);q.box(x-54,y-30,108,60,c.leaf,c.landmark,2);q.box(x-47,y-23,94,46,null,c.light,1.6);q.text(MGI18N.t('environment.soda-coast3'),x,y+1,19,c.light);}
      else if(kind===1){q.box(x-42,y-24,88,56,c.edge);q.box(x-44,y-28,88,56,c.wood,c.woodEdge,2);for(let i=0;i<4;i++)for(let j=0;j<2;j++){q.oval(x-32+i*21,y-14+j*27,8.5,8.5,(i+j)%3?c.landmark:c.light,c.woodEdge,1.4);q.oval(x-32+i*21,y-14+j*27,3.5,3.5,c.woodEdge);}}
      else if(kind===2){q.at(x,y,-.06,()=>{q.box(-48,-19,100,42,c.edge);q.box(-50,-22,100,42,c.light,c.landmark,2);q.text(MGI18N.t('environment.soda-coast2'),0,0,20,c.woodEdge);});}
      else if(kind===3){q.text(MGI18N.t('environment.soda-coast'),x-30,y,18,c.landmark);q.poly([[x,y-9],[x+34,y-9],[x+34,y-19],[x+56,y],[x+34,y+19],[x+34,y+9],[x,y+9]],c.landmark);}
      for(let i=0;i<7;i++){const [px,py,a,n]=spot(i,seed,w,h,14,14);if(n%3){q.oval(px+1,py+2,6,5,c.edge);q.oval(px,py,6,5,n%2?c.landmark:c.wood,c.woodEdge,1);q.oval(px,py,2.6,2,c.light);}else q.at(px,py,a*8,()=>{q.box(-11,-1.5,22,3,c.light);q.box(-11,-1.5,5,3,c.landmark);});}
    },
    // 游泳池：池底的白磚和深藍水道線。
    'icecream-snow':(q,c,w,h,seed,cx,cy,kind)=>{
      seams(q,w,h,12,9,c.path,1);
      if(cx%2===0){q.box(w*.5-11,0,22,h,c.edge);if(cy%3===0)q.box(w*.5-34,h*.5-10,68,20,c.edge);}
      else {const y0=h*.5;for(let i=0;i<14;i++){q.oval((i+.5)*w/14,y0,w/28-1.5,5.5,i%2?c.landmark:c.light,c.edge,1.2);}}
      for(let i=0;i<9;i++){const [x,y,,n]=spot(i,seed,w,h,34,16),r=16+n%14;q.g.beginPath();q.g.moveTo(x-r,y);q.g.quadraticCurveTo(x-r*.5,y-8,x,y);q.g.quadraticCurveTo(x+r*.5,y+8,x+r,y);q.g.strokeStyle=c.light;q.g.lineWidth=2;q.g.stroke();}
      const x=w*.26,y=h*.28;
      if(kind===0){q.text('1.1 M',x,y,20,c.edge);}
      else if(kind===1){q.at(x,y,.25,()=>{q.oval(2,5,25,25,c.edge);q.oval(0,0,25,25,c.light,c.edge,2);q.oval(0,0,11,11,c.base,c.edge,2);for(let i=0;i<4;i++){const a=i*Math.PI/2;q.line([[Math.cos(a)*13,Math.sin(a)*13],[Math.cos(a)*23,Math.sin(a)*23]],c.landmark,8);}});}
      else if(kind===2){q.at(x,y,-.2,()=>{q.box(-26,-15,56,36,c.edge);q.box(-28,-18,56,36,c.wood,c.edge,2);q.text(MGI18N.t('environment.icecream-snow3'),0,0,16,c.edge);});}
      else if(kind===3){q.text(MGI18N.t('environment.icecream-snow2'),x+6,y-10,16,c.edge);q.text(MGI18N.t('environment.icecream-snow'),x+6,y+10,16,c.edge);}
      else {q.at(x,y,.7,()=>{q.oval(-9,0,9,7,c.landmark,c.edge,2);q.oval(11,0,9,7,c.landmark,c.edge,2);q.line([[0,0],[2,0]],c.edge,3);});}
    },
    // 穿堂：綠底磨石子、黃線，請靠右走。
    'jam-garden':(q,c,w,h,seed,cx,cy,kind)=>{
      chips(q,[c.patch,c.path,c.leaf,c.light],w,h,seed,170,3);
      q.line([[0,0],[0,h]],c.edge,2.4);q.line([[w,0],[w,h]],c.edge,2.4);q.line([[0,h*.5],[w,h*.5]],c.landmark,5);q.line([[0,h*.5],[w,h*.5]],c.light,1.4,[14,10]);
      for(let i=0;i<8;i++){const x=(i+.5)*w/8;q.poly([[x,h*.03],[x+7,h*.055],[x,h*.08],[x-7,h*.055]],i%2?c.leaf:c.path);}
      const x=w*.5,top=h*.28,low=h*.75;
      if(kind===0||kind===1){for(const [y,d] of [[low,1],[top,-1]])q.poly([[x-46*d,y-7],[x+8*d,y-7],[x+8*d,y-17],[x+34*d,y],[x+8*d,y+17],[x+8*d,y+7],[x-46*d,y+7]],c.landmark);q.text(MGI18N.t('environment.jam-garden4'),x+74,low+1,18,c.landmark);}
      else if(kind===2){q.at(x,low,0,()=>{q.box(-62,-20,128,46,c.edge);q.box(-64,-23,128,46,c.wood,c.woodEdge,2);q.text(MGI18N.t('environment.jam-garden3'),0,1,20,c.light);});}
      else if(kind===3){for(let i=0;i<4;i++)q.at(x-52+i*34,low,(i%2?1:-1)*.12,()=>{q.oval(1,3,9,15,c.edge);q.oval(0,0,8,14,c.light,c.edge,1.4);q.line([[-6,2],[0,-5],[6,2]],c.landmark,3);});q.text(MGI18N.t('environment.jam-garden2'),x,low+30,15,c.landmark);}
      else {q.oval(x,top,44,17,c.path);q.at(x-8,top-4,-.4,()=>q.box(-24,-3,48,6,c.wood,c.woodEdge,1.4));q.text(MGI18N.t('environment.jam-garden'),x,top+30,16,c.landmark);}
    },
    // 蒸飯室：防滑鋼板、水溝蓋和一直冒的白煙。
    'caramel-lava':(q,c,w,h,seed,cx,cy,kind)=>{
      const cols=14,rows=10;for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const px=(x+.5)*w/cols,py=(y+.5)*h/rows,d=(x+y)%2?1:-1;q.line([[px-5,py-4*d],[px+5,py+4*d]],c.path,3.4);q.line([[px-5,py-4*d-1],[px+5,py+4*d-1]],c.patch,1.4);}
      q.line([[0,0],[w,0]],c.edge,3);q.line([[0,h],[w,h]],c.edge,3);q.line([[0,0],[0,h]],c.edge,3);q.line([[w,0],[w,h]],c.edge,3);
      for(const [x,y] of [[10,10],[w-10,10],[10,h-10],[w-10,h-10]])q.oval(x,y,3.4,3.4,c.light,c.edge,1.2);
      const x=w*.5,y=h*.5;
      if(kind===0){q.box(x-60,y-20,120,40,c.edge,c.landmark,3);for(let i=0;i<9;i++)q.line([[x-50+i*12.5,y-13],[x-50+i*12.5,y+13]],c.landmark,4);}
      else if(kind===1){q.box(x-54,y-20,112,46,c.edge);q.box(x-56,y-23,112,46,c.wood,c.woodEdge,2);q.text(MGI18N.t('environment.caramel-lava4'),x,y+1,20,c.woodEdge);}
      else if(kind===2){for(const [dx,dy,t] of [[-34,-6,'301'],[8,10,MGI18N.t('environment.caramel-lava3')],[44,-12,MGI18N.t('environment.caramel-lava2')]]){q.box(x+dx-20,y+dy-13,44,32,c.edge);q.box(x+dx-22,y+dy-16,44,32,c.light,c.edge,1.8);q.box(x+dx-18,y+dy-12,36,24,null,c.landmark,1);q.text(t,x+dx,y+dy,12,c.edge);}}
      else if(kind===3){q.text(MGI18N.t('environment.caramel-lava'),x,y,18,c.landmark);}
      for(let i=0;i<4;i++){const [px,py,,n]=spot(i,seed,w,h,46,34);q.g.save();q.g.globalAlpha=.16;for(let k=0;k<3;k++)q.oval(px+(k-1)*15,py-(k%2)*7,15+n%8,9+n%5,c.light);q.g.restore();}
    }
  };
  function draw(){
    const cols=Math.max(1,Math.ceil(state.worldWidth/336)),rows=Math.max(1,Math.ceil(state.worldHeight/252));
    const w=state.worldWidth/cols,h=state.worldHeight/rows;if(!w||!h)return;
    ctx.save();ctx.imageSmoothingEnabled=true;
    // Share device-pixel edges so fractional camera motion cannot expose chunk seams.
    const transform=ctx.getTransform();
    const snapX=x=>(Math.round(x*transform.a+transform.e)-transform.e)/transform.a;
    const snapY=y=>(Math.round(y*transform.d+transform.f)-transform.f)/transform.d;
    for(let cy=Math.floor(state.cameraY/h);cy*h<state.cameraY+state.height;cy++)for(let cx=Math.floor(state.cameraX/w);cx*w<state.cameraX+state.width;cx++){
      const tile=chunk(currentStage().id,cx,cy);
      const x=snapX(cx*w),y=snapY(cy*h),width=snapX((cx+1)*w)-x,height=snapY((cy+1)*h)-y;
      ctx.drawImage(tile.canvas,x,y,width,height);
      // Stable clusters deepen as waves progress; no random redraw or full-world cache invalidation.
      const phase=Math.min(4,SurvivorWaves.current().index),ink=SurvivorArtManifest.environment[SurvivorRoutes.theme().id];
      if(phase&&ink){ctx.globalAlpha=phase*.035;ctx.fillStyle=ink.late;ctx.fillRect(x,y,width,height);ctx.globalAlpha=1;
        for(let i=0;i<phase;i++){const n=hash(tile.cx+i,tile.cy,tile.seed);ctx.fillStyle=ink.edge;ctx.globalAlpha=.16;ctx.beginPath();ctx.ellipse(cx*w+30+n%Math.max(1,Math.floor(w-60)),cy*h+25+(n>>>8)%Math.max(1,Math.floor(h-50)),12+i*3,4,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
      }
    }
    ctx.restore();
  }
  return {chunk,draw,cache,capacity};
})();
Survivor.render=Survivor.render||{};Survivor.render.environment=SurvivorEnvironment;
