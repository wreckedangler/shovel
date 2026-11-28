const TITLES = {
  'V-1':'Westschacht', 'V-2':'Gegenprobe', 'V-3':'Archiv der Rose',
  'V-4':'Archiv der Welle','V-5':'Archiv der Krone','V-6':'Turmgalerie',
};
export const trialIds = Object.keys(TITLES);
export const archiveIds = ['V-3','V-4','V-5'];
export const trialHint = {
  'V-1':'Pralle ohne Bodenberührung von den drei Rädern nach rechts ab. Lande hinter dem dritten Rad.',
  'V-2':'Nimm die geliehene Gegensonne. Pralle nach links über drei Räder und fange bei der Landung einen Pfeil.',
  'V-3':'Hole das Rosenfragment über den niedrigen Stufen und erreiche die Fahne.',
  'V-4':'Das Wellenfragment liegt über dem Sprungpilz. Bring es zur Fahne.',
  'V-5':'Folge den versetzten Plattformen zum Kronenfragment und zur Fahne.',
  'V-6':'Schlage die drei Glocken in Reihenfolge: erste von links, zweite von rechts, dritte von links.',
};
export function trialOpen(id,D) {
  if(id==='V-1') return !!D.cleared['4-10'];
  if(id==='V-2') return !!D.cleared['V-1'];
  if(id==='V-6') return archiveIds.every(i=>D.cleared[i]) && !!D.pieces?.wk_giebel;
  return trialIds.includes(id) && !!D.cleared['D-6'] && !!D.cleared['D-7'];
}
function room(id){
  const rows=Array.from({length:14},(_,y)=>Array(34).fill(y>=11?'#':'.'));
  const put=(x,y,s)=>{for(const c of s)rows[y][x++]=c;};
  const reverse=id==='V-2';
  put(reverse?30:2,10,'P');put(reverse?2:31,10,'E');
  if(id==='V-1'||reverse) for(const x of [12,15,18])put(x,10,'z');
  if(id==='V-3'){put(9,9,'===');put(13,7,'===');put(14,6,'O');}
  if(id==='V-4'){put(12,10,'B');put(15,6,'====');put(17,5,'O');}
  if(id==='V-5'){put(8,9,'===');put(12,7,'===');put(16,5,'===');put(17,4,'O');}
  return {id,name:TITLES[id],trial:true,theme:reverse||id==='V-1'?'bau':'glocke',map:rows.map(r=>r.join('')),par:120,signs:[],secret:true};
}
export const trialRooms=Object.fromEntries(trialIds.map(id=>[id,room(id)]));
export function trialTick(g){
  const id=g.level.id,p=g.p,s=g.trialState||(g.trialState={n:0,ready:false,last:0});
  if(s.ready)return;
  if(id==='V-1'||id==='V-2'){
    const dir=id==='V-1'?1:-1;
    const target=(dir===1?12+s.n*3:18-s.n*3)*16+8;
    if(s.n<3&&g.events.some(e=>e.name==='bounce')&&Math.abs(p.x+p.w/2-target)<14){
      s.n++;g.num(p.x,p.y-6,s.n+'/3','#ffcd82');
    }
    if(p.onGround){
      const landedBeyond=dir===1?p.x+p.w/2>18*16+12:p.x+p.w/2<12*16;
      if(s.n===3&&landedBeyond){
        if(dir===1||g.sx?.caughtSun===g.frame)s.ready=true;
        else if(g.sx?.sunGuard>0)return;
      }
      s.n=0;
    }
  } else if(id==='V-6'){
    const x=(9+s.n*7)*16,y=10*16+4,face=s.n===1?-1:1;
    if(p.atk>0&&p.atk<=p.atkLen*.75&&p.atk>=p.atkLen*.3&&p.face===face&&
      (x-p.x-p.w/2)*face>0&&Math.abs(x-p.x-p.w/2)<g.reach+8&&Math.abs(y-p.y-7)<14&&s.last!==p.hits){
      s.last=p.hits;s.n++;g.ev('chime');g.num(x,y-10,s.n+'/3','#96edeb');s.ready=s.n===3;
    }
  } else s.ready=g.coins.length>0;
  if(s.ready)g.banner={text:'SIEGEL OFFEN',sub:'Zur Fahne',col:'#9affd8',t:90};
}
export function drawTrial(x,g){
  if(archiveIds.includes(g.level.id)){
    const coin=g.ents.find(e=>e.type==='coin'&&!e.dead);
    if(!coin)return;
    const index=archiveIds.indexOf(g.level.id);
    const glass=[['..x..','.xxx.','xx.xx','.xxx.','..x..'],['.....','..xxx','.xx..','xx..x','..xxx'],['x.x.x','xxxxx','.xxx.','.xxx.','.....']][index];
    x.fillStyle='#253544';x.fillRect(coin.x,coin.y,12,12);
    x.fillStyle=['#ff95af','#82e6df','#ffdb78'][index];
    glass.forEach((row,y)=>[...row].forEach((c,i)=>{if(c==='x')x.fillRect(coin.x+1+i*2,coin.y+1+y*2,2,2);}));
    return;
  }
  if(g.level.id!=='V-6')return;
  for(let i=0;i<3;i++){
    const anchor=(9+i*7)*16,py=10*16+4,px=anchor+Math.round(Math.sin(g.frame/18+i)*2);
    x.fillStyle='#826844';x.fillRect(anchor,py-14,1,9);
    x.fillStyle=i<(g.trialState?.n||0)?'#67d4af':'#edbf66';
    x.fillRect(px-3,py-5,6,7);x.fillRect(px-5,py+2,10,2);x.fillRect(px-1,py+4,2,2);
    const side=i===1?1:-1;
    x.fillRect(anchor+side*11,py+9,1,3);x.fillRect(anchor+side*12,py+8,1,5);
  }
}
