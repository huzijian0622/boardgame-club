import React,{memo,useEffect,useRef,useState} from 'react'
import {RotateCcw,ChevronsRight,SkipForward} from 'lucide-react'
import './opening.css'

const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const pieces=['ace','meeple','pawn','chip','coin','coin','coin']
const stars=Array.from({length:136},(_,i)=>({
 x:(i*137.50776)%100, y:(i*i*3.764+i*89.5)%100,
 r:i%13===0?1.9:i%3===0?1.2:.7
}))

const Sky=memo(function Sky(){
 return <div className="opening-sky" aria-hidden="true">
  <div className="opening-light"/>
  <svg width="100%" height="100%">
   {stars.map(({x,y,r},i)=><circle key={i} cx={x+'%'} cy={y+'%'} r={r}
    fill={i%3===0?'#ddffa0':'#b4eaff'} opacity={.17+.1*(i%7)}/>)}
  </svg>
  <div className="opening-orbits"><i/><i/><i/></div>
  <div className="opening-floor"/>
  {pieces.map((name,i)=><div key={i} className={'opening-piece piece-'+i}>
   <img draggable="false" src={clubAsset('/intro-'+name+'.webp')} alt="" style={{animationDelay:-i*1.46+'s'}}/>
  </div>)}
  <div className="opening-glints">{Array.from({length:12},(_,i)=>
   <i key={i} style={{left:((i*31+6)%91+1)+'%',top:((i*i*7+15)%83+3)+'%',animationDelay:-i*.63+'s'}}/>)}</div>
 </div>
})

// The sprite sheet is a real 30 fps rotation. Translate it at the display's
// refresh rate, using the same three contact frames as art/opening.py.
function positionDie(node,frame){
 const size=node.offsetWidth
 const drop=window.innerHeight/2-size*.1
 const start=frame<18,second=frame<31
 const t=start?frame/18:second?(frame-18)/13:(frame-31)/8
 const height=start ? drop*(1-t)*(1+t*.66) : size*(second ? .31 : .078)*4*t*(1-t)
 const x=size*(start ? -.38+.25*t : second ? -.13+.155*t : .025*(1-t))
 const i=Math.min(38,Math.floor(frame))
 node.style.transform='translate3d('+x+'px,'+(-height)+'px,0)'
 node.style.backgroundPosition=(i%7/6*100)+'% '+(Math.floor(i/7)/5*100)+'%'
}

function Roll({enter,onLanded}){
 const [phase,setPhase]=useState(()=>reducedMotion()?'still':'loading')
 const sprite=useRef(null)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
  if(phase==='still'){onLanded(true);return}
  const node=sprite.current
  const media=window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let active=true,impacted=false,raf,zero,timeout
  function settle(){
   if(!active)return
   active=false
   clearTimeout(timeout)
   cancelAnimationFrame(raf)
   setPhase(impacted?'still':'still instant')
   onLanded(true)
  }
  function tick(now){
   if(zero===undefined)zero=now
   const frame=(now-zero)*.03
   if(frame>=39){settle();return}
   positionDie(node,frame)
   if(frame>=18&&!impacted){impacted=true;setPhase('impact')}
   raf=requestAnimationFrame(tick)
  }
  const sheet=new Image()
  sheet.onload=()=>{
   if(!active)return
   clearTimeout(timeout)
   node.style.backgroundImage='url("'+sheet.src+'")'
   positionDie(node,0)
   setPhase('rolling')
   raf=requestAnimationFrame(tick)
  }
  // A slow or failed request must never lock the visitor out of the lobby.
  sheet.onerror=settle
  timeout=setTimeout(settle,1200)
  sheet.src=clubAsset('/tumble.webp')
  media?.addEventListener?.('change',settle)
  return ()=>{
   active=false
   cancelAnimationFrame(raf)
   clearTimeout(timeout)
   media?.removeEventListener?.('change',settle)
  }
 },[])
 return <div className={'opening-stage '+phase}>
  <div aria-hidden="true" className="opening-impact">
   <div className="opening-pool"/>
   <div className="opening-wave"/><div className="opening-wave echo"/>
   {Array.from({length:40},(_,i)=>{
    const angle=i*2.4
    return <i key={i} style={{'--x':Math.cos(angle)*(28+i%11*2.6)+'em','--y':Math.sin(angle)*(i%4+4)*2-9+'em','--life':.45+(i%9)*.065+'s'}}/>
   })}
  </div>
  <button className="opening-start" aria-label="点击进入桌游社" onClick={enter}>
   <span className="opening-die" aria-hidden="true">
    <span className="opening-sprite" ref={sprite}/>
    <img src={clubAsset(failed?'/logo.svg':'/intro-die.webp')} className={failed?'missing':''} alt="" draggable="false" onError={()=>setFailed(true)}/>
    <i/>
   </span>
   <span className="opening-logo">
    <span className="opening-word">桌游<b>社</b></span>
    <span className="opening-caption" lang="en">BOARD GAME CLUB</span>
   </span>
   <span className="opening-action"><span>点击进入<ChevronsRight aria-hidden="true"/></span></span>
  </button>
 </div>
}

export function Opening({enter,leaving}){
 const [landed,setLanded]=useState(reducedMotion)
 const [take,replay]=useState(0)
 useEffect(()=>{
  const keyDown=e=>{
   if(e.key==='Escape'||(e.key==='Enter'&&e.target===document.body))enter()
  }
  window.addEventListener('keydown',keyDown)
  return ()=>window.removeEventListener('keydown',keyDown)
 },[enter])
 return <div className={'opening'+(leaving?' leaving':'')} inert={leaving} lang="zh-CN">
  <Sky/>
  <Roll key={take} enter={enter} onLanded={setLanded}/>
  <button className="opening-skip" onClick={()=>{
   if(!landed){enter();return}
   setLanded(false)
   replay(take+1)
  }}>{landed?<><RotateCcw size={15}/>重播动画</>:<>跳过动画<SkipForward size={15}/></>}</button>
 </div>
}
