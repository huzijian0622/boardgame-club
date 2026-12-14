import QRCode from 'qrcode'
import {Home,Boxes,CalendarCheck,Heart as Like} from 'lucide-react'
import React,{useState,useEffect,useRef,useCallback} from 'react'
import {createRoot} from 'react-dom/client'
import {Plus,Search,SlidersHorizontal,CalendarDays,LayoutGrid,List,Heart,Dices,Bell,Check,CalendarCheck2,UsersRound,Clock3,ChevronDown,RotateCw,X,Grid2X2,LoaderCircle,Layers3,ArrowDownWideNarrow,Store} from 'lucide-react'
import {ctx,useClub,Avatar,GameMeta,EventMeta,Empty,Category,Drop,icons,categories,week} from './ui.jsx'
import {dateKey,day,playReward,winReward} from './data.js'
import {Popups} from './popups.jsx'
import {CoverWall} from './cover-wall.jsx'
import './style.css'
import './scene.css'
import {Opening} from './opening.jsx'
import {preview,walletKey,initialWallet,displayRoster,spiritById} from './spirits.js'
import './vault.css'
const tabs=['组局大厅','桌游仓库','我的预约','我的订阅']
const pages=['lobby','library','schedule','subscriptions']
const defaults={cat:0,query:'',time:0,level:0,duration:0,only:false,count:0,date:'',sort:0}
const navFromUrl=()=>Math.max(0,pages.indexOf(location.hash.slice(1)))
import {guest} from './guest.js'
import {hosted,cloud} from './account.jsx'
function Root(){
 // Let invitations and bookmarks open straight to their destination.
 const [entrance,setEntrance]=useState(()=>preview||location.hash||new URLSearchParams(location.search).get('event')?'done':'intro')
 const enter=useCallback(()=>setEntrance('leaving'),[])
 useEffect(()=>{
  if(entrance==='intro'){
   window.addEventListener('hashchange',enter)
   return ()=>window.removeEventListener('hashchange',enter)
  }
  if(entrance==='leaving'){
   const delay=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:440
   const timeout=setTimeout(()=>setEntrance('done'),delay)
   return ()=>clearTimeout(timeout)
  }
 },[entrance,enter])
 const [online,switchMode]=useState(()=>{
  try{return hosted&&localStorage.getItem('club.member')==='yes'}catch{return false}
 })
 const initial=useRef(null)
 function change(value){
  try{
   if(value)localStorage.setItem('club.member','yes')
   else localStorage.removeItem('club.member')
  }catch{}
  initial.current=value||null
  switchMode(!!value)
 }
 return <>
  {entrance!=='intro'&&<App key={String(online)} online={online} initial={initial.current} change={change}/>}
  {entrance!=='done'&&<Opening enter={enter} leaving={entrance==='leaving'}/>}
 </>
}
function App({online,change,initial}){
 const latest=useRef(null)
 async function connect(verify,token,verified){
  if(locked.current)return
  locked.current=true;setBusy(true)
  try{
   const client=await cloud()
   if(verify){
    try{await verify(token)}
    catch{return '验证码无效或已过期，请重新获取。'}
    verified()
   }
   const result=await client.sync()
   if(!result?.me)return result?.error||'共享大厅暂时无法连接'
   change(result)
  }catch{return '无法加载登录服务，请刷新页面后重试。（CLIENT）'}
  finally{locked.current=false;setBusy(false)}
 }
 async function logout(){
  if(locked.current)return
  locked.current=true;setBusy(true)
  try{await (await cloud()).logout();change(false)}catch{say('无法退出当前账号，请检查网络后重试。')}
  finally{locked.current=false;setBusy(false)}
 }
 const [data,setData]=useState(null),[page,setPage]=useState(navFromUrl),[modal,setModal]=useState(()=>preview&&!location.hash?{kind:'mall'}:null),[toast,setToast]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [filters,setFilters]=useState(defaults),[list,setList]=useState(false),[tab,setTab]=useState(0)
 const [now,setNow]=useState(Date.now())
 const [wallet,setWallet]=useState(initialWallet)
 const roster=React.useMemo(()=>displayRoster(data,wallet.equipped),[data,wallet.equipped])
 function equip(id){
  if(id&&(!spiritById(id)||!wallet.redeemed.some(x=>x.id===id)))return
  setWallet(w=>({...w,equipped:id||null}))
 }
 const locked=useRef(false),timer=useRef(),first=useRef(true)
 const say=useCallback(text=>{clearTimeout(timer.current);setToast(text);timer.current=setTimeout(()=>setToast(''),2900)},[])
 useEffect(()=>{
  try{localStorage.setItem(walletKey,JSON.stringify(wallet))}
  catch{say('浏览器未能保存商城记录')}
 },[wallet,say])
 const refresh=useCallback(async action=>{
  try{
   const next=initial&&first.current&&!action?initial:online?await (await cloud()).sync(action,latest.current):guest(action)
   if(next?.error)throw Error(next.error)
   if(next?.unchanged){setError('');setNow(Date.now());return}
   if(!next?.me)throw Error('共享大厅暂不可用')
   latest.current=Math.max(latest.current||0,next.rev)
   setData(prev=>prev?.rev>=next.rev?prev:next)
   setError('');setNow(Date.now())
   if(first.current){
    first.current=false
    const id=new URLSearchParams(location.search).get('event')
    if(id&&hosted&&!online&&!id.startsWith('demo'))setModal({kind:'account'})
    else if(id){
     if(next.events.some(e=>e.id===id))setModal({kind:'event',id})
     else say('该组局已取消或不存在')
     history.replaceState(null,'',location.pathname+location.hash)
    }
   }
   return next
  }catch(e){const text=online&&(!e?.message||!/[一-龥]/.test(e.message))?'同步失败，请检查网络或重新登录':e instanceof TypeError?'网络连接失败，请稍后重试':e.message
   if(action)say(text);else setError(text);return null}
 },[])
 useEffect(()=>{
  refresh()
  const sync=()=>{if(!document.hidden&&!locked.current)refresh()}
  const int=setInterval(sync,online?10000:25000)
  const go=()=>{setPage(navFromUrl());setTab(0);setFilters(defaults);setModal(null);window.scrollTo(0,0)}
  window.addEventListener('hashchange',go);window.addEventListener('focus',sync)
  return ()=>{clearInterval(int);window.removeEventListener('focus',sync);window.removeEventListener('hashchange',go)}
 },[])
 function nav(i){
  if(locked.current)return
  if(location.hash!=='#'+pages[i])location.hash=pages[i]
  setPage(i);setFilters(defaults);setTab(0);setModal(null);window.scrollTo({top:0,behavior:'instant'})
 }
 async function send(action){
  if(locked.current)return
  locked.current=true;setBusy(true)
  try{return await refresh(action)}finally{locked.current=false;setBusy(false)}
 }
 const open=(kind,props={})=>setModal({kind,...props})
 const close=()=>{if(!locked.current)setModal(null)}
 const update=values=>setFilters(f=>({...f,...values}))
 async function toggle(g){
  const on=!data.me.subs.includes(g.id)
  if(await send({type:'sub',gid:g.id,on}))say(on?'已订阅《'+g.name+'》，有新局时会通知你':'已取消订阅《'+g.name+'》')
 }
 const unread=data?.me.notes.some(n=>n.at>(data.me.read||0))
 const getGame=id=>data?.games.find(g=>g.id===id)
 const upcoming=(data?.events||[]).filter(e=>e.start>now).sort((a,b)=>a.start-b.start)
 function random(){
  const available=upcoming.filter(e=>e.players.length<e.cap&&e.index===-1)
  if(!available.length){say('暂时没有可加入的空位，来发起一局吧');return}
  const pool=available.length>1?available.filter(e=>e.id!==modal?.id):available
  open('event',{id:pool[Math.floor(Math.random()*pool.length)].id,random:true})
 }
 function settle(id,kind){
  const played=wallet.played.includes(id),won=wallet.won.includes(id)
  if(kind==='win'&&won)return say('这场获胜奖励已经领过了')
  if(kind==='play'&&played)return say('这场参与奖励已经领过了')
  const gain=(kind==='win'?(played?0:playReward)+winReward:playReward)
  setWallet(w=>{
   const hadPlay=w.played.includes(id),hadWin=w.won.includes(id)
   if(kind==='play'&&hadPlay)return w
   if(kind==='win'&&hadWin)return w
   const add=(kind==='win'?(hadPlay?0:playReward)+winReward:playReward)
   return {...w,balance:w.balance+add,played:hadPlay?w.played:[...w.played,id],won:kind==='win'&&!hadWin?[...w.won,id]:w.won}
  })
  say(kind==='win'?(played?'本场获胜，获得 '+winReward+' 铜币':'参加并获胜，获得 '+gain+' 铜币'):'参加过这场，获得 '+playReward+' 铜币')
 }
 function drop(id){
  const back=(wallet.played.includes(id)?playReward:0)+(wallet.won.includes(id)?winReward:0)
  if(!back)return 0
  setWallet(w=>{
   const n=(w.played.includes(id)?playReward:0)+(w.won.includes(id)?winReward:0)
   if(!n)return w
   return {...w,balance:Math.max(0,w.balance-n),played:w.played.filter(x=>x!==id),won:w.won.filter(x=>x!==id)}
  })
  return back
 }
 function redeem(prize){
  const owned=wallet.redeemed.filter(x=>x.id===prize.id).length
  if(owned>=prize.stock){say('这件奖品已经兑完');return false}
  if(wallet.balance<prize.cost){say('铜币不够。参加或赢得一场对局后再来兑换');return false}
  setWallet(w=>{
   const n=w.redeemed.filter(x=>x.id===prize.id).length
   if(n>=prize.stock||w.balance<prize.cost)return w
   return {...w,balance:w.balance-prize.cost,redeemed:[...w.redeemed,{id:prize.id,at:Date.now()}]}
  })
  say('已兑换「'+prize.name+'」')
  return true
 }
 return <ctx.Provider value={{online,connect,logout,data:roster,equip,page,tab,setTab,filters,update,nav,open,modal,close,busy,send,say,toggle,getGame,upcoming,random,now,coins:wallet.balance,wallet,settle,drop,redeem}}>
 <CoverWall lobby={page===0}/>
 <header><div className="wrap bar">
 <div className="leadIn">
 <button className="mallBtn" aria-label="购物商城" disabled={!data} onClick={()=>open('mall')}><Store/><span>购物商城</span><em>{wallet.balance}</em></button>
 <a className="brand" href="#lobby" onClick={e=>{e.preventDefault();nav(0)}}><img src={clubAsset('/logo.svg')} alt=""/>桌游社</a>
 </div>
 <nav><button className="quick" aria-label="快速组局" disabled={!data} onClick={()=>open("create")}><Plus/></button>{tabs.map((label,i)=><a key={i} className={page===i?'active':''} aria-current={page===i?'page':undefined} href={'#'+pages[i]} onClick={e=>{e.preventDefault();nav(i)}}>{React.createElement([Home,Boxes,CalendarCheck,Like][i])}{label}</a>)}</nav>
 <div className="right">
 {hosted&&!online&&<button className="memberLogin" onClick={()=>open('account')}>登录</button>}
 <button className="icon bell" aria-label="通知" disabled={!data} onClick={()=>{open('messages');if(unread)send({type:'read'})}}><Bell/>{unread&&<b/>}</button>
 <button className="profile" aria-label="个人设置" disabled={!data} onClick={()=>open('profile')}><Avatar p={roster?.me||{av:0,name:'个人设置'}}/></button>
 <button className="btn primary create" onClick={()=>open('create')} disabled={!data}><Plus strokeWidth={2.6}/>发起组局</button></div>
 </div></header>
 <main className="wrap">
 {error&&<div className="alert">{error}<button onClick={()=>refresh()}>重新连接</button>{online&&<button onClick={logout}>返回访客模式</button>}</div>}
 {page===0&&<Hero/>}
 {data?<Board key={page} list={list} setList={setList}/>:!error&&<div className="loading"><LoaderCircle/>正在准备桌游…</div>}
 {data&&<footer><span>{online?'社员大厅 · 云端同步':'访客体验 · 仅本机生效'}</span><Share/></footer>}
 </main>
 {data&&modal&&<Popups key={modal.kind+(modal.id||'')}/>}
 {toast&&!modal&&<div key={toast} className="toast" role="status">{toast}</div>}
 {modal&&toast&&<ModalToast text={toast}/>}
 </ctx.Provider>
}
import {createPortal} from 'react-dom'
function ModalToast({text}){
 const [host,setHost]=useState(null)
 useEffect(()=>{setHost(document.querySelector('dialog[open]'))})
 return host?createPortal(<div className="toast" role="status">{text}</div>,host):null
}
function Hero(){
 const {online,random,data}=useClub()
 return <section className="hero">
 <div className="intro">
  <span className="guest-tag">{online?'共享大厅 · '+data?.me.name:'访客体验 · 无需登录'}</span>
  <h1>今天，<span>玩点啥？</span></h1>
  <p>{online?'发起一局，邀请社友一起上桌。':'模拟组局和预约，仅在本机生效。'}</p>
  <button className="btn primary lucky" onClick={random} disabled={!data}><Dices size={21}/>帮我选一局</button>
 </div>
 </section>
}
function Board({list,setList}){
 const {data,page,filters:f,update,upcoming,getGame,nav,tab,setTab,open,now}=useClub()
 const games=page===1||page===3,schedule=page===2
 const countFilters=+!!f.level+ +!!f.duration+ +!!f.count+ +!!f.only+ +!!f.date
 const query=f.query.trim().toLowerCase()
 let entries=games?(page===1?data.games:data.me.subs.map(getGame).filter(Boolean)):schedule?
 data.events.filter(e=>e.index>=0&&(tab===0?e.start>now:tab===1?e.index===0&&e.start>now:e.start<=now)).sort((a,b)=>tab===2?b.start-a.start:a.start-b.start):upcoming
 const total=entries.length
 entries=entries.filter(e=>{
  const g=games?e:getGame(e.gid)
  if(f.cat&&g.category!==f.cat||f.level&&g.level!==f.level-1)return false
  const duration=games?g.minutes:e.duration
  if(f.duration===1&&duration>60||f.duration===2&&(duration<=60||duration>120)||f.duration===3&&duration<=120)return false
  if(f.count&&(games?g.max<f.count||g.min>f.count:e.cap-e.players.length<f.count))return false
  if(!games){
   if(f.only&&e.cap<=e.players.length)return false
   const k=dateKey(e.start)
   if(f.date&&k!==f.date||f.time===1&&k!==dateKey(now)||f.time===2&&k!==dateKey(now+day)||f.time===3&&![0,6].includes(week(e.start))||f.time===4&&k>=dateKey(now+7*day))return false
  }
  return [g.name,g.en,e.place,e.players?.[0].name].filter(Boolean).join(' ').toLowerCase().includes(query)
 })
 if(games&&f.sort)entries.sort((a,b)=>f.sort===1?a.minutes-b.minutes:f.sort===2?a.level-b.level:b.max-a.max)
 const clear=()=>update(defaults)
 return <section className={'board '+(page?'inner':'')}>
 <div className="titleRow">
 <h2>{page?tabs[page]:'近期组局'}<span className="count">{entries.length}</span></h2>
 <div className="tools">
 <label className="search"><Search/><input value={f.query} type="search" onChange={e=>update({query:e.target.value})} placeholder={games?'搜索桌游名称':'搜索桌游、地点'} aria-label="搜索"/>{f.query&&<button aria-label="清空搜索" onClick={()=>update({query:''})}><X size={16}/></button>}</label>
 {page===1?<button className="btn dark small" onClick={()=>open('add')}><Plus/>录入桌游</button>:<div className="views">{[LayoutGrid,List].map((Icon,i)=><button key={i} aria-label={i?'列表视图':'卡片视图'} aria-pressed={list===!!i} className={list===!!i?'active':''} onClick={()=>setList(!!i)}><Icon/></button>)}</div>}
 </div></div>
 {page===3&&!!total&&<p className="lead">有新的组局时，你会收到站内通知。</p>}
 {(total>0||schedule||page===0)&&<div className="barFilters">
 <div className="chips">
 {schedule?['即将开始','我发起的','历史组局'].map((s,i)=><button className={tab===i?'chosen':''} key={i} onClick={()=>{clear();setTab(i)}}>{s}</button>):categories.map((s,i)=>{const Icon=icons[i];return <button aria-pressed={f.cat===i} key={i} className={f.cat===i?'chosen':''} onClick={()=>update({cat:i})}><Icon/>{s}</button>})}
 </div>
 <div className="filters">
 {!schedule&&(games?<Drop options={['默认排序','时长从短到长','难度从低到高','人数从多到少']} icon={ArrowDownWideNarrow} selected={f.sort} onChange={sort=>update({sort})}/>:<Drop options={['全部时间','今天','明天','周末','未来 7 天']} icon={CalendarDays} selected={f.time} onChange={time=>update({time,date:''})}/>)}
 {!schedule&&<button className={'outline'+(countFilters?' filtered':'')} onClick={()=>open('filter',{games})}><SlidersHorizontal/>筛选{countFilters>0&&' · '+countFilters}</button>}
 </div></div>}
 {entries.length?<div className={list&&page!==1?'grid rowView':'grid'} key={[f.cat,f.time,f.sort,tab,list].join('-')}>
 {entries.map((x,i)=>games?<GameCard key={x.id} game={x} i={i}/>:<EventCard key={x.id} e={x} i={i}/>)}
 </div>:!total&&page===3?<Empty icon={Heart} title="还没有订阅的桌游" hint="点击桌游上的爱心，有人发起组局时就会通知你。"><button className="btn primary" onClick={()=>nav(1)}>逛逛桌游仓库</button></Empty>:!total&&schedule?<Empty icon={CalendarCheck2} title={['还没有即将开始的组局','你还没有发起组局','还没有历史组局'][tab]} hint={tab===1?'选好游戏、时间和地点，邀请大家一起来玩。':'从组局大厅找到下一场想玩的桌游吧。'}><button className="btn primary" onClick={()=>tab===1?open('create'):nav(0)}>{tab===1?'发起组局':'看看近期组局'}</button></Empty>:!total?<Empty icon={Dices} title="还没有新组局" hint="发起第一局，跟大家约个时间。"><button className="btn primary" onClick={()=>open('create')}>发起组局</button></Empty>:<Empty icon={Search} title="没有找到匹配的结果" hint="试试其他关键词，或放宽筛选条件。"><button className="btn primary" onClick={clear}>清空筛选</button></Empty>}
 </section>
}
export function Favorite({g,inline=false}){
 const {data,toggle,busy}=useClub(),on=data.me.subs.includes(g.id)
 return <button title={on?'取消订阅':'订阅桌游'} aria-label={(on?'取消订阅':'订阅')+g.name} aria-pressed={on} disabled={busy} className={(inline?'btn soft ':'round heart ')+(on?'liked':'')} onClick={e=>{e.stopPropagation();toggle(g)}}><Heart fill={on?'currentColor':'none'}/>{inline&&(on?'已订阅':'订阅桌游')}</button>
}
function clickable(handler){return {onClick:handler,onKeyDown:e=>{if((e.key==='Enter'||e.key===' ')&&e.target===e.currentTarget){e.preventDefault();handler()}},tabIndex:0}}
function GameCard({game:g,i}){
 const {open,upcoming}=useClub()
 const n=upcoming.filter(e=>e.gid===g.id).length
 return <article className="card game" {...clickable(()=>open('game',{id:g.id}))} style={{'--i':Math.min(i,5)}}>
 <div className="cover"><img src={clubAsset(g.art)} alt={g.name}/><Favorite g={g}/></div>
 <div className="info"><div className="cardTitle"><h3>{g.name}</h3><Category id={g.category}/></div>
 <GameMeta g={g}/><div className="bottom"><span className="avail">{n?n+' 场近期组局':'暂无组局'}</span><button className="btn soft small" onClick={e=>{e.stopPropagation();open('create',{gid:g.id})}}><Plus/>发起组局</button></div></div>
 </article>
}
function EventCard({e,i}){
 const {getGame,open,now}=useClub(),g=getGame(e.gid)
 const left=e.cap-e.players.length,ended=e.start<=now,mine=e.index!==-1,waiting=e.index>=e.cap
 const view=()=>open('event',{id:e.id})
 return <article className="card" {...clickable(view)} style={{'--i':Math.min(i,5)}}>
 <div className="cover"><img src={clubAsset(g.art)} alt={g.name} loading={i>5?'lazy':'eager'}/>
 <span className={'status '+(ended||left<=0?'full':mine?'mine':'')}><i/>{ended?'已开始':mine?waiting?'候补中':e.index?'已预约':'我发起的':left<=0?'已满员':'招募中'}</span>
 <Favorite g={g}/></div>
 <div className="info">
 <div className="cardTitle"><h3>{g.name}</h3><Category id={g.category}/></div>
 <EventMeta e={e}/>
 <div className="bottom"><div className="joiners">
 <div className="faces">{e.players.slice(0,Math.min(4,e.cap)).map((p,j)=><Avatar p={p} key={j}/>)}</div>
 <span><strong>{Math.min(e.players.length,e.cap)}</strong> / {e.cap} 人</span></div>
 <button className={'btn small '+(ended||mine||left<=0?'soft':'primary')}>{ended||mine?'查看详情':left<=0?'加入候补':'立即预约'}</button></div>
 </div></article>
}
createRoot(document.getElementById('app')).render(<Root/>)

function Share(){
 const ref=useRef(null),[img,setImg]=useState('')
 if(location.protocol==='file:')return null
 async function show(){
 const url=new URL('./',location.href).href
 setImg(await QRCode.toDataURL(url,{width:720,margin:4,errorCorrectionLevel:'M'}))
 ref.current.showModal()
 }
 return <><button onClick={show}>分享二维码</button><dialog className="pad qr" ref={ref}><h2>桌游社 · 邀请好友</h2>{img&&<img src={img} alt="本网站二维码"/>}<p>长按保存图片，分享给朋友</p><button className="btn primary" onClick={()=>ref.current.close()}>关闭</button></dialog></>
}
