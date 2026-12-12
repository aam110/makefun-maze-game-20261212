// Lantern Districts — a maze that is a living, named city at night.
// Courier Mira crosses five named districts, collects counted brass keys,
// dodges patrolling wardens and rising flood streets, and reaches the
// marked Dawn Gate while a fog-of-war city map fills in as she walks.
// Every run is timed and counted: elapsed clock, step counter, star rating.
const COLS = 27, ROWS = 15, CELL = 32;
const board = document.getElementById('board'), ctx = board.getContext('2d');
const mini = document.getElementById('minimap'), mctx = mini.getContext('2d');
const $ = id => document.getElementById(id);
const LEVELS = [
  { name:'Ember Market', gate:'Dawn Gate of Bells', seed:1201, keys:2, wardens:1, limit:150, par:80,
    districts:['Ember Market','Copper Row','Saffron Steps','Night Bazaar'],
    roofs:['#8a3b2e','#a8542f','#7a3350','#94502a'], floors:['#3d2c4e','#46304a','#382a52','#4a3040'] },
  { name:'Canal Quarter', gate:'Dawn Gate of Tides', seed:2718, keys:2, wardens:2, limit:165, par:95,
    districts:['Canal Quarter','Lockkeeper Row','Indigo Docks','Mist Arcade'],
    roofs:['#2e5a6e','#33507e','#5a3d7a','#2e6e5e'], floors:['#26354e','#2c2c52','#243e4a','#322a4e'] },
  { name:'Clocktower Ward', gate:'Dawn Gate of Hours', seed:3141, keys:3, wardens:2, limit:180, par:110,
    districts:['Clocktower Ward','Pendulum Lane','Brass Foundry','Chime Court'],
    roofs:['#6e5a2e','#7a4a2e','#4a5a7a','#6e2e4a'], floors:['#3a3448','#443a3a','#2e3a4e','#46304a'] },
  { name:'Lantern Heights', gate:'Dawn Gate of Stars', seed:4242, keys:3, wardens:3, limit:195, par:125,
    districts:['Lantern Heights','Paper Street','Vermilion Steps','Sky Shrine'],
    roofs:['#9e3d3d','#b96a1e','#7a3d8a','#3d7a6e'], floors:['#46304e','#4e3a2e','#382e52','#2e463e'] },
  { name:'The Sunken Crown', gate:'Crown Gate of Dawn', seed:5555, keys:3, wardens:3, limit:210, par:140,
    districts:['Sunken Crown','Drowned Vaults','Gilded Deep','Last Bell Tower'],
    roofs:['#4a3d8a','#8a6e2e','#2e6e7a','#8a2e5a'], floors:['#2e2c52','#443c2e','#243e46','#46304a'] },
];
const WARDEN_NAMES = ['Warden Boro','Warden Sinta','Warden Kala'];
const KEY_NAMES = ['Key of Bells','Key of Tides','Key of Hours'];
function rng(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash(x, y, k){ let h = (x * 374761393 + y * 668265263 + k * 1442695041) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }
const key2 = (x, y) => x + ',' + y;
function buildMaze(level){
  const rand = rng(level.seed), wall = Array.from({length:ROWS}, () => Array(COLS).fill(true));
  const stack = [[1,1]]; wall[1][1] = false;
  while (stack.length){
    const [x,y] = stack[stack.length-1];
    const opts = [[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy]) => {
      const nx=x+dx, ny=y+dy; return nx>0 && ny>0 && nx<COLS-1 && ny<ROWS-1 && wall[ny][nx];
    });
    if (!opts.length){ stack.pop(); continue; }
    const [dx,dy] = opts[Math.floor(rand()*opts.length)];
    wall[y+dy/2][x+dx/2] = false; wall[y+dy][x+dx] = false; stack.push([x+dx,y+dy]);
  }
  // Knock out a few extra walls so the city has loops, shortcuts and plazas.
  for (let i=0;i<16;i++){ const x=1+Math.floor(rand()*(COLS-2)), y=1+Math.floor(rand()*(ROWS-2)); wall[y][x]=false; }
  return wall;
}
function bfs(wall, sx, sy){
  const dist = new Map([[key2(sx,sy),0]]), prev = new Map(), q = [[sx,sy]];
  while (q.length){
    const [x,y] = q.shift(), d = dist.get(key2(x,y));
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx, ny=y+dy;
      if (nx<0||ny<0||nx>=COLS||ny>=ROWS||wall[ny][nx]||dist.has(key2(nx,ny))) continue;
      dist.set(key2(nx,ny), d+1); prev.set(key2(nx,ny), [x,y]); q.push([nx,ny]);
    }
  }
  return { dist, prev };
}
function pathTo(prev, sx, sy, tx, ty){
  const path = []; let cur = [tx,ty];
  while (cur && !(cur[0]===sx && cur[1]===sy)){ path.push(cur); cur = prev.get(key2(cur[0],cur[1])); }
  if (cur) path.push(cur);
  return path.reverse();
}
let G = null;
function newGame(levelIndex, staged){
  const level = LEVELS[levelIndex], wall = buildMaze(level);
  const start = [1, ROWS-2], exit = [COLS-2, 1];
  const { dist, prev } = bfs(wall, start[0], start[1]);
  const solution = pathTo(prev, start[0], start[1], exit[0], exit[1]);
  const deadEnds = [];
  for (let y=1;y<ROWS-1;y++) for (let x=1;x<COLS-1;x++){
    if (wall[y][x]) continue;
    const open = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>!wall[y+dy][x+dx]).length;
    if (open===1 && dist.get(key2(x,y))>8) deadEnds.push([x,y,dist.get(key2(x,y))]);
  }
  deadEnds.sort((a,b)=>b[2]-a[2]);
  const keys = [];
  for (const [x,y] of deadEnds){
    if (keys.length>=level.keys) break;
    if (keys.every(([kx,ky])=>Math.abs(kx-x)+Math.abs(ky-y)>7)) keys.push([x,y]);
  }
  while (keys.length<level.keys) keys.push(solution[Math.floor(solution.length*(keys.length+1)/(level.keys+1))]);
  const rand = rng(level.seed*7+3), flood = new Set(), props = new Map();
  const propKinds = ['lamp','crate','stall','tree','barrel','shrine','sign','flowers','cart','well'];
  for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++){
    if (wall[y][x]) continue;
    const r = hash(x,y,level.seed);
    if (r<0.07 && dist.get(key2(x,y))>5) flood.add(key2(x,y));
    else if (r<0.30) props.set(key2(x,y), propKinds[Math.floor(hash(x,y,99)*propKinds.length)]);
  }
  const wardens = [];
  for (let i=0;i<level.wardens;i++){
    const a = solution[Math.floor(solution.length*(0.3+0.22*i))];
    const b = solution[Math.min(solution.length-1, Math.floor(solution.length*(0.3+0.22*i))+9)];
    wardens.push({ name:WARDEN_NAMES[i], x:a[0], y:a[1], px:a[0], py:a[1], home:a, far:b, toFar:true, wait:i*2, dir:[1,0] });
  }
  G = { levelIndex, level, wall, start, exit, solution, keys, keysGot:new Set(), flood, props,
    player:{ x:start[0], y:start[1], px:start[0], py:start[1], dir:[1,0] },
    wardens, visited:new Set(), trail:[], chalk:new Set(), queue:[],
    steps:0, elapsed:0, hearts:3, score:0, alert:12, oil:86, paused:!!staged, over:false, won:false,
    chalkN:3, bellN:2, oilN:2, bellTimer:0, msg:'', msgT:0, tick:0, wardenClock:0,
    best: JSON.parse(localStorage.getItem('lantern-best-'+levelIndex) || 'null') };
  reveal(start[0], start[1], 3);
  G.trail.push([...start]);
  buildLevelButtons(); updateHud();
  $('banner').style.display = 'none';
}
function reveal(x, y, r){
  for (let dy=-r;dy<=r;dy++) for (let dx=-r;dx<=r;dx++){
    const nx=x+dx, ny=y+dy;
    if (nx>=0&&ny>=0&&nx<COLS&&ny<ROWS&&Math.abs(dx)+Math.abs(dy)<=r+1) G.visited.add(key2(nx,ny));
  }
}
function districtAt(x, y){ return (x>=COLS/2?1:0) + (y>=ROWS/2?2:0); }
function fmt(t){ const m=Math.floor(t/60), s=t-m*60; return m+':'+(s<10?'0':'')+s.toFixed(1); }
function beep(freq, dur=0.08, type='sine'){
  try{
    const ac = beep.ac || (beep.ac = new (window.AudioContext||window.webkitAudioContext)());
    const o = ac.createOscillator(), g = ac.createGain();
    o.type=type; o.frequency.value=freq; g.gain.setValueAtTime(0.05, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime+dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime+dur);
  }catch(e){ /* sound is decoration; never break the run */ }
}
function say(msg){ G.msg = msg; G.msgT = 3.2; updateHud(); }
function tryMove(dx, dy){
  if (!G || G.over || G.paused) return;
  const p = G.player, nx = p.x+dx, ny = p.y+dy;
  p.dir = [dx,dy];
  if (nx<0||ny<0||nx>=COLS||ny>=ROWS||G.wall[ny][nx]){ beep(140,0.05,'square'); return; }
  p.x = nx; p.y = ny; G.steps++;
  if (G.flood.has(key2(nx,ny))){ G.steps++; G.elapsed += 0.7; say('🌊 Flooded street! +1 extra step, slower wading.'); }
  G.trail.push([nx,ny]); reveal(nx,ny, G.oil>25?3:2);
  const ki = G.keys.findIndex(([kx,ky],i)=>kx===nx&&ky===ny&&!G.keysGot.has(i));
  if (ki>=0){ G.keysGot.add(ki); G.score += 250; beep(880,0.14); say('🗝 '+KEY_NAMES[ki]+' collected ('+G.keysGot.size+'/'+G.level.keys+') +250'); }
  if (nx===G.exit[0] && ny===G.exit[1]){
    if (G.keysGot.size>=G.level.keys) winRun();
    else say('🔒 '+G.level.gate+' is locked — bring all '+G.level.keys+' brass keys.');
  }
  checkWardenCatch(); updateHud();
}
function checkWardenCatch(){
  const p = G.player;
  for (const w of G.wardens){
    if (w.x===p.x && w.y===p.y && !G.over){
      G.hearts--; G.alert = 100; beep(196,0.25,'sawtooth');
      if (G.hearts<=0) loseRun(w.name+' caught Mira three times.');
      else { p.x=G.start[0]; p.y=G.start[1]; p.px=p.x; p.py=p.y; G.queue=[];
        say('🚨 '+w.name+' caught you! Back to the shrine. Hearts left: '+G.hearts); }
      updateHud(); return;
    }
  }
}
function starsFor(){
  let s = 1;
  if (G.elapsed <= G.level.par) s++;
  if (G.steps <= G.solution.length*1.45 && G.hearts===3) s++;
  return s;
}
function winRun(){
  G.over = true; G.won = true;
  const stars = starsFor();
  G.score += Math.max(0, Math.round((G.level.limit-G.elapsed)*4)) + stars*300 + G.hearts*150;
  const record = { time:Math.round(G.elapsed*10)/10, steps:G.steps, stars };
  if (!G.best || record.time < G.best.time){ localStorage.setItem('lantern-best-'+G.levelIndex, JSON.stringify(record)); G.best = record; }
  beep(660,0.16); setTimeout(()=>beep(880,0.16),140); setTimeout(()=>beep(1320,0.3),300);
  showBanner('🌅 DAWN REACHED!', '★★★'.slice(0,stars)+'☆☆☆'.slice(0,3-stars),
    G.level.gate+' opened in <b>'+fmt(G.elapsed)+'</b> with <b>'+G.steps+' steps</b>, '+
    Math.round(G.visited.size/(COLS*ROWS)*100)+'% of the city mapped, '+G.hearts+' hearts left.<br>'+
    'Medal: '+(stars===3?'🏆 Gold Courier':stars===2?'🥈 Silver Courier':'🥉 Bronze Courier')+
    ' · Score '+G.score+'<br>Press <b>N</b> for the next district, <b>R</b> to race your ghost again.');
  updateHud();
}
function loseRun(why){
  G.over = true; G.won = false; beep(160,0.4,'sawtooth');
  showBanner('🌧 THE CITY KEEPS ITS SECRET', '☆☆☆',
    why+'<br>Run counted: <b>'+fmt(G.elapsed)+'</b> · <b>'+G.steps+' steps</b> · '+
    Math.round(G.visited.size/(COLS*ROWS)*100)+'% mapped · keys '+G.keysGot.size+'/'+G.level.keys+
    '<br>Press <b>R</b> to try '+G.level.name+' again.');
  updateHud();
}
function showBanner(title, medals, html){
  const b = $('banner');
  b.innerHTML = '<h2>'+title+'</h2><div class="medals">'+medals+'</div><p>'+html+'</p>';
  b.style.display = 'block';
}
function stepWardens(){
  for (const w of G.wardens){
    if (G.bellTimer>0) continue;
    if (w.wait>0){ w.wait--; continue; }
    const target = w.toFar ? w.far : w.home;
    if (w.x===target[0] && w.y===target[1]){ w.toFar = !w.toFar; w.wait = 2; continue; }
    const { prev } = bfs(G.wall, w.x, w.y);
    const path = pathTo(prev, w.x, w.y, target[0], target[1]);
    if (path.length>1){ w.dir = [path[1][0]-w.x, path[1][1]-w.y]; w.x = path[1][0]; w.y = path[1][1]; }
  }
  const p = G.player;
  const near = Math.min(...G.wardens.map(w=>Math.abs(w.x-p.x)+Math.abs(w.y-p.y)));
  G.alert = Math.max(4, Math.min(98, Math.round(105 - near*13 + (G.bellTimer>0?-30:0))));
  checkWardenCatch();
}
function update(dt){
  if (!G) return;
  G.tick += dt;
  const p = G.player;
  p.px += (p.x-p.px)*Math.min(1, dt*11); p.py += (p.y-p.py)*Math.min(1, dt*11);
  for (const w of G.wardens){ w.px += (w.x-w.px)*Math.min(1, dt*7); w.py += (w.y-w.py)*Math.min(1, dt*7); }
  if (G.paused || G.over) return;
  G.elapsed += dt;
  G.oil = Math.max(0, G.oil - dt*0.55);
  if (G.bellTimer>0) G.bellTimer -= dt;
  if (G.msgT>0) G.msgT -= dt;
  G.wardenClock += dt;
  if (G.wardenClock > 0.48){ G.wardenClock = 0; stepWardens(); }
  if (G.queue.length && Math.abs(p.px-p.x)<0.08 && Math.abs(p.py-p.y)<0.08){
    const [nx,ny] = G.queue.shift(); tryMove(nx-p.x, ny-p.y);
  }
  if (G.elapsed >= G.level.limit) loseRun('The dawn flood clock ran out over '+G.level.name+'.');
  updateHud();
}
function buildLevelButtons(){
  const nav = $('levels'); nav.innerHTML = '';
  LEVELS.forEach((lv,i)=>{
    const b = document.createElement('button');
    b.innerHTML = (i+1)+'. '+lv.name+'<br>🗝×'+lv.keys+' · 👮×'+lv.wardens;
    if (i===G.levelIndex) b.className = 'active';
    b.onclick = ()=>{ newGame(i); say('🏮 District '+(i+1)+': '+lv.name+' — find '+lv.keys+' keys, reach '+lv.gate+'.'); };
    nav.appendChild(b);
  });
}
function updateHud(){
  if (!G) return;
  $('time').textContent = fmt(G.elapsed);
  $('par').textContent = 'par '+fmt(G.level.par).replace(/\.0$/,'')+' · left '+fmt(Math.max(0,G.level.limit-G.elapsed)).replace(/\.\d$/,'');
  $('steps').textContent = G.steps;
  $('bestSteps').textContent = G.best ? 'best '+G.best.steps+' · '+fmt(G.best.time) : 'best —';
  $('keys').textContent = G.keysGot.size+'/'+G.level.keys;
  const st = G.over && G.won ? starsFor() : (G.elapsed<=G.level.par?2:1);
  $('stars').textContent = '★'.repeat(st)+'☆'.repeat(3-st);
  $('score').textContent = 'score '+G.score+' · ❤×'+G.hearts;
  const pct = Math.round(G.visited.size/(COLS*ROWS)*100);
  $('mapPct').textContent = pct+'% mapped';
  const dx = G.exit[0]-G.player.x, dy = G.exit[1]-G.player.y;
  const dir = (dy<-2?'N':dy>2?'S':'') + (dx>2?'E':dx<-2?'W':'') || 'here';
  const { dist } = bfs(G.wall, G.player.x, G.player.y);
  $('compass').textContent = '🧭 Compass: '+G.level.gate+' '+dir+' · '+(dist.get(key2(G.exit[0],G.exit[1]))??'?')+' streets away';
  $('objective').innerHTML = G.msgT>0 && G.msg ? G.msg :
    '🎯 <b>'+G.level.name+'</b>: collect <b>'+G.level.keys+' brass keys</b>, dodge <b>'+G.level.wardens+
    ' wardens</b>, exit through the marked <b>'+G.level.gate+'</b> before '+fmt(G.level.limit)+'.';
  const floodPct = Math.min(100, Math.round(G.elapsed/G.level.limit*100));
  $('alert').value = G.alert; $('alertTxt').textContent = G.alert+'%';
  $('flood').value = floodPct; $('floodTxt').textContent = floodPct+'%';
  $('oil').value = Math.round(G.oil); $('oilTxt').textContent = Math.round(G.oil)+'%';
  $('btnChalk').innerHTML = '🖍 Chalk ×'+G.chalkN+' <small>C</small>';
  $('btnBell').innerHTML = '🔔 Decoy bell ×'+G.bellN+' <small>B</small>';
  $('btnOil').innerHTML = '🛢 Lantern oil ×'+G.oilN+' <small>O</small>';
}
// ---------- drawing ----------
function roundRect(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function drawProp(kind,x,y,t,seed){
  const cx=x*CELL+16, cy=y*CELL+16, h=hash(x,y,seed);
  ctx.save(); ctx.translate(cx,cy);
  if (kind==='lamp'){
    const g=ctx.createRadialGradient(0,0,2,0,0,34); g.addColorStop(0,'rgba(255,205,90,.75)'); g.addColorStop(1,'rgba(255,205,90,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,34,0,7); ctx.fill();
    ctx.strokeStyle='#2b1c10'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(0,13); ctx.lineTo(0,-8); ctx.stroke();
    ctx.fillStyle='#ffd977'; ctx.beginPath(); ctx.arc(0,-11,5+Math.sin(t*3+h*9)*0.7,0,7); ctx.fill();
    ctx.strokeStyle='#7a3c14'; ctx.lineWidth=1.5; ctx.strokeRect(-5,-16,10,10);
  } else if (kind==='crate'){
    ctx.fillStyle='#8a5a2e'; ctx.fillRect(-11,-3,14,13); ctx.fillStyle='#a8743a'; ctx.fillRect(-3,-12,13,13);
    ctx.strokeStyle='#5b3a1a'; ctx.lineWidth=1.6; ctx.strokeRect(-11,-3,14,13); ctx.strokeRect(-3,-12,13,13);
    ctx.beginPath(); ctx.moveTo(-11,-3); ctx.lineTo(3,10); ctx.moveTo(-3,-12); ctx.lineTo(10,1); ctx.stroke();
  } else if (kind==='stall'){
    ctx.fillStyle=['#c94f6d','#2e9e8a','#e08a2e','#7a5ac9'][Math.floor(h*4)];
    for(let i=0;i<4;i++){ ctx.fillStyle=i%2?'#f5ead2':['#c94f6d','#2e9e8a','#e08a2e','#7a5ac9'][Math.floor(h*4)];
      ctx.beginPath(); ctx.moveTo(-14+i*7,-12); ctx.lineTo(-7+i*7,-12); ctx.lineTo(-4+i*7,-2); ctx.lineTo(-11+i*7,-2); ctx.fill(); }
    ctx.fillStyle='#6e4420'; ctx.fillRect(-12,-2,24,12);
    for(let i=0;i<6;i++){ ctx.fillStyle=['#ffb85c','#e5484d','#9fe86b'][i%3]; ctx.beginPath(); ctx.arc(-9+i*4,3+(i%2)*4,2.4,0,7); ctx.fill(); }
  } else if (kind==='tree'){
    ctx.fillStyle='#5b3a1a'; ctx.fillRect(-2,2,4,11);
    for(let i=0;i<7;i++){ ctx.fillStyle=['#2e7a4a','#3d9e5e','#57b86b','#e08ab0'][i%4];
      ctx.beginPath(); ctx.arc(Math.cos(i*2.4)*8,-6+Math.sin(i*2.4)*6,7.5,0,7); ctx.fill(); }
    ctx.fillStyle='#ffd977'; for(let i=0;i<5;i++){ ctx.beginPath(); ctx.arc(-9+i*5,-11+(i%3)*6,1.6,0,7); ctx.fill(); }
  } else if (kind==='barrel'){
    ctx.fillStyle='#7a4a24'; ctx.beginPath(); ctx.ellipse(0,2,9,12,0,0,7); ctx.fill();
    ctx.strokeStyle='#3d2410'; ctx.lineWidth=2;
    for(const yy of [-7,1,9]){ ctx.beginPath(); ctx.ellipse(0,yy,8.6,3,0,0,Math.PI); ctx.stroke(); }
    ctx.fillStyle='#a8743a'; ctx.beginPath(); ctx.ellipse(0,-10,8,3.4,0,0,7); ctx.fill();
  } else if (kind==='shrine'){
    ctx.fillStyle='#8a8fa8'; ctx.fillRect(-10,4,20,8); ctx.fillRect(-7,-4,14,9);
    ctx.fillStyle='#c94f3d'; ctx.beginPath(); ctx.moveTo(-13,-4); ctx.lineTo(0,-15); ctx.lineTo(13,-4); ctx.fill();
    const g=ctx.createRadialGradient(0,0,1,0,0,20); g.addColorStop(0,'rgba(255,160,60,.8)'); g.addColorStop(1,'rgba(255,160,60,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,20,0,7); ctx.fill();
    ctx.fillStyle='#ffd977'; ctx.beginPath(); ctx.arc(0,0,3.4,0,7); ctx.fill();
  } else if (kind==='sign'){
    ctx.strokeStyle='#4a2e14'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(0,13); ctx.lineTo(0,-12); ctx.stroke();
    ctx.fillStyle='#e8d9ae'; roundRect(ctx,-13,-14,26,11,2); ctx.fill();
    ctx.fillStyle='#5b3a1a'; ctx.font='bold 7px Georgia'; ctx.textAlign='center';
    ctx.fillText(['TEA','INN','MAPS','BAKERY','BOOKS','SILK'][Math.floor(h*6)],0,-6);
    ctx.fillStyle='#c94f3d'; ctx.fillRect(-13,-3,26,2.4);
  } else if (kind==='flowers'){
    ctx.fillStyle='#2e5a3a'; ctx.beginPath(); ctx.ellipse(0,7,13,6,0,0,7); ctx.fill();
    for(let i=0;i<9;i++){ ctx.fillStyle=['#ff8ab0','#ffd977','#c9a0ff','#ff6b5e'][i%4];
      ctx.beginPath(); ctx.arc(-11+hash(x+i,y,5)*22,1+hash(x,y+i,6)*9,2.6,0,7); ctx.fill(); }
  } else if (kind==='cart'){
    ctx.fillStyle='#8a5a2e'; ctx.fillRect(-13,-6,26,11);
    ctx.fillStyle='#e8c97a'; for(let i=0;i<5;i++){ ctx.beginPath(); ctx.arc(-9+i*5,-8,3.6,0,7); ctx.fill(); }
    ctx.strokeStyle='#3d2410'; ctx.lineWidth=2.4;
    for(const wx of [-8,8]){ ctx.beginPath(); ctx.arc(wx,9,5,0,7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx-5,9); ctx.lineTo(wx+5,9); ctx.moveTo(wx,4); ctx.lineTo(wx,14); ctx.stroke(); }
  } else { // well
    ctx.fillStyle='#7a7f96'; ctx.beginPath(); ctx.ellipse(0,4,12,8,0,0,7); ctx.fill();
    ctx.fillStyle='#1d3a5e'; ctx.beginPath(); ctx.ellipse(0,3,9,5.6,0,0,7); ctx.fill();
    ctx.fillStyle='#9fe8ff'; ctx.beginPath(); ctx.ellipse(-3,2,3.6,1.6,-0.4,0,7); ctx.fill();
    ctx.strokeStyle='#4a2e14'; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(-10,2); ctx.lineTo(-10,-13); ctx.moveTo(10,2); ctx.lineTo(10,-13); ctx.moveTo(-12,-13); ctx.lineTo(12,-13); ctx.stroke();
    ctx.fillStyle='#a8542f'; ctx.beginPath(); ctx.moveTo(-14,-13); ctx.lineTo(0,-19); ctx.lineTo(14,-13); ctx.fill();
  }
  ctx.restore();
}
function drawFloor(x,y,t){
  const d = districtAt(x,y), px=x*CELL, py=y*CELL, h=hash(x,y,G.level.seed);
  ctx.fillStyle = G.level.floors[d]; ctx.fillRect(px,py,CELL,CELL);
  // cobblestones
  ctx.strokeStyle='rgba(255,235,200,.13)'; ctx.lineWidth=1;
  for(let i=0;i<3;i++) for(let j=0;j<3;j++){
    ctx.beginPath(); ctx.ellipse(px+6+i*10+(j%2)*3, py+6+j*10, 4.6, 3.4, h*0.6, 0, 7); ctx.stroke();
  }
  ctx.fillStyle='rgba(255,255,255,.10)';
  for(let i=0;i<6;i++) ctx.fillRect(px+hash(x+i,y,11)*30, py+hash(x,y+i,12)*30, 1.6, 1.6);
  if (h>0.86){ ctx.fillStyle='rgba(201,79,109,.30)'; ctx.fillRect(px+4,py+10,24,12);
    ctx.strokeStyle='rgba(255,217,119,.5)'; ctx.strokeRect(px+6,py+12,20,8); }
  if (G.flood.has(key2(x,y))){
    const g=ctx.createLinearGradient(px,py,px,py+CELL);
    g.addColorStop(0,'rgba(47,127,208,.78)'); g.addColorStop(1,'rgba(20,70,140,.88)');
    ctx.fillStyle=g; ctx.fillRect(px+1,py+3,CELL-2,CELL-5);
    ctx.strokeStyle='rgba(190,235,255,.85)'; ctx.lineWidth=1.6;
    for(let i=0;i<3;i++){ ctx.beginPath();
      const yy=py+9+i*8+Math.sin(t*2.4+x+i)*1.6;
      ctx.moveTo(px+4,yy); ctx.quadraticCurveTo(px+11,yy-3,px+17,yy); ctx.quadraticCurveTo(px+23,yy+3,px+29,yy); ctx.stroke(); }
    ctx.fillStyle='#dff4ff'; ctx.font='11px Georgia'; ctx.textAlign='center'; ctx.fillText('≈',px+16,py+14);
  }
  if (G.chalk.has(key2(x,y))){
    ctx.strokeStyle='#ffffff'; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(px+9,py+9); ctx.lineTo(px+23,py+23); ctx.moveTo(px+23,py+9); ctx.lineTo(px+9,py+23); ctx.stroke();
  }
}
function drawWall(x,y,t){
  const d = districtAt(x,y), px=x*CELL, py=y*CELL, h=hash(x,y,G.level.seed+40);
  ctx.fillStyle='#171233'; ctx.fillRect(px,py,CELL,CELL);
  ctx.fillStyle=G.level.roofs[d]; roundRect(ctx,px+1.5,py+1.5,CELL-3,CELL-3,4); ctx.fill();
  // roof tiles
  ctx.strokeStyle='rgba(0,0,0,.30)'; ctx.lineWidth=1;
  for(let i=1;i<4;i++){ ctx.beginPath(); ctx.moveTo(px+2,py+i*8); ctx.lineTo(px+CELL-2,py+i*8); ctx.stroke(); }
  for(let i=0;i<4;i++){ ctx.beginPath(); ctx.moveTo(px+4+i*8+(Math.floor(h*4)%2)*3,py+2); ctx.lineTo(px+4+i*8,py+CELL-2); ctx.stroke(); }
  ctx.fillStyle='rgba(255,255,255,.13)'; ctx.fillRect(px+2,py+2,CELL-4,4);
  // lit windows on the street face
  const belowOpen = y+1<ROWS && !G.wall[y+1][x];
  if (belowOpen || h>0.55){
    for(let i=0;i<2;i++){
      const wx=px+6+i*13, wy=py+17;
      const lit = hash(x+i,y,77)>0.28;
      ctx.fillStyle=lit?'#ffd977':'#241a44'; ctx.fillRect(wx,wy,8,10);
      ctx.strokeStyle='#2b1c10'; ctx.lineWidth=1.2; ctx.strokeRect(wx,wy,8,10);
      ctx.beginPath(); ctx.moveTo(wx+4,wy); ctx.lineTo(wx+4,wy+10); ctx.moveTo(wx,wy+5); ctx.lineTo(wx+8,wy+5); ctx.stroke();
      if (lit){ ctx.fillStyle='rgba(255,205,90,.20)'; ctx.beginPath(); ctx.arc(wx+4,wy+5,10,0,7); ctx.fill(); }
    }
    ctx.fillStyle=['#c94f6d','#2e9e8a','#e08a2e'][Math.floor(h*3)];
    ctx.beginPath(); ctx.moveTo(px+3,py+17); ctx.lineTo(px+29,py+17); ctx.lineTo(px+26,py+12); ctx.lineTo(px+6,py+12); ctx.fill();
  }
  if (h>0.78){ ctx.fillStyle='#5a4632'; ctx.fillRect(px+20,py+3,7,9);
    ctx.fillStyle='rgba(230,230,245,.55)';
    for(let i=0;i<3;i++){ ctx.beginPath(); ctx.arc(px+24+Math.sin(t*1.6+i*2+x)*2.4, py-1-i*5, 2.6+i*1.3, 0, 7); ctx.fill(); } }
  if (h<0.16){ ctx.fillStyle='#ffd977'; ctx.font='10px Georgia'; ctx.textAlign='center';
    ctx.fillText('✦',px+16,py+13); }
}
function label(text, tx, ty, lx, ly, color){
  ctx.font='bold 12px Georgia';
  const w=ctx.measureText(text).width+14;
  lx=Math.max(4,Math.min(864-w-4,lx)); ly=Math.max(4,Math.min(452,ly));
  ctx.strokeStyle=color; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(lx+w/2,ly+11); ctx.stroke();
  ctx.fillStyle=color; ctx.beginPath(); ctx.arc(tx,ty,3.4,0,7); ctx.fill();
  ctx.fillStyle='rgba(14,10,36,.92)'; roundRect(ctx,lx,ly,w,22,7); ctx.fill();
  ctx.strokeStyle=color; ctx.lineWidth=1.6; roundRect(ctx,lx,ly,w,22,7); ctx.stroke();
  ctx.fillStyle='#fff3cf'; ctx.textAlign='left'; ctx.fillText(text,lx+7,ly+15);
}
function draw(){
  if (!G) return;
  const t = G.tick;
  ctx.clearRect(0,0,864,480);
  for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) G.wall[y][x] ? drawWall(x,y,t) : drawFloor(x,y,t);
  for (const [k,kind] of G.props){ const [x,y]=k.split(',').map(Number); drawProp(kind,x,y,t,G.level.seed); }
  // district name signs painted across the streets, over the props
  ctx.font='bold 15px Georgia'; ctx.textAlign='center';
  const spots=[[6.5,3.5],[20,3.5],[6.5,11],[20,11]];
  G.level.districts.forEach((name,i)=>{
    const [sx,sy]=spots[i];
    ctx.fillStyle='rgba(14,10,36,.86)'; roundRect(ctx,sx*CELL-86,sy*CELL-13,172,26,9); ctx.fill();
    ctx.strokeStyle='rgba(255,217,119,.65)'; ctx.lineWidth=1.2; roundRect(ctx,sx*CELL-86,sy*CELL-13,172,26,9); ctx.stroke();
    ctx.fillStyle='rgba(255,233,180,.94)'; ctx.fillText('✦ '+name.toUpperCase()+' ✦',sx*CELL,sy*CELL+5);
  });
  // ghost of the best run (the solution route, pale) + your own trail (amber)
  ctx.lineCap='round';
  ctx.strokeStyle='rgba(207,216,255,.55)'; ctx.lineWidth=3; ctx.setLineDash([2,7]);
  ctx.beginPath();
  G.solution.forEach(([x,y],i)=>{ const cx=x*CELL+16, cy=y*CELL+16; i?ctx.lineTo(cx,cy):ctx.moveTo(cx,cy); });
  ctx.stroke(); ctx.setLineDash([]);
  if (G.trail.length>1){
    ctx.strokeStyle='rgba(255,159,67,.92)'; ctx.lineWidth=4;
    ctx.beginPath();
    G.trail.forEach(([x,y],i)=>{ const cx=x*CELL+16, cy=y*CELL+16; i?ctx.lineTo(cx,cy):ctx.moveTo(cx,cy); });
    ctx.stroke();
    ctx.fillStyle='#ffb85c';
    G.trail.forEach(([x,y],i)=>{ if(i%4===0){ ctx.beginPath(); ctx.arc(x*CELL+16,y*CELL+16,3,0,7); ctx.fill(); } });
  }
  // keys
  G.keys.forEach(([x,y],i)=>{
    if (G.keysGot.has(i)) return;
    const cx=x*CELL+16, cy=y*CELL+16+Math.sin(t*3+i*2)*2.4;
    const g=ctx.createRadialGradient(cx,cy,2,cx,cy,26);
    g.addColorStop(0,'rgba(255,217,119,.85)'); g.addColorStop(1,'rgba(255,217,119,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,26,0,7); ctx.fill();
    ctx.strokeStyle='#f2c14e'; ctx.lineWidth=3.4;
    ctx.beginPath(); ctx.arc(cx-6,cy,6,0,7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-1,cy+3); ctx.lineTo(cx+11,cy+11); ctx.moveTo(cx+7,cy+7); ctx.lineTo(cx+11,cy+4); ctx.moveTo(cx+10,cy+10); ctx.lineTo(cx+14,cy+7); ctx.stroke();
    ctx.fillStyle='#fff3cf'; ctx.font='bold 11px Georgia'; ctx.textAlign='center'; ctx.fillText('🗝',cx,cy-12);
  });
  // exit: the marked Dawn Gate
  {
    const [ex,ey]=G.exit, cx=ex*CELL+16, cy=ey*CELL+16, open=G.keysGot.size>=G.level.keys;
    const g=ctx.createRadialGradient(cx,cy,3,cx,cy,58+Math.sin(t*3.4)*7);
    g.addColorStop(0, open?'rgba(55,224,139,.85)':'rgba(255,184,92,.75)'); g.addColorStop(1,'rgba(55,224,139,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,62,0,7); ctx.fill();
    ctx.fillStyle=open?'#14532d':'#5b3410'; roundRect(ctx,cx-15,cy-15,30,30,6); ctx.fill();
    ctx.strokeStyle=open?'#37e08b':'#ffb85c'; ctx.lineWidth=3; roundRect(ctx,cx-15,cy-15,30,30,6); ctx.stroke();
    ctx.fillStyle='#eafff2'; ctx.font='bold 17px Georgia'; ctx.textAlign='center';
    ctx.fillText(open?'🌅':'🔒',cx,cy+1);
    ctx.font='bold 10.5px Georgia'; ctx.fillText('EXIT',cx,cy+12);
    ctx.strokeStyle='rgba(55,224,139,.8)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(cx,cy,21+Math.sin(t*3.4)*2.6,0,7); ctx.stroke();
  }
  // start shrine marker
  ctx.fillStyle='#9fe8d8'; ctx.font='bold 10px Georgia'; ctx.textAlign='center';
  ctx.fillText('START',G.start[0]*CELL+16,G.start[1]*CELL+29);
  // wardens with lantern vision cones
  for (const w of G.wardens){
    const cx=w.px*CELL+16, cy=w.py*CELL+16;
    const ang=Math.atan2(w.dir[1],w.dir[0]);
    const g=ctx.createRadialGradient(cx,cy,4,cx,cy,86);
    g.addColorStop(0,'rgba(255,90,80,.42)'); g.addColorStop(1,'rgba(255,90,80,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,86,ang-0.52,ang+0.52); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(cx,cy+12,10,4,0,0,7); ctx.fill();
    ctx.fillStyle='#8a1f2d'; roundRect(ctx,cx-8,cy-6,16,18,6); ctx.fill();
    ctx.fillStyle='#f2c9a0'; ctx.beginPath(); ctx.arc(cx,cy-10,7,0,7); ctx.fill();
    ctx.fillStyle='#3d0f18'; ctx.beginPath(); ctx.arc(cx,cy-13,7.6,Math.PI,0); ctx.fill();
    ctx.fillRect(cx-9,cy-14,18,3);
    ctx.fillStyle='#ffd977'; ctx.beginPath(); ctx.arc(cx+w.dir[0]*13,cy+w.dir[1]*13+3,4,0,7); ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='bold 9px Georgia'; ctx.fillText('👮',cx,cy+7);
  }
  // player: courier Mira with her lantern
  {
    const p=G.player, cx=p.px*CELL+16, cy=p.py*CELL+16;
    const g=ctx.createRadialGradient(cx,cy,3,cx,cy,G.oil>25?96:58);
    g.addColorStop(0,'rgba(255,220,120,.55)'); g.addColorStop(1,'rgba(255,220,120,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,98,0,7); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(cx,cy+13,10,4,0,0,7); ctx.fill();
    ctx.fillStyle='#147a6e'; roundRect(ctx,cx-8,cy-5,16,18,6); ctx.fill();
    ctx.fillStyle='#f2c14e'; ctx.fillRect(cx-8,cy+4,16,3.4);
    ctx.fillStyle='#f2c9a0'; ctx.beginPath(); ctx.arc(cx,cy-10,7.4,0,7); ctx.fill();
    ctx.fillStyle='#5b3410'; ctx.beginPath(); ctx.arc(cx,cy-13,7.8,Math.PI*0.95,Math.PI*2.05); ctx.fill();
    ctx.fillStyle='#e5484d'; ctx.beginPath(); ctx.arc(cx+6,cy-15,3,0,7); ctx.fill();
    const lx=cx+p.dir[0]*13, ly=cy+p.dir[1]*13+4;
    ctx.strokeStyle='#7a3c14'; ctx.lineWidth=2; ctx.strokeRect(lx-4,ly-5,8,10);
    ctx.fillStyle='#ffd977'; ctx.beginPath(); ctx.arc(lx,ly,3.2+Math.sin(t*5)*0.6,0,7); ctx.fill();
    ctx.strokeStyle='#fff3cf'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(cx,cy,15+Math.sin(t*4)*1.6,0,7); ctx.stroke();
  }
  // fog veil over streets not yet walked (the maze still shows through)
  for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++){
    if (!G.visited.has(key2(x,y))){
      ctx.fillStyle='rgba(16,18,58,.46)'; ctx.fillRect(x*CELL,y*CELL,CELL,CELL);
      if (hash(x,y,31)>0.72){ ctx.fillStyle='rgba(210,220,255,.75)';
        ctx.fillRect(x*CELL+hash(x,y,32)*28, y*CELL+hash(x,y,33)*28, 1.8, 1.8); }
    }
  }
  // in-scene annotations: everything named, every system labelled
  const [ex,ey]=G.exit;
  label('🌅 EXIT — '+G.level.gate+(G.keysGot.size>=G.level.keys?' (OPEN)':' (locked, '+G.keysGot.size+'/'+G.level.keys+' keys)'),
    ex*CELL+16, ey*CELL+16, 470, 8, '#37e08b');
  const p=G.player;
  label('🏮 YOU — courier Mira, '+G.steps+' steps, '+fmt(G.elapsed), p.px*CELL+16, p.py*CELL+16,
    Math.max(8,Math.min(560,p.px*CELL-70)), Math.min(444,p.py*CELL+38), '#ffd977');
  const nextKey=G.keys.findIndex((_,i)=>!G.keysGot.has(i));
  if (nextKey>=0){ const [kx,ky]=G.keys[nextKey];
    label('🗝 '+KEY_NAMES[nextKey], kx*CELL+16, ky*CELL+16,
      Math.max(8,Math.min(700,kx*CELL-40)), Math.max(34,ky*CELL-42), '#f2c14e'); }
  if (G.wardens.length){ const w=G.wardens[0];
    label('👮 '+w.name+' — lantern cone, alert '+G.alert+'%', w.px*CELL+16, w.py*CELL+16,
      Math.max(8,Math.min(600,w.px*CELL-60)), Math.max(34,Math.min(444,w.py*CELL-44)), '#ff8a80'); }
  const floodTile=[...G.flood][0];
  if (floodTile){ const [fx,fy]=floodTile.split(',').map(Number);
    label('🌊 flooded street — costs +1 step', fx*CELL+16, fy*CELL+16,
      Math.max(8,Math.min(620,fx*CELL-60)), Math.min(444,fy*CELL+38), '#7ac2ff'); }
  drawMinimap();
}
function drawMinimap(){
  mctx.clearRect(0,0,216,92);
  mctx.fillStyle='#0a0e24'; mctx.fillRect(0,0,216,92);
  const cw=216/COLS, ch=92/ROWS;
  for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++){
    if (!G.visited.has(key2(x,y))){
      mctx.fillStyle=hash(x,y,41)>0.6?'#141a3e':'#101636';
      mctx.fillRect(x*cw,y*ch,cw,ch); continue;
    }
    mctx.fillStyle=G.wall[y][x]?G.level.roofs[districtAt(x,y)]:'#e8d9ae';
    if (G.flood.has(key2(x,y))&&!G.wall[y][x]) mctx.fillStyle='#2f7fd0';
    mctx.fillRect(x*cw,y*ch,cw-0.4,ch-0.4);
  }
  mctx.strokeStyle='#ff9f43'; mctx.lineWidth=2; mctx.beginPath();
  G.trail.forEach(([x,y],i)=>{ const cx=(x+0.5)*cw, cy=(y+0.5)*ch; i?mctx.lineTo(cx,cy):mctx.moveTo(cx,cy); });
  mctx.stroke();
  G.keys.forEach(([x,y],i)=>{ if(!G.keysGot.has(i)){ mctx.fillStyle='#f2c14e';
    mctx.beginPath(); mctx.arc((x+0.5)*cw,(y+0.5)*ch,3.4,0,7); mctx.fill(); } });
  mctx.fillStyle='#37e08b'; mctx.fillRect(G.exit[0]*cw-1,G.exit[1]*ch-1,cw+2,ch+2);
  mctx.fillStyle='#063'; mctx.font='bold 8px Georgia'; mctx.textAlign='center';
  mctx.fillText('EXIT',(G.exit[0]+0.5)*cw,(G.exit[1]+0.5)*ch+3);
  for (const w of G.wardens){ mctx.fillStyle='#e5484d';
    mctx.beginPath(); mctx.arc((w.px+0.5)*cw,(w.py+0.5)*ch,3.6,0,7); mctx.fill(); }
  const p=G.player;
  mctx.fillStyle='#ffdf6b'; mctx.strokeStyle='#7a3c14'; mctx.lineWidth=1.6;
  mctx.beginPath(); mctx.arc((p.px+0.5)*cw,(p.py+0.5)*ch,4.6,0,7); mctx.fill(); mctx.stroke();
  mctx.strokeStyle='rgba(255,217,119,.8)'; mctx.lineWidth=1.4; mctx.strokeRect(1,1,214,90);
}
// ---------- input ----------
const DIRS={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
addEventListener('keydown',e=>{
  if (DIRS[e.code]){ e.preventDefault(); G.queue=[]; tryMove(...DIRS[e.code]); }
  else if (e.code==='KeyR') newGame(G.levelIndex);
  else if (e.code==='KeyN' && G.over) newGame(Math.min(LEVELS.length-1,G.levelIndex+1));
  else if (e.code==='KeyP'){ G.paused=!G.paused; say(G.paused?'⏸ Paused — the city holds its breath.':'▶ Running again.'); }
  else if (e.code==='KeyC') useChalk();
  else if (e.code==='KeyB') useBell();
  else if (e.code==='KeyO') useOil();
  else if (/^Digit[1-5]$/.test(e.code)) newGame(Number(e.code.slice(5))-1);
});
board.addEventListener('click',e=>{
  const r=board.getBoundingClientRect();
  const tx=Math.floor((e.clientX-r.left)/CELL), ty=Math.floor((e.clientY-r.top)/CELL);
  if (tx<0||ty<0||tx>=COLS||ty>=ROWS||G.wall[ty][tx]) return;
  const { prev } = bfs(G.wall, G.player.x, G.player.y);
  G.queue = pathTo(prev, G.player.x, G.player.y, tx, ty).slice(1);
  say('🧭 Route plotted: '+G.queue.length+' streets. Mira walks it now.');
});
function useChalk(){ if(G.chalkN>0&&!G.over){ G.chalkN--; G.chalk.add(key2(G.player.x,G.player.y));
  say('🖍 Chalk cross marked — this street is a dead end, remember it.'); beep(520); updateHud(); } }
function useBell(){ if(G.bellN>0&&!G.over){ G.bellN--; G.bellTimer=6; G.alert=Math.max(4,G.alert-34);
  say('🔔 Decoy bell rings across the roofs — wardens freeze, alert falls.'); beep(1180,0.2); updateHud(); } }
function useOil(){ if(G.oilN>0&&!G.over){ G.oilN--; G.oil=100; reveal(G.player.x,G.player.y,4);
  say('🛢 Lantern refilled — the map blooms wider around Mira.'); beep(740,0.14); updateHud(); } }
$('btnChalk').onclick=useChalk; $('btnBell').onclick=useBell; $('btnOil').onclick=useOil;
$('btnRestart').onclick=()=>newGame(G.levelIndex);
// ---------- staged screenshots (?shot=1..4): real renders, four gameplay states ----------
function stage(shot){
  const plans={1:{level:1,frac:0.55,time:48.3,keys:1,oil:72},
               2:{level:0,frac:0.24,time:19.6,keys:0,oil:88},
               3:{level:3,frac:0.84,time:96.4,keys:3,oil:54},
               4:{level:2,frac:1.0,time:88.2,keys:3,oil:63}};
  const plan=plans[shot]||plans[1];
  newGame(plan.level,true);
  const upto=Math.max(2,Math.floor(G.solution.length*plan.frac));
  G.trail=G.solution.slice(0,upto);
  const [px,py]=G.trail[G.trail.length-1];
  G.player.x=px; G.player.y=py; G.player.px=px; G.player.py=py;
  const nxt=G.solution[Math.min(G.solution.length-1,upto)];
  G.player.dir=[Math.sign(nxt[0]-px)||1,Math.sign(nxt[1]-py)];
  G.visited.clear();
  for (const [x,y] of G.trail) reveal(x,y,3);
  if (shot===4) for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++)
    if (hash(x,y,7)>0.06) G.visited.add(key2(x,y));
  G.steps=Math.round(upto*1.32)+7; G.elapsed=plan.time; G.oil=plan.oil;
  for (let i=0;i<Math.min(plan.keys,G.level.keys);i++) G.keysGot.add(i);
  G.score=plan.keys*250+Math.round(G.visited.size/4);
  G.chalk.add(key2(G.trail[Math.floor(upto/3)][0],G.trail[Math.floor(upto/3)][1]));
  G.wardens.forEach((w,i)=>{
    const spot=G.solution[Math.min(G.solution.length-1,upto+4+i*7)];
    w.x=spot[0]; w.y=spot[1]; w.px=spot[0]; w.py=spot[1]; w.dir=[-1,0];
  });
  G.alert=shot===3?71:38;
  G.tick=2.4; G.paused=true;
  if (shot===4){ G.over=true; G.won=true; G.hearts=3;
    showBanner('🌅 DAWN REACHED!','★★★',
      G.level.gate+' opened in <b>'+fmt(G.elapsed)+'</b> with <b>'+G.steps+' steps</b>, '+
      Math.round(G.visited.size/(COLS*ROWS)*100)+'% of the city mapped, 3 hearts left.<br>'+
      '🏆 Gold Courier medal · Score '+(G.score+900)+'<br>Next: Lantern Heights — 3 keys, 3 wardens, one dawn.');
  }
  updateHud(); draw();
}
const shotParam=new URLSearchParams(location.search).get('shot');
if (shotParam) stage(Number(shotParam)); else newGame(0);
let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
