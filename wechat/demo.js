// In-memory records for DevTools without a registered AppID. No cloud calls.
const {library}=require('./catalog')
function sample(){
 const member={name:'体验社员',av:3,subs:['g0'],wallet:{balance:0},notes:[]}
 const events=[['g12','梧桐桌游馆 · A06',8,5],['g13','山谷咖啡 · 包间',10,10],['g0','周末客厅 · 2 号桌',4,3],['g16','青禾书屋',6,3]].map(([gid,place,cap,count],i)=>({
  gid,place,cap,id:'demo'+i,start:Math.ceil(Date.now()/3600000)*3600000+(3+24*i)*3600000,
  duration:120,note:'新朋友也欢迎，开局前会讲规则。',index:-1,
  players:Array.from({length:count},(_,j)=>({av:(i+j)%12,name:'玩家'+(j+1),special:j?'':i%2?'nailong-christmas':'star-fox'}))
 }))
 return {games:library.slice(),events,me:member}
}
function play(state,a){
 const {events,me}=state
 const ev=events.find(e=>e.id===a.id)
 if(a.type==='sub')me.subs=a.on?[a.gid].concat(me.subs.filter(id=>id!==a.gid)):me.subs.filter(id=>id!==a.gid)
 if(a.type==='create')events.unshift({...a,id:'demo'+Date.now(),index:0,players:[me]})
 if(a.type==='join'&&ev&&ev.index===-1){ev.index=ev.players.length;ev.players.push(me)}
 if(a.type==='leave'&&ev&&ev.index>0){ev.players.splice(ev.index,1);ev.index=-1}
 if(a.type==='cancel'&&ev&&ev.index===0)state.events=events.filter(e=>e!==ev)
 if(a.type==='add'){
  if(state.games.some(g=>a.name.toLowerCase()===g.name.toLowerCase()))throw Error('仓库已有同名桌游')
  state.games.unshift({...a,id:'local'+Date.now(),art:library[a.art].art})
 }
 if(a.type==='profile'){me.name=a.name;me.av=a.av}
 if(a.type==='read')me.read=Date.now()
 return state
}
module.exports={sample,play}
