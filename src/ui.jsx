import {createContext,useContext,useState,useEffect,useRef} from 'react'
import {X,ChevronDown,Check,CalendarDays,Clock3,MapPin,UsersRound,Layers,PartyPopper,Drama,Puzzle,Coffee,LayoutGrid,ChessKnight} from 'lucide-react'
import {spiritById,spiritStyle} from './spirits.js'
import {dateKey,day} from './data.js'
export const ctx=createContext()
export const useClub=()=>useContext(ctx)
export const categories=['全部','策略经营','欢乐聚会','推理博弈','轻松休闲','合作解谜']
export const icons=[LayoutGrid,ChessKnight,PartyPopper,Drama,Coffee,Puzzle]
const weekdays='日一二三四五六'
export const week=t=>new Date(t+28800000).getUTCDay()
export const weekday=t=>'周'+weekdays[week(t)]
export const hm=t=>new Date(t+28800000).toISOString().slice(11,16)
export function dateLabel(t,relative=true){
 const d=new Date(t+28800000),key=dateKey(t),now=Date.now()
 let prefix=relative&&key===dateKey(now)?'今天':relative&&key===dateKey(now+day)?'明天':weekday(t)
 return (key.slice(0,4)===dateKey(now).slice(0,4)?'':key.slice(0,4)+'年')+(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日 '+prefix
}
export const interval=e=>hm(e.start)+'–'+(dateKey(e.start)!==dateKey(e.start+e.duration*60000)?'次日 ':'')+hm(e.start+e.duration*60000)
export function saveDate(e,game){
 const dt=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
 const esc=s=>s.replaceAll('\\','\\\\').replaceAll(';','\\;').replaceAll(',','\\,').replace(/\r?\n/g,'\\n')
 let x=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Zhuoyoushe//Board Club//CN','BEGIN:VEVENT','UID:'+e.id+'@'+location.hostname,'DTSTAMP:'+dt(Date.now()),'DTSTART:'+dt(e.start),'DTEND:'+dt(e.start+60000*e.duration),'SUMMARY:桌游社 · '+esc(game.name),'LOCATION:'+esc(e.place),'DESCRIPTION:'+esc(e.note),'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:桌游即将开始','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([x],{type:'text/calendar;charset=utf-8'}));a.download=game.name+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
export function Avatar({p,className=''}){
 const item=spiritById(p.special)
 if(item)return <span className={'avatar spiritMini tier'+item.rank+' '+className} style={spiritStyle(item)} role="img" aria-label={p.name||item.name} title={[p.name,item.name].filter(Boolean).join(' · ')}><i/></span>
 return <img className={'avatar '+className} src={clubAsset('/av'+p.av+'.svg')} alt={p.name} title={p.name}/>}
export function Category({id}){return <span className={'tag t'+id}>{categories[id]||"玩法待确认"}</span>}
export function GameMeta({g}){
 if(g.pending)return <div className="meta"><span><Clock3/>人数、时长和难度待确认</span></div>
 return <div className="meta"><span><UsersRound/>{g.min}–{g.max} 人</span><span><Clock3/>{g.minutes} 分钟</span><span><Layers/>{['入门','进阶','硬核'][g.level]}</span></div>}
export function EventMeta({e}){return <div className="eventmeta"><div><CalendarDays/>{dateLabel(e.start)}<i/>{interval(e)}</div><div><MapPin/>{e.place}</div></div>}
export function Modal({children,label,wide=false}){
 const {close,busy}=useClub(),ref=useRef()
 useEffect(()=>{let dialog=ref.current;dialog.showModal();document.body.style.overflow='hidden';dialog.focus({preventScroll:true});return ()=>{dialog.close();document.body.style.overflow=''}},[])
 return <dialog aria-label={label} ref={ref} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
 <div className="modalBody"><button type="button" className="round close" aria-label="关闭" onClick={close} disabled={busy}><X/></button>{children}</div></dialog>
}
export function Drop({options,selected,onChange,icon:Icon,placeholder}){
 const [open,set]=useState(false),ref=useRef()
 useEffect(()=>{if(!open)return;function out(e){if(e.key==='Escape'||(e.type==='pointerdown'&&!ref.current?.contains(e.target)))set(false)}
 document.addEventListener('pointerdown',out);document.addEventListener('keydown',out);return ()=>{document.removeEventListener('pointerdown',out);document.removeEventListener('keydown',out)}},[open])
 return <div className="dropdown" ref={ref}><button className={'outline'+(selected?' filtered':'')} type="button" aria-expanded={open} onClick={()=>set(!open)}><Icon/>{options[selected]||placeholder}<ChevronDown size={15}/></button>
 {open&&<div className="menu">{options.map((op,i)=><button key={op} onClick={()=>{onChange(i);set(false)}}>{op}{selected===i&&<Check size={16}/>}</button>)}</div>}</div>
}
export function Field({name,children,className=''}){return <label className={'field '+className}><span>{name}</span>{children}</label>}
export function Select({children,...rest}){return <span className="select"><select {...rest}>{children}</select><ChevronDown size={17}/></span>}
export function Choices({options,value,onChange}){return <div className="choices">{options.map((op,i)=><button type="button" key={op} className={value===i?'selected':''} onClick={()=>onChange(i)}>{op}</button>)}</div>}
export function Empty({icon:Icon=Layers,title,hint,children}){return <div className="empty"><span><Icon/></span><h3>{title}</h3><p>{hint}</p>{children}</div>}
