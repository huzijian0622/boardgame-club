import {useState,useEffect,useRef,useCallback} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowLeft,Plus,Search,Clock3,UsersRound,MapPin,CalendarDays,Share2,X,ArrowUpRight,CalendarPlus,MessageCircle,ChevronRight,Boxes,Dices} from 'lucide-react'
import QRCode from 'qrcode'
import {games,places,categories,searchGames,version,durations,dateOptions,draft,choose,seats,makeInvite,readInvite} from './invite.js'
import {CoverWall} from './cover-wall.jsx'
import {Opening} from './opening.jsx'
import './scene.css'
import './style.css'

const home='https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com/'
// Do not resume a member session from earlier releases.
try{localStorage.removeItem('club.member')}catch{}
function navigate(to){location.hash=to}
function useClock(){
 const [now,setNow]=useState(Date.now)
 useEffect(()=>{
  const tick=()=>setNow(Date.now()),interval=setInterval(tick,30000)
  document.addEventListener('visibilitychange',tick)
  return ()=>{clearInterval(interval);document.removeEventListener('visibilitychange',tick)}
 },[])
 return now
}
function GameDetails({game,close,start}){
 const ref=useRef()
 useEffect(()=>{ref.current.showModal()},[])
 return <dialog ref={ref} aria-labelledby="game-name" onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
  <section>
   <button className="dismiss" aria-label="关闭" onClick={close}><X/></button>
   <img className="banner" src={clubAsset(game.art)} alt=""/>
   <div className="details">
    <h2 id="game-name">{game.name}</h2>
    <p className="meta">{game.pending?'人数、时长和难度待确认': [game.tag,game.players,game.length,game.difficulty].join(' · ')}</p>
    <p>{game.desc}</p>
    <button className="primary" onClick={()=>start(game)}><CalendarPlus size={19}/>发起预约</button>
   </div>
  </section>
 </dialog>
}
function Library({start}){
 const [category,setCategory]=useState('全部'),[query,setQuery]=useState(''),[selected,select]=useState(null)
 const list=searchGames(query,category)
 return <>
  <CoverWall lobby/>
  <main className="wrap">
   <section className="hero"><div className="intro">
    <div className="overline"><i/>BOARD GAME CLUB</div>
    <h1>今天，<span>玩点啥？</span></h1>
    <p>挑一款桌游，约一桌朋友。</p>
    <button className="primary lucky" onClick={()=>start()}><CalendarPlus/>发起预约</button>
   </div></section>
   <section className="board">
    <div className="row heading"><h2>桌游仓库 <span>{list.length}</span></h2>
     <label className="search"><Search size={18}/><input aria-label="搜索桌游" placeholder="搜索桌游名称" maxLength={40} value={query} onChange={e=>setQuery(e.target.value)}/>
      {query&&<button aria-label="清空搜索" onClick={()=>setQuery('')}><X size={17}/></button>}</label>
    </div>
    <div className="row filters">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
    <div className="grid">
     {list.map(g=><article key={g.id} className="tile">
      <button className="art" aria-label={g.name+'详情'} onClick={()=>select(g)}>
       <img src={clubAsset(g.art)} alt=""/><span>{g.tag}</span><i><ArrowUpRight size={17}/></i>
      </button>
      <div className="tileBody">
       <button className="name" onClick={()=>select(g)}>{g.name}</button>
       <div className="spec">{g.pending?'人数、时长和难度待确认':<><UsersRound/>{g.players}<b/><Clock3/>{g.length}</>}</div>
       <div className="row bottom"><button className="read" onClick={()=>select(g)}>查看详情<ChevronRight size={15}/></button>
       <button className="soft" onClick={()=>start(g)}><Plus size={16}/>约这款</button></div>
      </div>
     </article>)}
    </div>
    {!list.length&&<div className="empty">没有找到匹配的桌游。<button onClick={()=>{setQuery('');setCategory('全部')}}>查看全部</button></div>}
   </section>
  </main>
  {selected&&<GameDetails game={selected} close={()=>select(null)} start={start}/>}
 </>
}
function Ticket({card,game,form}){
 const current=card?.game||game,fields=card?.form||form
 return <section className="ticket">
  <div className="poster">
   <img src={clubAsset(current.art)} alt=""/>
   <div><span>{!card?'邀请卡预览':card.ended?'已结束':card.expired?'已开局':'桌游邀请卡'}</span><h2>{current.name}</h2></div>
  </div>
  <div className="facts">
   <p><CalendarDays/>{card?.dateLabel||fields.date||'请选择日期'}</p>
   <p><Clock3/>{card?.span||fields.time||'请选择时间'}<small>北京时间</small></p>
   <p><UsersRound/>{fields.cap?fields.cap+' 人局':'人数待定'} · {fields.minutes?'预计 '+fields.minutes+' 分钟':'时长待定'}</p>
   <p><MapPin/>{places[fields.place]}</p>
  </div>
  <div className="tear">
   <strong>{card?.expired?'本场预约已截止':'想参加？回微信群接龙'}</strong>
   <p>{card?.expired?'可以另选时间，再约一场。':'人数和具体地点以群内确认为准。'}</p>
  </div>
 </section>
}
function Booking({form,update,onReady}){
 const now=useClock(),dates=dateOptions(now)
 const [error,setError]=useState('')
 const game=games.find(g=>g.id===form.gid)
 function set(k,v){setError('');update({...form,[k]:v})}
 function generate(e){
  e.preventDefault()
  const card=makeInvite(form)
  if(card.error)return setError(card.error)
  onReady(card.token)
 }
 return <main className="wrap workflow">
  <section className="panel">
   <div className="overline"><CalendarPlus size={18}/>发起预约</div>
   <h2>约一桌朋友</h2><p>生成邀请卡发到群里，大家在群里接龙。</p>
   <form onSubmit={generate}>
    <label>想玩什么<select value={form.gid} onChange={e=>{setError('');update(choose(form,games.find(g=>g.id===e.target.value)))}}>
     {games.map(g=><option key={g.id} value={g.id}>{g.name}　{g.pending?'人数、时长待确认':g.players+' · '+g.length}</option>)}</select></label>
    <div className="row day"><label htmlFor="day">开局日期</label>
     <div>{dates.days.map(d=><button type="button" key={d.date} aria-pressed={form.date===d.date} onClick={()=>set('date',d.date)}>{d.label}</button>)}</div>
    </div>
    <div className="pair date"><input id="day" type="date" min={dates.min} max={dates.max} value={form.date} required onChange={e=>set('date',e.target.value)}/>
     <input type="time" aria-label="开局时间（北京时间）" value={form.time} required onChange={e=>set('time',e.target.value)}/>
    </div>
    <div className="pair">
     <label>总人数 <small>含自己</small><select value={form.cap} required onChange={e=>set('cap',+e.target.value)}>
      <option value="" disabled>请选择人数</option>{seats(game).map(n=><option key={n} value={n}>{n} 人</option>)}
     </select></label>
     <label>预计时长<select value={form.minutes} required onChange={e=>set('minutes',+e.target.value)}>
      <option value="" disabled>请选择时长</option>{durations.map(n=><option key={n} value={n}>{n} 分钟</option>)}</select></label>
    </div>
    <label>集合地点<select value={form.place} onChange={e=>set('place',+e.target.value)}>
     {places.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
    {error&&<p role="alert">{error}</p>}
    <button className="primary" type="submit"><Dices size={19}/>生成邀请卡</button>
    <small>时间按北京时间计算。详细地址请在群内沟通。</small>
   </form>
  </section>
  <aside><Ticket form={form} game={game}/></aside>
 </main>
}
function Invite({token,own,edit}){
 const now=useClock(),card=readInvite(token,now)
 const [qr,setQr]=useState(''),[hint,setHint]=useState('')
 const url=home+'#invite/'+card.token
 useEffect(()=>{
  let alive=true
  if(!card.error&&!card.expired)QRCode.toDataURL(url,{margin:3,width:324,errorCorrectionLevel:'M'}).then(v=>{if(alive)setQr(v)}).catch(()=>{})
  return ()=>{alive=false}
 },[url,card.expired,card.error])
 if(card.error)return <section className="empty">{card.error}<button onClick={()=>navigate('library')}>返回仓库</button></section>
 async function share(){
  if(Date.now()>=card.start){setHint('本场预约已截止');return}
  try{await navigator.share({title:'桌游社',text:card.title,url})}
  catch(e){if(e.name!=='AbortError')setHint('请手动选择下方的链接进行分享。')}
 }
 return <main className="wrap workflow ready">
  <Ticket card={card}/>
  <section className="panel share">
   <div className="overline"><MessageCircle size={18}/>桌游社 · 活动邀请</div>
   <h2>{card.expired?'这场已开局':own?'邀请卡已生成':'一起上桌吧'}</h2>
   {card.expired?<p>这张邀请卡已过期。要再约一场吗？</p>:<>
    <p>{own?'把链接或二维码发到微信群，邀请朋友接龙。':'请回到分享这张卡片的微信群接龙。'}</p>
    {qr&&<img src={qr} alt="本场邀请的网页二维码" width="162" height="162"/>}
    {navigator.share&&<button className="primary" onClick={share}><Share2 size={18}/>分享邀请卡</button>}
    <label>邀请链接 · 点选后复制<input readOnly value={url} onFocus={e=>e.target.select()} onClick={e=>e.target.select()}/></label>
    {hint&&<p role="status">{hint}</p>}
    <small>任何拿到链接的人都能看到这张卡片。修改后请重新分享。</small>
   </>}
   <button className="soft" onClick={()=>edit(own&&!card.expired?card.form:draft(card.game))}>{own&&!card.expired?'修改预约':'我也约这款'}</button>
  </section>
 </main>
}
function App(){
 const [intro,setIntro]=useState(()=>location.hash||location.search?'done':'intro')
 const [route,routeTo]=useState(location.hash.slice(1))
 const [form,update]=useState(draft),own=useRef(null)
 const enter=useCallback(()=>setIntro('leaving'),[])
 useEffect(()=>{
  if(intro==='leaving'){
   const id=setTimeout(()=>setIntro('done'),matchMedia('(prefers-reduced-motion: reduce)').matches?0:430)
   return ()=>clearTimeout(id)
  }
 },[intro])
 useEffect(()=>{
  function change(){setIntro('done');routeTo(location.hash.slice(1));window.scrollTo(0,0)}
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 function start(g){update(draft(g));navigate('book')}
 const book=route==='book',card=route.startsWith('invite/'),token=route.slice(7)
 return <>
 {intro!=='intro'&&<>
  <header><div className="bar wrap row">
   <a href="#library" className="logo"><img src={clubAsset('/logo.svg')} alt=""/>桌游社</a>
   <nav><a href="#library" className={!book&&!card?'current':''}><Boxes size={18}/>桌游仓库</a>
    <a href="#book" className={book?'current':''}><CalendarPlus size={18}/>发起预约</a></nav>
   {(book||card)?<a href="#library" className="back"><ArrowLeft size={17}/>回仓库</a>:<span className="series">BOARD GAME CLUB</span>}
  </div></header>
  {book?<Booking form={form} update={update} onReady={id=>{own.current=id;navigate('invite/'+id)}}/>:
   card?<Invite key={token} token={token} own={own.current===token} edit={f=>{update(f);navigate('book')}}/>:<Library start={start}/>}
  <footer>桌游社 · {version}</footer>
 </>}
 {intro!=='done'&&<Opening enter={enter} leaving={intro==='leaving'}/>}
 </>
}
createRoot(document.getElementById('app')).render(<App/>)
