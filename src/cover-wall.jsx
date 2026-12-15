import {memo,useEffect,useRef} from 'react'
import {library} from './data.js'

// A staggered shelf, with Everdell at the optical centre of the artwork.
const shelves=[
 [ 0,  0,    [2,11,1]],
 [ 1,  0.04, [8,0,5]],
 [-1, -0.37, [10,3,4]],
 [ 2,  0.36, [7,13,6]],
 [-2,  0.21, [12,10,9]],
 [-3, -0.15, [5,8,2]],
 [-4, -0.68, [9,6,4]],
 [-5, -0.4,  [6,1,3]]
]
const lettering=['Catan','Avalon','Wingspan','Dixit','Splendor','Ark Nova','LAMA','Sherlock Holmes','Terraforming Mars','Hanabi','Ticket to Ride','Everdell','Salem 1692','Werewolf']
function Sleeve({number,priority}){
 const game=library[number]
 return <div className={'sleeve sleeve-'+number}>
  <img loading={priority?"eager":"lazy"} src={clubAsset(game.art)} alt="" draggable={false} decoding="async" fetchPriority={priority?'high':'auto'}/>
  <div className="box-title"><strong>{lettering[number]}</strong><span>{game.name}</span></div>
 </div>
}
export const CoverWall=memo(function CoverWall({lobby}){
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
 return <div ref={scene} aria-hidden="true" className={'club-scene'+(lobby?'':' dimmed')}>
  <div className="pan">
   <div className="wall">
    {shelves.map(([col,shift,games])=><div key={col} className={'shelf'+(col<-1?' behind-copy':col===-1?' beside-copy':'')} style={{'--col':col,'--offset':shift,'--delay':Math.abs(col)*45+'ms','--from':col%2?'42%':'-38%'}}>
     {games.map((n,j)=><Sleeve number={n} key={n} priority={j===1&&Math.abs(col)<2}/>)}
    </div>)}
   </div>
  </div>
 </div>
})
