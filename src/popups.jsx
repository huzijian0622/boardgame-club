import {Account} from './account.jsx'
import {useState,useRef} from 'react'
import {Bell,Check,UsersRound,Plus,CalendarPlus,CalendarDays,MapPin,Copy,Upload,LoaderCircle,Heart,Trash2,RotateCw,Dices,ChevronRight,Clock3,CircleCheck,Info,UserRound,Settings,Store,Ticket} from 'lucide-react'
import {categories,useClub,Modal,Avatar,GameMeta,EventMeta,Category,Field,Select,Choices,Empty,saveDate,dateLabel,hm,interval} from './ui.jsx'
import {Favorite} from './app.jsx'
import {dateKey,day,timeAt,levels,prizes,playReward,winReward} from './data.js'
export function Popups(){
 const {modal:m,close,data}=useClub()
 const content={account:Account,event:EventDetail,game:GameDetail,create:Create,add:Add,profile:Profile,filter:Filters,messages:Messages,mall:Mall}
 const Comp=content[m.kind]
 return <Modal label={{account:'社员登录',event:'组局详情',game:'桌游详情',create:'发起组局',add:'录入桌游',profile:'个人设置',filter:'筛选',messages:'站内通知',mall:'购物商城'}[m.kind]} wide={['create','add','mall'].includes(m.kind)}><Comp/></Modal>
}
function Title({children,hint}){return <div className="modalTitle"><h2>{children}</h2>{hint&&<p>{hint}</p>}</div>}
function Submit({children,...props}){
 const {busy}=useClub()
 return <button type="submit" className="btn primary grow" disabled={busy} {...props}>{busy?<LoaderCircle className="spin"/>:children}</button>
}
function EventDetail(){
 const {online,data,getGame,modal,open,close,send,say,busy,now,random,wallet,settle,drop}=useClub()
 const e=data.events.find(e=>e.id===modal.id)
 const [confirm,setConfirm]=useState(''),[share,setShare]=useState('')
 if(!e)return <Empty title="组局已取消" hint="去大厅看看其他组局吧"><button className="btn soft" onClick={close}>关闭</button></Empty>
 const g=getGame(e.gid),mine=e.index>=0,host=e.index===0,waiting=e.index>=e.cap,full=e.players.length>=e.cap,ended=e.start<=now
 const conflicts=data.events.filter(a=>a.index>=0&&a.index<a.cap&&a.id!==e.id&&a.start<e.start+e.duration*60000&&a.start+a.duration*60000>e.start)
 async function join(){
  if(busy)return
  const res=await send({type:'join',id:e.id})
  if(res){
   const saved=res.events.find(x=>x.id===e.id)
   if(saved.index>=saved.cap)say('已加入候补，补位成功会通知你')
   else say('预约成功，已加入「我的预约」')
   setConfirm('')
  }
 }
 async function leave(){
  const seated=e.index>=0&&e.index<e.cap
  const res=await send({type:host?'cancel':'leave',id:e.id})
  if(res){const back=seated?drop(e.id):0;close();say((host?'已取消组局并通知成员':waiting?'已退出候补':'已取消预约')+(back?'，已退回 '+back+' 铜币':''))}
 }
 async function copy(){
  const url=new URL('./',location.href).href+(online||e.id.startsWith('demo')?'?event='+e.id:'')
  try{await navigator.clipboard.writeText(url);say(online?'已复制组局邀请链接':'已复制体验链接，自建组局仅本机可见')}
  catch{setShare(url)}
 }
 return <>
 <div className="modalCover"><img src={clubAsset(g.art)} alt={g.name}/>{(modal.random||modal.created)&&<span className="picked">{modal.random?<Dices/>:<Check/>}{modal.random?'随机推荐':'组局已发布'}</span>}</div>
 <div className="pad">
 <div className="detailTitle"><h2>{g.name}</h2><Category id={g.category}/><button className="link" onClick={()=>open('game',{id:g.id})}>游戏介绍<ChevronRight/></button></div>
 <EventMeta e={e}/>
 <div className="detailBox"><div className="subhead">参与成员 <span>{Math.min(e.cap,e.players.length)} / {e.cap} 人</span><small>{full?'已满员，候补 '+(e.players.length-e.cap)+' 人':'还剩 '+(e.cap-e.players.length)+' 个席位'}</small></div>
 <div className="roster">{e.players.map((p,i)=><div key={i}><Avatar p={p}/>{p.name}{i===e.index?'（我）':''}{i===0?<b>发起人</b>:i>=e.cap?<b>候补 {i-e.cap+1}</b>:null}</div>)}</div>
 {e.note&&<p className="note">{e.note}</p>}</div>
 {e.demo&&<div className="demo"><Info/>这是体验场次，不会举办线下活动。</div>}
 {mine&&!ended&&<div className="success"><CircleCheck/>{waiting?'候补第 '+(e.index-e.cap+1)+' 位 · 补位后会收到站内通知':host?'你是本局发起人，已为你保留席位':'预约成功 · 可在「我的预约」中查看'}</div>}
 {!mine&&!ended&&conflicts.length>0&&<div className="warn">时间与《{getGame(conflicts[0].gid).name}》的预约重叠，请留意安排。</div>}
 {ended&&<div className="warn">本场已开始，预约已截止。</div>}
 {mine&&!waiting&&<div className="rewardBox"><div className="subhead">对局奖励 <small>演示结算</small></div><p>预约本身不发铜币。参加过这场 +{playReward}，本场获胜再 +{winReward}。</p><div className="rewardActs"><button className="btn soft" disabled={wallet.played.includes(e.id)} onClick={()=>settle(e.id,'play')}>{wallet.played.includes(e.id)?'已领参与奖励':'我参加了这场'}</button><button className="btn primary" disabled={wallet.won.includes(e.id)} onClick={()=>settle(e.id,'win')}>{wallet.won.includes(e.id)?'已领获胜奖励':'我赢了这场'}</button></div></div>}
 {share&&<input className="share" readOnly value={share} onFocus={ev=>ev.target.select()}/>}
 {confirm?<div className="confirm"><p>{host?'确定取消这场组局？将通知所有参与者。':waiting?'确定退出候补队列？':'确定取消预约？席位会让给下一位候补。'}</p><div className="actions"><button className="btn soft" onClick={()=>setConfirm('')}>再想想</button><button className="btn danger grow" onClick={leave} disabled={busy}>确认{host?'取消组局':waiting?'退出候补':'取消预约'}</button></div></div>:
 <><div className="actions">
 {modal.random&&!mine?<button className="btn soft" onClick={random}><RotateCw/>换一局</button>:<button className="btn soft" onClick={copy}><Copy/>复制链接</button>}
 {ended?<button className="btn primary grow" onClick={()=>open('create',{gid:e.gid})}>再开一局</button>:mine?!waiting?<button className="btn primary grow" onClick={()=>saveDate(e,g)}><CalendarPlus/>加入日历</button>:<button className="btn soft grow" onClick={()=>setConfirm('leave')}>退出候补</button>:<Submit onClick={join}>{full?'加入候补':'确认预约'}</Submit>}
 </div>
 {mine&&!waiting&&!ended&&<button className="textCancel" onClick={()=>setConfirm('leave')}>{host?'取消组局':'取消预约'}</button>}</>}
 </div></>
}
function GameDetail(){
 const {modal,getGame,upcoming,open}=useClub(),g=getGame(modal.id)
 const all=upcoming.filter(e=>e.gid===g.id)
 return <><div className="modalCover"><img src={clubAsset(g.art)} alt={g.name}/></div><div className="pad"><div className="detailTitle"><h2>{g.name}</h2><Category id={g.category}/></div>
 {g.en&&<p className="english">{g.en}</p>}<GameMeta g={g}/><p className="desc">{g.desc}</p>
 <div className="subhead">近期组局 <span>{all.length}</span></div>
 {all.length?all.map(e=><button key={e.id} className="mini" onClick={()=>open('event',{id:e.id})}><div><strong>{dateLabel(e.start)} · {hm(e.start)}</strong><p>{e.place}</p></div><span>{e.players.length>=e.cap?'可候补':'剩 '+(e.cap-e.players.length)+' 位'}<ChevronRight/></span></button>):<p className="muted">还没有人开局，来发起第一局吧。</p>}
 <div className="actions"><Favorite g={g} inline/><button className="btn primary grow" onClick={()=>open('create',{gid:g.id})}><Plus/>发起组局</button></div></div></>
}
function Create(){
 const {online,modal,data,getGame,open,send,now,upcoming}=useClub()
 const [gid,setGid]=useState(modal.gid||''),g=getGame(gid)
 const [date,setDate]=useState(dateKey(now+day)),[time,setTime]=useState('19:00'),[duration,setDur]=useState(g?.minutes||90),[cap,setCap]=useState(g?.max||4)
 const [err,setErr]=useState('')
 const t=timeAt(date,time)
 const conflict=data.events.find(e=>e.index>=0&&e.index<e.cap&&e.start<t+duration*60000&&e.start+e.duration*60000>t)
 async function submit(ev){
  ev.preventDefault();const f=new FormData(ev.currentTarget)
  if(!g)return setErr('请先选择一个游戏')
  if(!(t>Date.now()))return setErr('请选择未来的开局时间')
  if(!f.get('place').trim())return setErr('请填写具体地点')
  const res=await send({type:'create',gid,date,start:t,cap:+cap,duration:+duration,place:f.get('place'),note:f.get('note')})
  if(res)open('event',{id:res.events[0].id,created:true})
 }
 return <form className="pad" onSubmit={submit}>
 <Title hint={online?'地点和备注对所有登录社员可见，请勿填写私人联系方式。':'访客体验仅在本机生效，请勿填写真实地址或个人信息。'}>发起组局</Title>
 <Field name="选择桌游"><Select required value={gid} onChange={e=>{setGid(e.target.value);const item=getGame(e.target.value);setCap(item.max);setDur(item.minutes)}}><option value="" disabled>从桌游仓库选择</option>{data.games.map(a=><option key={a.id} value={a.id}>{a.name}（{a.min}–{a.max} 人）</option>)}</Select></Field>
 {g?<div className="pickedGame"><img src={clubAsset(g.art)} alt=""/><GameMeta g={g}/></div>:<button type="button" className="link addLink" onClick={()=>open('add',{follow:true})}><Plus/>仓库没有？录入新桌游</button>}
 <div className="two">
 <Field name="开局日期"><input type="date" value={date} onChange={e=>setDate(e.target.value)} min={dateKey(now)} required/></Field>
 <Field name="时间（北京时间）"><input type="time" value={time} onChange={e=>setTime(e.target.value)} required/></Field>
 <Field name="预计时长（分钟）"><input type="number" value={duration} min="10" max="720" onChange={e=>setDur(e.target.value)} required/></Field>
 <Field name="总人数（含自己）"><input type="number" value={cap} min={Math.max(2,g?.min||2)} max={g?.max||30} onChange={e=>setCap(e.target.value)} required/></Field>
 </div>
 <Field name="集合地点"><input name="place" placeholder="店名、详细地址或房间号" maxLength="60" required/></Field>
 <Field name="组局说明（选填）"><textarea name="note" maxLength="350" placeholder="例如是否带新、费用和到场时间…" rows={3}/></Field>
 {conflict&&<div className="warn">这段时间你已预约《{getGame(conflict.gid).name}》，请留意时间冲突。</div>}
 {err&&<div className="warn">{err}</div>}
 <div className="actions"><Submit>发布组局</Submit></div></form>
}
async function compress(file){
 if(file.size>12*1024*1024)throw Error()
 const bitmap=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 canvas.width=800;canvas.height=440
 const ratio=Math.max(800/bitmap.width,440/bitmap.height),w=bitmap.width*ratio,h=bitmap.height*ratio
 canvas.getContext('2d').drawImage(bitmap,(800-w)/2,(440-h)/2,w,h);bitmap.close()
 return canvas.toDataURL('image/webp',0.8)
}
function Add(){
 const {online,modal,send,open,say}=useClub()
 const [art,choose]=useState(0),[cover,setCover]=useState(null),[uploading,setUpload]=useState(false)
 async function submit(e){
  e.preventDefault();const f=new FormData(e.currentTarget)
  if(+f.get('min')>+f.get('max'))return say('最少人数不能超过最多人数')
  const res=await send({type:'add',name:f.get('name'),category:+f.get('category'),level:+f.get('level'),min:+f.get('min'),max:+f.get('max'),minutes:+f.get('minutes'),desc:f.get('desc'),art,cover})
  if(res){const gid=res.games[0].id;modal.follow?open('create',{gid}):open('game',{id:gid});say('桌游已录入仓库')}
 }
 return <form className="pad" onSubmit={submit}>
 <Title>录入桌游</Title>
 <Field name="桌游名称"><input required name="name" maxLength="26" placeholder="输入桌游名称"/></Field>
 <div className="two">
 <Field name="玩法分类"><Select name="category">{categories.slice(1).map((c,i)=><option value={i+1} key={i}>{c}</option>)}</Select></Field>
 <Field name="上手难度"><Select name="level">{levels.map((c,i)=><option value={i} key={i}>{c}</option>)}</Select></Field>
 <Field name="最少人数"><input type="number" name="min" defaultValue="2" min="1" max="30" required/></Field>
 <Field name="最多人数"><input type="number" name="max" defaultValue="4" min="2" max="30" required/></Field>
 </div>
 <Field name="单局时长（分钟）"><input type="number" name="minutes" defaultValue="60" min="10" max="720" required/></Field>
 <div className="field"><span>桌游封面</span><div className="gallery">{Array.from({length:12},(_,i)=><button key={i} aria-label={'插画 '+(i+1)} className={!cover&&art===i?'selected':''} type="button" onClick={()=>{choose(i);setCover(null)}}><img src={clubAsset('/'+i+'.webp')} alt=""/></button>)}</div>
 {!online&&<label className="upload">{cover?<img alt="自定义封面" src={cover}/>:<Upload/>}{uploading?'处理中…':cover?'更换自定义封面':'上传自定义封面（12 MB 以内）'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const file=e.target.files[0];if(!file)return;setUpload(true);try{setCover(await compress(file))}catch{say('请选择 12 MB 以内的有效图片')}finally{setUpload(false)}}}/></label>}</div>
 <Field name="玩法简介（选填）"><textarea name="desc" rows={2} maxLength="350" placeholder="简单介绍这款桌游的玩法和亮点"/></Field>
 <div className="actions"><Submit disabled={uploading}>保存到仓库</Submit></div></form>
}
function Filters(){
 const {modal,filters,update,close}=useClub()
 const [v,set]=useState(filters),games=modal.games
 const change=x=>set(a=>({...a,...x}))
 return <form className="pad" onSubmit={e=>{e.preventDefault();update(v);close()}}><Title>筛选{games?'桌游':'组局'}</Title>
 <div className="field"><span>游戏难度</span><Choices options={['不限',...levels]} value={v.level} onChange={level=>change({level})}/></div>
 <div className="field"><span>{games?'游戏':'组局'}时长</span><Choices options={['不限','≤ 1 小时','1–2 小时','> 2 小时']} value={v.duration} onChange={duration=>change({duration})}/></div>
 <Field name={games?'适合的游玩人数':'至少剩余席位'}><input type="number" placeholder="不限" value={v.count||''} min="1" max="30" onChange={e=>change({count:+e.target.value})}/></Field>
 {!games&&<><Field name="指定日期"><input type="date" value={v.date} min={dateKey(Date.now())} onChange={e=>change({date:e.target.value,time:0})}/></Field>
 <label className="checkbox"><input type="checkbox" checked={v.only} onChange={e=>change({only:e.target.checked})}/>只看有空位的组局</label></>}
 <div className="actions"><button className="btn soft" type="button" onClick={()=>set({...v,count:0,only:false,duration:0,level:0,date:'',time:0})}>重置</button><Submit>应用筛选</Submit></div>
 </form>
}
function Profile(){
 const {online,logout,data,send,say,close}=useClub(),{me}=data
 const [av,setAv]=useState(me.av),[clear,set]=useState(false)
 return <form className="pad" onSubmit={async e=>{e.preventDefault();const name=new FormData(e.currentTarget).get('name');if(await send({type:'profile',name,av})){close();say('个人资料已更新')}}}>
 <Title hint="你的昵称和头像会显示在组局成员名单里。">个人设置</Title>
 <div className="avatars">{Array.from({length:12},(_,i)=><button aria-label={'头像 '+(i+1)} key={i} type="button" onClick={()=>setAv(i)} className={av===i?'selected':''}><Avatar p={{av:i,name:''}}/></button>)}</div>
 <Field name="小组昵称"><input name="name" required maxLength="12" defaultValue={me.name}/></Field>
 <div className="actions">{online&&<button type="button" onClick={logout}>退出登录</button>}<Submit>保存修改</Submit></div>
 {me.admin&&data.events.some(e=>e.demo)&&<div className="admin"><h3>示例场次管理</h3><p>清除大厅预设的体验场次和对应的预约，保留桌游仓库、订阅和成员自己发起的组局。此操作无法撤销。</p>
 {clear?<div className="actions"><button type="button" className="btn soft" onClick={()=>set(false)}>返回</button><button type="button" className="btn danger" onClick={async()=>{if(await send({type:'clear'})){close();say('已清除示例场次')}}}>确认清除</button></div>:<button type="button" className="dangerText" onClick={()=>set(true)}><Trash2/>清除示例场次</button>}</div>}
 </form>
}
function Mall(){
 const {coins,wallet,redeem,getGame}=useClub()
 const [kind,setKind]=useState('全部')
 const [log,setLog]=useState(false)
 const kinds=['全部',...new Set(prizes.map(p=>p.kind))]
 const list=prizes.filter(p=>kind==='全部'||p.kind===kind)
 const owned=id=>wallet.redeemed.filter(x=>x.id===id).length
 return <div className="pad mall">
 <div className="mallHead">
  <Title hint={'参加过一场 +'+playReward+' 铜币，对局获胜再 +'+winReward+'。在已预约的组局里点「我参加了」或「我赢了」。奖品只存在这台设备上。'}>购物商城</Title>
  <div className="coinPill"><Store/><span>铜币</span><strong>{coins}</strong></div>
 </div>
 <div className="mallTabs">
  {kinds.map(k=><button key={k} className={kind===k&&!log?'chosen':''} onClick={()=>{setKind(k);setLog(false)}}>{k}</button>)}
  <button className={log?'chosen':''} onClick={()=>setLog(true)}>我的兑换</button>
 </div>
 {log?wallet.redeemed.length?<div className="redeemLog">{[...wallet.redeemed].reverse().map((row,i)=>{const p=prizes.find(x=>x.id===row.id);return <div key={i}><Ticket/><div><strong>{p?.name||'奖品'}</strong><small>{dateLabel(row.at)} {hm(row.at)} · {p?.cost} 铜币</small></div></div>})}</div>:<Empty icon={Ticket} title="还没有兑换记录" hint="先在组局里领取参与或获胜铜币，再来兑换折扣券和奖品。"/>:
 <div className="prizeGrid">{list.map(p=>{
  const left=p.stock-owned(p.id), art=p.gid&&getGame(p.gid)?.art
  return <article key={p.id} className="prize">
   {art?<img src={clubAsset(art)} alt=""/>:<span className={'prizeMark k'+p.kind}>{p.kind==='折扣券'?<Ticket/>:<Store/>}</span>}
   <div><div className="prizeTitle"><b>{p.name}</b><em>{p.kind}</em></div><p>{p.desc}</p>
   <div className="prizeFoot"><span>{p.cost} 铜币</span><small>剩 {Math.max(0,left)}</small>
   <button className="btn small primary" disabled={left<=0||coins<p.cost} onClick={()=>redeem(p)}>{left<=0?'已兑完':coins<p.cost?'铜币不足':'兑换'}</button></div></div>
  </article>})}</div>}
 </div>
}
function Messages(){
 const {data,open}=useClub()
 return <div className="pad"><Title>消息通知</Title>{data.me.notes.map((n,i)=>{
 const active=data.events.some(e=>e.id===n.eid)
 return <button key={i} className="message" disabled={!active} onClick={()=>open('event',{id:n.eid})}><span><Bell/></span><div>{n.text}<small>{dateLabel(n.at)} {hm(n.at)}</small></div>{active&&<ChevronRight/>}</button>})}
 </div>
}
