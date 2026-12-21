'use strict';
// Tile indices: 0-8 characters, 9-17 dots, 18-26 bamboo, 27-30 winds, 31-33 dragons.
const names = Array.from({length:34},(_,i)=> i<9?`${i+1} Character`:i<18?`${i-8} Dot`:i<27?`${i-17} Bamboo`:['East Wind','South Wind','West Wind','North Wind','Red Dragon','Green Dragon','White Dragon'][i-27]);
const assetNames = Array.from({length:34},(_,i)=>i<9?`character-${i+1}`:i<18?`dot-${i-8}`:i<27?`bamboo-${i-17}`:['east','south','west','north','red-dragon','green-dragon','white-dragon'][i-27]);
const bonusNames=['flower-1','flower-2','flower-3','flower-4','season-1','season-2','season-3','season-4','cat','mouse','rooster','centipede'];
const honorSymbols=['東','南','西','北','中','發','白'];
const $=id=>document.getElementById(id);
let hand=[], answers=[], round=0, revealed=false, currentMode="standard";
let playlist=null, playlistPosition=0, plannedRounds=null;
// Answers are retired permanently within a game, including skipped/regenerated hands.
let answerHistory=new Set(), freeRounds=[], freePosition=-1, visibleBonus=[];
let gameInitialized=false;
const rand=n=>Math.floor(Math.random()*n);
// Number 4 in any numbered suit is never an allowed winning tile.
const isFour=i=>i<27&&i%9===3;
function shuffled(a){return [...a].sort(()=>Math.random()-.5)}
function canWin(tiles){if(tiles.length!==14)return false;const counts=Array(34).fill(0);for(const t of tiles){if(t<0||t>=34||++counts[t]>4)return false;}
  function melds(){let i=counts.findIndex(c=>c>0);if(i===-1)return true;
    if(counts[i]>=3){counts[i]-=3;if(melds()){counts[i]+=3;return true;}counts[i]+=3;}
    if(i<27&&i%9<=6&&counts[i+1]&&counts[i+2]){counts[i]--;counts[i+1]--;counts[i+2]--;if(melds()){counts[i]++;counts[i+1]++;counts[i+2]++;return true;}counts[i]++;counts[i+1]++;counts[i+2]++;}
    return false;
  }
  for(let i=0;i<34;i++)if(counts[i]>=2){counts[i]-=2;const ok=melds();counts[i]+=2;if(ok)return true;}return false;
}
function possibleWins(tiles){const counts=Array(34).fill(0);tiles.forEach(t=>counts[t]++);return Array.from({length:34},(_,i)=>i).filter(i=>counts[i]<4&&canWin([...tiles,i]));}
// Only count tai visible in the 14-tile hand. This conservative scorer intentionally
// excludes seat/round winds, bonus tiles, self-draw and concealed-hand awards.
function isExcludedSpecial(full){
 const c=Array(34).fill(0);full.forEach(t=>c[t]++);
 return (c.filter(n=>n===2).length===7 || [31,32,33].every(t=>c[t]>=3) || [27,28,29,30].every(t=>c[t]>=3) ||
   // Also avoid little-three-dragons and little-four-winds for straightforward event questions.
   ([31,32,33].filter(t=>c[t]>=3).length===2 && [31,32,33].some(t=>c[t]===2)) ||
   ([27,28,29,30].filter(t=>c[t]>=3).length===3 && [27,28,29,30].some(t=>c[t]===2)) ||
   // Other confusing limit patterns.
   full.every(t=>t>=27) || full.every(t=>t<27 && t%9===0 || t<27 && t%9===8) ||
   full.every(t=>t===32 || [19,20,21,23,25].includes(t)) ||
   (full.every(t=>t<27 && Math.floor(t/9)===Math.floor(full[0]/9)) &&
    (()=>{const a=Array(9).fill(0);full.forEach(t=>a[t%9]++);return a[0]>=3&&a[8]>=3&&a.slice(1,8).every(x=>x>=1)})())
 );
}
function conservativeTai(full){
 const c=Array(34).fill(0);full.forEach(t=>c[t]++);
 const suits=new Set(full.filter(t=>t<27).map(t=>Math.floor(t/9)));
 const fullFlush=suits.size===1 && full.every(t=>t<27);
 const halfFlush=suits.size===1 && full.some(t=>t>=27);
 const allPongs=Array.from({length:34},(_,i)=>i).some(pair=>{
   if(c[pair]<2)return false;const d=[...c];d[pair]-=2;
   return d.every(n=>n===0||n===3);
 });
 const dragonTai=[31,32,33].filter(i=>c[i]>=3).length;
 return (fullFlush?4:halfFlush?2:0)+(allPongs?2:0)+dragonTai;
}
function validCandidate(candidate,wins,excluded,minimumTai){
 if(wins.length!==1 || isFour(wins[0]) || excluded.has(wins[0]))return false;
 const full=[...candidate,wins[0]];
 return !isExcludedSpecial(full) && conservativeTai(full)>=minimumTai;
}
function minimumTaiSetting(){return Number($('minimumTai').value)||0;}
function generate(excluded=new Set(),minimumTai=0){// Construct a valid 14-tile winning hand, remove one tile, and independently validate waits.
 for(let attempt=0;attempt<30000;attempt++){
  const counts=Array(34).fill(0),full=[];
  const add=(arr)=>{const incoming=new Map();arr.forEach(i=>incoming.set(i,(incoming.get(i)||0)+1));if([...incoming].some(([i,n])=>counts[i]+n>4))return false;arr.forEach(i=>{counts[i]++;full.push(i)});return true;};
  // For one tai, vary the qualifying pattern: full flush, half flush, all pongs,
  // or a dragon pong. The scorer below still validates every completed hand.
  const taiStyle=minimumTai>=5?0:minimumTai>=1?rand(4):-1;
  const suit=rand(3),dragon=31+rand(3);
  let pairTile;
  if(taiStyle===0)pairTile=suit*9+rand(9); // Full flush
  else if(taiStyle===1)pairTile=27+rand(4); // Half flush: honor pair plus one numbered suit
  else if(taiStyle===3)pairTile=rand(34); // Dragon pong is forced below
  else pairTile=rand(34);
  if(!add([pairTile]))continue;const pair=full[0];if(!add([pair]))continue;
  let ok=true;for(let j=0;j<4;j++){
    let made=false;for(let k=0;k<100;k++){
      const sequence=minimumTai>=5?Math.random()<.15:Math.random()<.67;let meld;
      if(taiStyle===2){const t=rand(34);meld=[t,t,t];}
      else if(taiStyle===3&&j===0){meld=[dragon,dragon,dragon];}
      else if(taiStyle===0||taiStyle===1){
        const start=rand(7),t=suit*9+rand(9);
        meld=sequence?[suit*9+start,suit*9+start+1,suit*9+start+2]:[t,t,t];
      }else if(sequence){const s=rand(3),start=rand(7);meld=[s*9+start,s*9+start+1,s*9+start+2];}
      else{const t=rand(34);meld=[t,t,t];}
      if(add(meld)){made=true;break;}
    }if(!made){ok=false;break;}
  }
  if(!ok)continue;const missing=rand(14);const candidate=[...full];candidate.splice(missing,1);const wins=possibleWins(candidate);
  if(validCandidate(candidate,wins,excluded,minimumTai))return {hand:candidate.sort((a,b)=>a-b),wins};
 }throw Error('Could not find another unique valid hand with these rules. Try lowering minimum tai or start a new game.');
}
// Red flowers 1-4, then blue seasons 1-4; display by number, then colour (red before blue).
function flowerSort(a,b){return ((a-34)%4-(b-34)%4) || (Math.floor((a-34)/4)-Math.floor((b-34)/4));}
function eligibleSpecial(mode){return mode==='hua'?[34,35,36,38,39,40]:[42,43,44,45];}
function modeCapacity(mode,used){return eligibleSpecial(mode).filter(t=>!used.has(t)).length;}
function generateSpecial(mode,excluded=new Set()){
 // Hua Hu: seven of eight distinct flowers/seasons, waiting on the eighth.
 // Animal win: three of four distinct animals, waiting on the fourth.
 const pool=mode==='hua'?Array.from({length:8},(_,j)=>34+j):Array.from({length:4},(_,j)=>42+j);
 const available=pool.filter(t=>!excluded.has(t) && (mode!=='hua' || ![37,41].includes(t)));if(!available.length)throw Error(`No unused ${mode} winning tiles remain`);const answer=available[rand(available.length)];const missing=pool.indexOf(answer);
 return {hand:pool.filter((_,j)=>j!==missing).sort(flowerSort),wins:[answer]};
}
function tileNode(i){
 const node=document.createElement('div');node.className='tile '+(i>=34?'bonus':i<9?'character':i<18?'dot':i<27?'bamboo':'honor')+' image-loading';
 node.setAttribute('role','img');node.setAttribute('aria-label',i>=34?bonusNames[i-34]:names[i]);
 const key=i>=34?bonusNames[i-34]:assetNames[i],img=document.createElement('img');
 img.className='tile-art';img.alt=i>=34?bonusNames[i-34]:names[i];img.decoding='async';
 img.onload=()=>{node.classList.remove('image-loading');node.classList.add('image-loaded');symbol.remove();suit.remove()};
 img.onerror=()=>{node.classList.remove('image-loading');img.remove()};
 img.src=`assets/${key}.${i>=42?'svg':'png'}`;
 const symbol=document.createElement('span');symbol.className='symbol';symbol.textContent=i>=34?bonusNames[i-34]:names[i];
 const suit=document.createElement('span');suit.className='suit';suit.textContent=i>=34?'BONUS':i<9?'WAN':i<18?'DOT':i<27?'BAMBOO':'HONOR';
 node.append(img,symbol,suit);
 if(i>=34&&i<=41){const tag=document.createElement('span');tag.className='flower-label '+(i<=37?'red-flower':'blue-season');tag.textContent=`${(i-34)%4+1} \u00b7 ${i<=37?'RED':'BLUE'}`;node.append(tag)}
 return node;
}
function warmTileAssets(){
 const paths=[...assetNames.map(name=>`assets/${name}.png`),...bonusNames.slice(0,8).map(name=>`assets/${name}.png`),...bonusNames.slice(8).map(name=>`assets/${name}.svg`)];
 paths.forEach(src=>{const image=new Image();image.decoding='async';image.src=src});
}
function generateFor(mode, excluded=new Set()) {return mode==='standard'?generate(excluded,minimumTaiSetting()):generateSpecial(mode,excluded);}
function availableStandardAnswers(excluded){return Array.from({length:34},(_,i)=>i).filter(i=>!isFour(i)&&!excluded.has(i));}
function availableForRegeneration(mode,excluded){return mode==='standard'?availableStandardAnswers(excluded).length:modeCapacity('hua',excluded)+modeCapacity('animals',excluded);}
function notice(message=''){$('gameNotice').textContent=message;}
function refreshRegenerate(){
 const remaining=availableForRegeneration(currentMode,answerHistory);
 $('skip').disabled=remaining===0;
 $('skip').title=remaining===0?'No unused winning tiles remain in this game':'Regenerate without consuming a round';
 if(remaining===0)notice('All unique winning tiles for this category have been used. Continue to the next round or start a new game.');
}

// For bonus rounds only, automatically use the other bonus category if answers run out.
function generateAvailable(mode,excluded){
 let actual=mode;
 if(mode==='hua'||mode==='animals'){
   if(modeCapacity(mode,excluded)===0){actual=mode==='hua'?'animals':'hua';}
   if(modeCapacity(actual,excluded)===0)throw Error('All 10 eligible flower/animal answers have already been used or reserved. No unique replacement remains.');
 }
 return {mode:actual,game:generateFor(actual,excluded)};
}
function sortDisplayedHand(mode,tiles){return mode==='hua'?[...tiles].sort(flowerSort):[...tiles];}

function showRound(mode,g,roundRevealed=false){
 clearCelebration();
 currentMode=mode;hand=sortDisplayedHand(mode,g.hand);answers=g.wins;revealed=false;
 $('round').textContent=String(playlist?playlistPosition+1:freePosition+1).padStart(2,'0');
 $('answer').classList.add('hidden');$('hand').replaceChildren(...hand.map(tileNode));
 $('hand').classList.toggle('flower-hand',mode==='hua');$('hand').classList.toggle('animal-hand',mode==='animals');
 const modeLabel={standard:'4 sets + pair',hua:'花胡 · Hua Hu',animals:'4 Animals'};
 $('modeLabel').textContent=modeLabel[mode];
 $('question').textContent=mode==='standard'?'What is the winning tile, and who has it? · 胡牌是哪一张？谁拿到了？':mode==='hua'?'Who has the missing flower or season? · 谁拿到了最后一张花牌？':'Who has the fourth animal? · 谁拿到了第四张动物牌？';
 if(mode==='standard'&&$('bonus').checked){if(!visibleBonus.length)visibleBonus=shuffled(bonusNames.map((_,i)=>34+i)).slice(0,2);visibleBonus.forEach(i=>$('hand').append(tileNode(i)));}
 if(roundRevealed)reveal();
 $('back').disabled=playlist?playlistPosition===0:freePosition<=0;
 notice();refreshRegenerate();updatePlaylistStatus();
}
function clearCelebration(){
 const layer=$('celebration');if(layer){layer.replaceChildren();layer.classList.remove('active');}
 document.body.classList.remove('game-finished');
 const finale=$('finale');if(finale)finale.classList.add('hidden');
}
function startCelebration(){
 clearCelebration();document.body.classList.add('game-finished');
 const layer=$('celebration');if(!layer)return;
 layer.classList.add('active');
 if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const palette=['#dc7394','#e8bc53','#6fae9a','#a5a0d8','#f0a56e','#fff0c5'];
 const fragment=document.createDocumentFragment();
 for(let i=0;i<105;i++){
  const piece=document.createElement('span');piece.className='confetti';
  piece.style.setProperty('--x',((i*37)%100)+'%');
  piece.style.setProperty('--drift',(((i*61)%240)-120)+'px');
  piece.style.setProperty('--duration',(4+(i%7)*.35)+'s');
  piece.style.setProperty('--delay',(-((i*17)%45)/10)+'s');
  piece.style.setProperty('--color',palette[i%palette.length]);
  piece.style.setProperty('--turn',((i*83)%1080)+'deg');
  fragment.appendChild(piece);
 }
 layer.appendChild(fragment);
}
function finish(){
 startCelebration();
 $('hand').replaceChildren();$('finale').classList.remove('hidden');$('question').textContent='';$('answer').classList.add('hidden');$('modeLabel').textContent='Finished';$('reveal').disabled=true;$('next').disabled=true;$('skip').disabled=true;notice();$('back').disabled=playlist?playlistPosition===0:freePosition<=0;updatePlaylistStatus();
}
function next(){
 if(playlist){
  if(playlistPosition>=plannedRounds.length-1){playlistPosition=plannedRounds.length;finish();return;}
  playlistPosition++;$('reveal').disabled=false;$('next').disabled=false;$('skip').disabled=false;
  const entry=plannedRounds[playlistPosition];visibleBonus=[];showRound(entry.mode,entry.game,entry.revealed);
 }else{
  if(freePosition<freeRounds.length-1){
    freePosition++;const e=freeRounds[freePosition];visibleBonus=[];showRound(e.mode,e.game,e.revealed);return;
  }
  const selection=$('mode').value, requested=selection==='mixed'?['standard','hua','animals'][rand(3)]:selection;
  try{
    const e=generateAvailable(requested,answerHistory);answerHistory.add(e.game.wins[0]);
    freeRounds.push({...e,revealed:false});freePosition=freeRounds.length-1;
    $('reveal').disabled=false;$('next').disabled=false;$('skip').disabled=false;visibleBonus=[];showRound(e.mode,e.game);
  }catch(error){notice(error.message);}
 }
}
function back(){
 if(playlist){if(playlistPosition===0)return;
   if(playlistPosition>=plannedRounds.length)playlistPosition=plannedRounds.length-1;else playlistPosition--;
   const e=plannedRounds[playlistPosition];$('reveal').disabled=false;$('next').disabled=false;$('skip').disabled=false;visibleBonus=[];showRound(e.mode,e.game,e.revealed);
 }else{if(freePosition<=0)return;freePosition--;const e=freeRounds[freePosition];visibleBonus=[];showRound(e.mode,e.game,e.revealed);}
}
function skip(){
 if(playlist){
  if(playlistPosition>=plannedRounds.length)return;
  const entry=plannedRounds[playlistPosition];
  try{
   // Reserved winners elsewhere AND every previous/regenerated winning answer are unavailable.
   const e=generateAvailable(entry.mode,answerHistory);
   answerHistory.add(e.game.wins[0]);entry.mode=e.mode;entry.game=e.game;entry.revealed=false;playlist[playlistPosition]=e.mode;
   visibleBonus=[];showRound(entry.mode,entry.game);
  }catch(error){notice('Cannot regenerate: '+error.message);refreshRegenerate();}
 }else{
  try{
   const e=generateAvailable(currentMode,answerHistory);
   answerHistory.add(e.game.wins[0]);freeRounds=freeRounds.slice(0,freePosition+1);
   freeRounds[freePosition]={...e,revealed:false};visibleBonus=[];showRound(e.mode,e.game);
  }catch(error){notice('Cannot regenerate: '+error.message);refreshRegenerate();}
 }
}
function reveal(){revealed=true;if(playlist&&plannedRounds?.[playlistPosition])plannedRounds[playlistPosition].revealed=true;else if(freeRounds[freePosition])freeRounds[freePosition].revealed=true;const box=$('answer');box.classList.toggle('animal-answer',currentMode==='animals');box.replaceChildren();const heading=document.createElement('strong');heading.textContent='Winning tile';const tiles=document.createElement('div');tiles.className='winning';answers.forEach(i=>tiles.append(tileNode(i)));const p=document.createElement('p');p.textContent=currentMode==='standard'?'All guests holding this tile win a prize!':currentMode==='hua'?'The eighth distinct flower/season completes Hua Hu (花胡).':'The fourth distinct animal completes the animal set.';box.append(heading,tiles,p);box.classList.remove('hidden');}
$('reveal').onclick=reveal;$('next').onclick=next;$('skip').onclick=skip;$('back').onclick=back;
$('minimumTai').onchange=()=>{if(playlist){alert('Start planned game again to apply the changed minimum tai.');}else if(currentMode==='standard'){skip();}};
$('bonus').onchange=()=>{if(hand.length){const wasRevealed=revealed;showRound(currentMode,{hand,wins:answers},wasRevealed);}};
$('mode').onchange=()=>{playlist=null;plannedRounds=null;round=0;answerHistory.clear();freeRounds=[];freePosition=-1;updatePlaylistStatus();next();};
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.();};
function updatePlaylistStatus(){
 const el=$('playlistStatus');if(!playlist){el.textContent='Free play mode — unlimited rounds';return;}
 const remaining=playlist.slice(Math.min(playlistPosition+1,playlist.length));const counts={standard:0,hua:0,animals:0};remaining.forEach(m=>counts[m]++);
 el.textContent=`Round ${Math.min(playlistPosition+1,playlist.length)} of ${playlist.length} · Remaining: ${counts.hua} Hua Hu, ${counts.animals} Animal, ${counts.standard} Normal`;
}
$('applyPlaylist').onclick=()=>{
 const read=id=>{const n=Number($(id).value);return Number.isInteger(n)&&n>=0&&n<=100?n:null;};
 const hua=read('countHua'),animals=read('countAnimals'),standard=read('countStandard');
 if([hua,animals,standard].some(n=>n===null)){alert('Enter whole numbers between 0 and 100.');return;}
 if(hua+animals+standard===0){alert('Choose at least one round.');return;}
 if(hua+animals>10||standard>31){alert('Maximum 10 combined bonus rounds (6 eligible Hua Hu and 4 Animal winning tiles) and 31 Normal rounds. The app can switch between Hua Hu and Animal when a category runs out.');return;}
 const plan=shuffled([...Array(hua).fill('hua'),...Array(animals).fill('animals'),...Array(standard).fill('standard')]);
 try{
  const used=new Set(), generated=[];
  // Start with the limited category first; otherwise randomly filling an alternate category
  // can consume answers needed for the rest of the plan. Planned order is still shuffled.
  const standardPlan=plan.filter(x=>x==='standard'), bonusPlan=plan.filter(x=>x!=='standard');
  const staged=new Map();
  for(const mode of [...bonusPlan.sort((a,b)=>modeCapacity(a,used)-modeCapacity(b,used)),...standardPlan]){
    const entry=generateAvailable(mode,used);used.add(entry.game.wins[0]);
    if(!staged.has(mode))staged.set(mode,[]);staged.get(mode).push({...entry,revealed:false});
  }
  for(const mode of plan)generated.push(staged.get(mode).shift());
  playlist=generated.map(e=>e.mode);plannedRounds=generated;playlistPosition=0;round=0;answerHistory=used;freeRounds=[];freePosition=-1;visibleBonus=[];
  $('reveal').disabled=false;$('next').disabled=false;$('skip').disabled=false;showRound(generated[0].mode,generated[0].game);gameInitialized=true;
 }catch(e){alert('Unable to prepare unique winning tiles: '+e.message);}
};
$('exitPlaylist').onclick=()=>{playlist=null;plannedRounds=null;round=0;answerHistory.clear();freeRounds=[];freePosition=-1;visibleBonus=[];next();};
// Planned game is applied automatically on page load.

// Editable wedding header; browser-local storage keeps the setup between sessions.
const weddingDefaults={bride:'Si Ching',groom:'Jun Yuan',date:'2026-12-26',title:'Wedding Game 2: Luck in Mahjong'};
function readWedding(){try{return {...weddingDefaults,...JSON.parse(localStorage.getItem('mahjongWeddingDetails')||'{}')}}catch{return {...weddingDefaults}}}
function renderWedding(w){
 $('coupleNames').textContent=`${w.groom||'Groom'} & ${w.bride||'Bride'}`;
 const d=/^\d{4}-\d{2}-\d{2}$/.test(w.date)?new Date(w.date+'T12:00:00'):null;
 $('weddingDate').textContent=d&&!isNaN(d)?d.toLocaleDateString('en-SG',{day:'numeric',month:'long',year:'numeric'}):'';
 document.querySelector('.wedding-header h1').textContent=w.title||weddingDefaults.title;
 document.title=w.title||weddingDefaults.title;
}
function fillWedding(w){$('brideName').value=w.bride;$('groomName').value=w.groom;$('dateInput').value=w.date;$('gameTitle').value=w.title;renderWedding(w)}
$('saveWedding').onclick=()=>{const w={bride:$('brideName').value.trim(),groom:$('groomName').value.trim(),date:$('dateInput').value,title:$('gameTitle').value.trim()};if(!w.bride||!w.groom||!w.title){alert('Please enter both names and the game title.');return;}try{localStorage.setItem('mahjongWeddingDetails',JSON.stringify(w))}catch{}renderWedding(w);};
$('resetWedding').onclick=()=>{try{localStorage.removeItem('mahjongWeddingDetails')}catch{}fillWedding(weddingDefaults)};
fillWedding(readWedding());
warmTileAssets();
$('applyPlaylist').click();
