import {useState} from 'react'
import {ArrowLeft,ArrowRight,Check,CheckCircle2,ShieldCheck,Search} from 'lucide-react'
import {useClub,Avatar,Field,hm,dateLabel} from './ui.jsx'
import {originalSpirits,spiritById} from './spirits.js'
import './rc.css'

const tabs=['发放 rc','补录头像','发放记录']
const label=m=>m.name+(m.self?'（我）':'')

function Members({members,target,choose}){
 const [query,search]=useState('')
 const matches=members.filter(m=>label(m).toLowerCase().includes(query.trim().toLowerCase())||m.id.slice(-6).includes(query.trim()))
 return <section className="rcPick" aria-label="选择社员">
  <h3>选择社员 <small>共 {members.length} 人</small></h3>
  {members.length>4&&<label className="rcSearch"><Search size={16}/><input type="search" aria-label="搜索社员" value={query} placeholder="搜索昵称或编号" onChange={e=>search(e.target.value)}/></label>}
  <div className="rcMembers">
   {matches.map(m=><button type="button" key={m.id} aria-pressed={target===m.id} onClick={()=>choose(m.id)}>
    <Avatar p={m}/><span>{label(m)}</span><small>#{m.id.slice(-6)}</small><i>{target===m.id&&<Check size={14}/>}</i>
   </button>)}
   {!matches.length&&<p className="muted">没有匹配的社员</p>}
  </div>
 </section>
}
function History({rows}){
 return <section className="rcLog">
  {rows.length?<><h3>最近发放</h3>{rows.map((row,i)=><div key={i}>
   <span>{row.name}<small>{dateLabel(row.at)} {hm(row.at)}{row.reason&&' · '+row.reason}</small></span>
   <b>+{row.amount} rc</b>
  </div>)}</>:<p>还没有发放记录</p>}
 </section>
}
export function RcAdmin(){
 const {data,busy,send,open}=useClub()
 const [tab,setTab]=useState(0),[target,choose]=useState(''),[amount,setAmount]=useState(''),[reason,setReason]=useState('')
 const [avatar,pick]=useState(''),[pending,review]=useState(null),[done,finish]=useState(false)
 if(!data.me.admin||!data.members)return <div className="pad">只有管理员可以使用此功能。</div>
 const member=data.members.find(m=>m.id===target)
 const restore=tab===1
 const validAmount=/^\d+$/.test(amount)&&Number(amount)>0&&Number.isSafeInteger(Number(amount))
 const valid=!!member&&(restore?!!avatar:validAmount)
 function reset(){
  choose('');setAmount('');setReason('');pick('');review(null);finish(false)
 }
 function prepare(e){
  e.preventDefault()
  if(!valid||busy)return
  review(restore?{type:'restoreAvatar',target,id:avatar}:{type:'grantRC',target,amount:Number(amount),reason:reason.trim(),requestId:crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-')})
 }
 async function confirm(){
  if(!busy&&await send(pending))finish(true)
 }
 return <div className="pad rcPanel">
  <h2><ShieldCheck size={24}/>社员管理</h2>
  {pending?<div className="rcConfirm">
   {done?<CheckCircle2 className="rcSuccess" size={52}/>:<Avatar p={member}/>}
   <h3>{done?(restore?'头像已补录':'发放成功'):(restore?'确认补录头像？':'确认发放 rc？')}</h3>
   <p>{label(member)} <small>#{member.id.slice(-6)}</small></p>
   <strong>{restore?<><Avatar p={{special:avatar}}/>{spiritById(avatar).name}</>:'+'+pending.amount+' rc'}</strong>
   {pending.reason&&<p>{pending.reason}</p>}
   <p>{done?'已向社员发送到账通知。':restore?'本次只补录头像，不改变 rc 余额。':'确认后将立即到账，并向社员发送通知。'}</p>
   <div className="actions">
    {done?<><button className="btn soft" onClick={reset}>{restore?'继续补录':'继续发放'}</button><button className="btn grow rcGo" onClick={()=>open('mall')}>返回商城</button></>:
     <><button disabled={busy} className="btn soft" onClick={()=>review(null)}>返回修改</button><button disabled={busy} className="btn grow rcGo" onClick={confirm}>{busy?'提交中…':restore?'确认补录':'确认发放'}</button></>}
   </div>
  </div>:<>
   <div className="rcTabs">{tabs.map((title,i)=><button key={i} aria-pressed={tab===i} onClick={()=>setTab(i)}>{title}</button>)}</div>
   {tab===2?<History rows={data.grants}/>:<form onSubmit={prepare}>
    <Members members={data.members} target={target} choose={choose}/>
    {restore?<div className="rcRestore">
     <h3>选择旧版已兑换的头像</h3>
     <div>{originalSpirits.map(s=><button key={s.id} type="button" aria-pressed={avatar===s.id} onClick={()=>pick(s.id)}><Avatar p={{special:s.id}}/>{s.name}</button>)}</div>
    </div>:<>
     <Field name="发放数量" className="rcAmount"><span><input aria-label="发放数量" type="text" inputMode="numeric" placeholder="输入正整数" value={amount} onChange={e=>setAmount(e.target.value)}/><b>rc</b></span></Field>
     {amount&&!validAmount&&<p role="alert">请填写有效的正整数</p>}
     <div className="rcPresets">{[40,80,160,300].map(n=><button type="button" key={n} aria-pressed={String(n)===amount} onClick={()=>setAmount(String(n))}>{n}</button>)}</div>
     <Field name="发放原因（选填）"><input placeholder="周末桌游局签到、获得本场胜利等" value={reason} maxLength={40} onChange={e=>setReason(e.target.value)}/></Field>
    </>}
    <div className="actions">
     <button type="button" className="rcBack" onClick={()=>open('mall')}><ArrowLeft size={16}/>商城</button>
     <button className="btn grow rcGo" disabled={busy||!valid}>核对{restore?'头像':'发放信息'}<ArrowRight/></button>
    </div>
   </form>}
  </>}
 </div>
}
