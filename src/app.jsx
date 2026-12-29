import {useState,useEffect,useRef,useCallback} from 'react'
import {createRoot} from 'react-dom/client'
import {Search,Clock3,UsersRound,X,ArrowUpRight,ChevronRight,Dices,RefreshCw} from 'lucide-react'
import {games as original,categories as originalTags,searchGames,version,listing} from './library.js'
import {CoverWall} from './cover-wall.jsx'
import {Opening} from './opening.jsx'
import {service,useCover,standalone} from './web-service.js'
import './scene.css'
import './style.css'

if(!standalone&&(location.pathname.endsWith('/join.html')||location.hash.startsWith('#invite')||location.hash==='#book')){
 history.replaceState(null,'','/#library')
}
function useLibrary(){
 const [state,setState]=useState(()=>!standalone&&service.cachedCatalog()||null)
 const [status,setStatus]=useState(standalone?'本地版':'同步中')
 const [attempt,retry]=useState(0)
 const rev=useRef(state?.rev)
 useEffect(()=>{
  if(standalone)return
  let active=true,loading=false
  async function refresh(){
   if(loading||document.hidden)return
   loading=true
   try{
    const result=await service.catalog(rev.current)
    if(!active)return
    if(result){rev.current=result.rev;setState(result)}
    setStatus('云端已同步')
   }catch{if(active)setStatus(rev.current?'正在使用缓存':'正在使用内置仓库')}
   finally{loading=false}
  }
  refresh()
  const timer=setInterval(refresh,60000)
  window.addEventListener('online',refresh)
  document.addEventListener('visibilitychange',refresh)
  return ()=>{active=false;clearInterval(timer);window.removeEventListener('online',refresh);document.removeEventListener('visibilitychange',refresh)}
 },[attempt])
 const info=state?listing(state):{games:original,categories:originalTags}
 return {...info,status,reload:()=>{setStatus('同步中');retry(n=>n+1)}}
}
function Cover({game,...props}){
 return <img src={useCover(game)} alt="" {...props}/>
}
function GameDetails({game,close}){
 const ref=useRef()
 useEffect(()=>{ref.current.showModal()},[])
 return <dialog ref={ref} aria-labelledby="game-name" onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
  <section>
   <button className="dismiss" aria-label="关闭" onClick={close}><X/></button>
   <Cover className="banner" game={game}/>
   <div className="details">
    <h2 id="game-name">{game.name}</h2>
    <p className="meta">{[game.tag,game.players,game.length,game.difficulty].join(' · ')}</p>
    <p>{game.desc}</p>
    <button className="primary" onClick={close}>返回仓库</button>
   </div>
  </section>
 </dialog>
}
function Library({catalog:{games,categories}}){
 const [category,setCategory]=useState('全部'),[query,setQuery]=useState(''),[target,select]=useState(null)
 const selected=games.find(g=>g.id===target)
 const list=searchGames(query,categories.includes(category)?category:'全部',games)
 useEffect(()=>{if(!categories.includes(category))setCategory('全部')},[categories,category])
 return <>
  <CoverWall lobby games={games}/>
  <main className="wrap">
   <section className="hero"><div className="intro">
    <div className="overline"><i/>BOARD GAME CLUB</div>
    <h1>今天，<span>玩点啥？</span></h1>
    <p>按玩法、人数和时长发现桌游。</p>
    <button disabled={!list.length} className="primary lucky" onClick={()=>select(list[Math.floor(Math.random()*list.length)].id)}><Dices/>随机看一款</button>
   </div></section>
   <section className="board">
    <div className="row heading"><h2>桌游仓库 <span>{list.length}</span></h2>
     <label className="search"><Search size={18}/><input aria-label="搜索桌游" placeholder="搜名称、人数" maxLength={40} value={query} onChange={e=>setQuery(e.target.value)}/>
      {query&&<button aria-label="清空搜索" onClick={()=>setQuery('')}><X size={17}/></button>}</label>
    </div>
    <div className="row filters">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
    <div className="grid">
     {list.map(g=><article key={g.id} className="tile">
      <button className="art" aria-label={g.name+'详情'} onClick={()=>select(g.id)}>
       <Cover game={g}/><span>{g.tag}</span>{g.badge&&<b className="featureBadge">{g.badge}</b>}<i><ArrowUpRight size={17}/></i>
      </button>
      <div className="tileBody">
       <button className="name" onClick={()=>select(g.id)}>{g.name}</button>
       <div className="spec"><UsersRound/>{g.players}<b/>·<b/><Clock3/>{g.length}</div>
       <div className="row bottom"><button className="read" onClick={()=>select(g.id)}>查看详情<ChevronRight size={15}/></button>
       <small>{g.difficulty}</small></div>
      </div>
     </article>)}
    </div>
    {!games.length?<div className="empty">暂无上架桌游</div>:!list.length&&<div className="empty">没有找到匹配的桌游。<button onClick={()=>{setQuery('');setCategory('全部')}}>查看全部</button></div>}
   </section>
  </main>
  {selected&&<GameDetails game={selected} close={()=>select(null)}/>}
 </>
}

function App(){
 const [intro,setIntro]=useState(()=>location.hash||location.search?'done':'intro')
 const catalog=useLibrary()
 const enter=useCallback(()=>setIntro('leaving'),[])
 useEffect(()=>{
  if(intro==='leaving'){
   const id=setTimeout(()=>setIntro('done'),matchMedia('(prefers-reduced-motion: reduce)').matches?0:430)
   return ()=>clearTimeout(id)
  }
 },[intro])
 return <>
  {intro!=='intro'&&<>
   <header><div className="bar wrap row">
    <a href="#library" className="logo"><img src={clubAsset('/logo.svg')} alt=""/>桌游社</a>
    {standalone?<span>离线仓库</span>:<button className="syncStatus" onClick={catalog.reload} title="刷新仓库"><RefreshCw size={15}/>{catalog.status}</button>}
   </div></header>
   <Library catalog={catalog}/>
   <footer>桌游社 · {version}</footer>
  </>}
  {intro!=='done'&&<Opening enter={enter} leaving={intro==='leaving'}/>}
 </>
}
createRoot(document.getElementById('app')).render(<App/>)
