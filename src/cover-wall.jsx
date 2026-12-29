import {memo,useEffect,useRef} from 'react'
import {useCover} from './web-service.js'

// Indices into the active artwork palette, independent of the database IDs.
const shelves=[
 [ 0,  0,    [2,5,1]],
 [ 1,  0.04, [6,0,4]],
 [-1, -0.37, [1,4,3]],
 [ 2,  0.36, [5,3,2]],
 [-2,  0.21, [3,6,0]],
 [-3, -0.15, [4,1,2]],
 [-4, -0.68, [2,0,5]],
 [-5, -0.4,  [6,3,4]]
]
function Sleeve({game,priority}){
 return <div className={'sleeve sleeve-'+game.id.slice(1)}>
  <img loading={priority?"eager":"lazy"} src={useCover(game)} alt="" draggable={false} decoding="async" fetchPriority={priority?'high':'auto'}/>
  {!game.cover&&!['g14','g15'].includes(game.id)&&<div className="box-title"><strong>{game.id==='g1'?'Avalon':game.en||game.name}</strong>{game.en&&<span>{game.name}</span>}</div>}
 </div>
}
export const CoverWall=memo(function CoverWall({lobby,games:pool}){
 const scene=useRef(null)
 useEffect(()=>{
  const query=window.matchMedia?.('(prefers-reduced-motion: no-preference) and (pointer: fine)')
  if(!query||!lobby||!window.requestAnimationFrame||!window.cancelAnimationFrame)return
  const el=scene.current
  let frame=0
  const place=(x,y)=>{
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    el.style.setProperty('--dx',x.toFixed(2)+'px')
    el.style.setProperty('--dy',y.toFixed(2)+'px')
   })
  }
  const move=e=>{
   if(!query.matches||window.scrollY>el.offsetHeight||document.querySelector('dialog[open]'))return
   place(16*(.5-e.clientX/window.innerWidth),10*(.5-e.clientY/window.innerHeight))
  }
  const center=()=>place(0,0)
  window.addEventListener('pointermove',move,{passive:true})
  document.documentElement.addEventListener('pointerleave',center)
  return ()=>{
   cancelAnimationFrame(frame)
   window.removeEventListener('pointermove',move)
   document.documentElement.removeEventListener('pointerleave',center)
   el.style.removeProperty('--dx');el.style.removeProperty('--dy')
  }
 },[lobby])
 if(!pool.length)return null
 return <div ref={scene} aria-hidden="true" className={'club-scene'+(lobby?'':' dimmed')}>
  <div className="pan">
   <div className="wall">
    {shelves.map(([col,shift,games])=><div key={col} className={'shelf'+(col<-1?' behind-copy':col===-1?' beside-copy':'')} style={{'--col':col,'--offset':shift,'--delay':Math.abs(col)*45+'ms','--from':col%2?'42%':'-38%'}}>
     {games.map((n,j)=><Sleeve game={pool[n%pool.length]} key={n} priority={j===1&&Math.abs(col)<2}/>)}
    </div>)}
   </div>
  </div>
 </div>
})
