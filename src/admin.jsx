import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowUpRight,Plus,ChevronRight,ImagePlus,Trash2,Undo2,Tags,Search,RefreshCw,LogOut,Mail,ArrowRight,X,Check,Pencil,ShieldCheck,CloudCheck,KeyRound,Boxes,EyeOff,Eye,CheckCircle2} from 'lucide-react'
import {sendCode,request,logout,compress,privateCover} from './operator.js'
import {displayGame} from './catalog.js'
import {levels} from './data.js'
import {useCover} from './web-service.js'
import './admin.css'

const states={active:'已上架',hidden:'已下架',deleted:'回收站'}
const empty={name:'',en:'',tag:'',min:null,max:null,minutes:null,level:null,desc:'',aliases:[],feature:'',status:'active'}
const newGame=()=>({...empty})
function Login({onSuccess,message}){
 const [email,setEmail]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false)
 const [step,verify]=useState(false),[error,fail]=useState(message),[seconds,tick]=useState(0)
 const check=useRef()
 useEffect(()=>{
  if(seconds>0){const id=setTimeout(()=>tick(seconds-1),1000);return ()=>clearTimeout(id)}
 },[seconds])
 async function send(){
  setBusy(true);fail('');setCode('')
  try{check.current=await sendCode(email.toLowerCase().trim());verify(true);tick(60)}
  catch(e){fail(e.message)}finally{setBusy(false)}
 }
 async function submit(e){
  e.preventDefault()
  if(!step)return send()
  setBusy(true);fail('')
  try{onSuccess(await check.current(code))}
  catch(e){fail(e.message);if(e.code){verify(false);tick(0)}}
  finally{setBusy(false)}
 }
 return <main className="signin">
  <div className="illustration" aria-hidden="true">
   <div className="orbit"></div>
   <img className="box left" src="/1.webp" alt=""/><img className="box right" src="/15.webp" alt=""/>
   <img className="box center" src="/0.webp" alt=""/>
   <img className="pawn" src="/intro-meeple.webp" alt=""/><img className="die" src="/intro-die.webp" alt=""/>
  </div>
  <section className="gate">
   <div className="kicker"><ShieldCheck size={18}/> 管理员专用</div>
   <h1>{step?'验证邮箱':'仓库管理'}</h1>
   <p>{step?'验证码已发送至 '+email:'验证管理员邮箱，同步管理网页和小程序的桌游。'}</p>
   <form onSubmit={submit}>
    {step?<label>邮箱验证码<div className="field"><KeyRound/><input key="otp" autoFocus inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} placeholder="输入邮件中的数字" maxLength={10} pattern="[0-9]{4,10}" required/></div></label>
     :<label>管理员邮箱<div className="field"><Mail/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="输入已授权的邮箱" maxLength={254} required/></div></label>}
    {error&&<p role="alert">{error}</p>}
    <button className="primary full" disabled={busy}>{busy?'请稍候…':step?'进入后台':'获取验证码'}<ArrowRight/></button>
    {step&&<div className="spread"><button type="button" disabled={busy} onClick={()=>{fail('');verify(false)}}>更换邮箱</button>
     <button type="button" disabled={busy||seconds>0} onClick={send}>{seconds>0?seconds+' 秒后重发':'重新发送'}</button></div>}
   </form>
  </section>
 </main>
}
function Dialog({title,onClose,busy,children,small}){
 const ref=useRef()
 useEffect(()=>{ref.current.showModal()},[])
 return <dialog className={small?'small':''} ref={ref} aria-labelledby="title" onCancel={e=>{e.preventDefault();if(!busy)onClose()}}>
  <div className="spread dialogHead"><h2 id="title">{title}</h2><button className="icon" aria-label="关闭" disabled={busy} onClick={onClose}><X/></button></div>
  {children}
 </dialog>
}
function Editor({data,item,busy,save,close,error}){
 const [g,update]=useState({...item,aliases:item.aliases.join('，')})
 const [image,setImage]=useState(),[hint,fail]=useState(''),[loading,load]=useState(false)
 const current=useCover(displayGame(item),privateCover)
 const field=k=>({value:g[k]??'',onChange:e=>update({...g,[k]:e.target.value})})
 async function upload(e){
  const file=e.target.files?.[0]
  if(!file)return
  e.target.value=''
  fail('');load(true)
  try{setImage(await compress(file))}catch(e){fail(e.message)}finally{load(false)}
 }
 function submit(e){
  e.preventDefault()
  fail('')
  if(!image&&!g.id)return fail('请上传封面。')
  const game={...g,aliases:g.aliases.split(/[,，、]/).map(t=>t.trim()).filter(Boolean)}
  for(const k of ['min','max','minutes','level'])game[k]=g[k]==null||g[k]===''?null:Number(g[k])
  if((game.min===null)!==(game.max===null)||game.min>game.max)return fail('请完整填写人数范围，最大人数不能小于最小人数。')
  save('saveGame',{game,image},game.status==='active'?'已保存并上架':'已保存，暂未上架')
 }
 return <Dialog title={g.id?'编辑桌游':'新增桌游'} onClose={close} busy={busy}>
  <form onSubmit={submit}>
   <fieldset disabled={busy} className="editor">
    <div className="media">
     <label className="upload">
      <input type="file" disabled={loading} accept="image/png,image/jpeg,image/webp" onChange={upload} aria-label="上传封面"/>
      {image||item.id?<img src={image||current} alt="封面预览"/>:<ImagePlus size={44}/>}
      <span>{loading?'处理中…':image||item.id?'更换封面':'上传封面'}</span>
     </label>
     <small>JPG、PNG 或 WebP，最大 12 MB。保存时自动压缩。</small>
     <label>显示状态<select {...field('status')}><option value="active">上架</option><option value="hidden">暂不上架</option></select></label>
     <label>推荐位置<select {...field('feature')}><option value="">常规展示</option><option value="week">本周推荐</option><option value="hot">热门</option></select></label>
    </div>
    <div className="details">
     <label>桌游名称<input {...field('name')} placeholder="填写中文名称" required maxLength={40}/></label>
     <label>外文名<input {...field('en')} maxLength={80} placeholder="选填"/></label>
     <div className="pair">
      <label>玩法分类<select {...field('tag')}><option value="">待确认</option>{data.tags.map(t=><option key={t}>{t}</option>)}</select></label>
      <label>难度<select {...field('level')}><option value="">待确认</option>{levels.map((t,i)=><option value={i} key={t}>{t}</option>)}</select></label>
     </div>
     <div className="spec">
      <label>最少人数<input {...field('min')} type="number" min="1" max="30" placeholder="待定"/></label>
      <label>最多人数<input {...field('max')} type="number" min="1" max="30" placeholder="待定"/></label>
      <label>时长（分钟）<input {...field('minutes')} type="number" min="5" max="720" placeholder="待定"/></label>
     </div>
     <label>搜索别名<input {...field('aliases')} placeholder="多个别名用逗号分隔" maxLength={328}/></label>
     <label>玩法介绍<textarea {...field('desc')} maxLength={500} placeholder="介绍玩法、主题或适合的人群" rows={4}/></label>
    </div>
   </fieldset>
   {(hint||error)&&<p className="pad" role="alert">{hint||error}</p>}
   <div className="dialogFoot"><button type="button" disabled={busy} onClick={close}>取消</button><button className="primary" disabled={busy||loading}><Check/>{busy?'保存中…':g.status==='active'?'保存并上架':'保存'}</button></div>
  </form>
 </Dialog>
}
function Categories({data,busy,save,close,error}){
 const [from,edit]=useState(''),[name,change]=useState('')
 function submit(e){
  e.preventDefault()
  if(!name.trim())return
  save('tag',{from,to:name.trim()},'分类已更新')
 }
 return <Dialog title="分类管理" small onClose={close} busy={busy}>
  <section className="pad">
   <form className="addTag" onSubmit={submit}>
    <input required value={name} onChange={e=>change(e.target.value)} maxLength={10} placeholder={from?'新的分类名称':'输入新分类名称'}/>
    <button className="primary" disabled={busy}>{from?'保存':'添加'}</button>
    {from&&<button type="button" onClick={()=>{edit('');change('')}}>取消</button>}
   </form>
   {error&&<p role="alert">{error}</p>}
   {data.tags.map(t=>{
    const n=data.items.filter(g=>g.tag===t).length
    return <div className="tagRow" key={t}><strong>{t}</strong><small>{n} 款</small>
     <button disabled={busy} aria-label={'修改'+t} onClick={()=>{edit(t);change(t)}}><Pencil/></button>
     <button className="danger" disabled={busy||!!n} aria-label={'删除'+t} onClick={()=>save('tag',{from:t,to:''},'已移除分类')}><Trash2/></button></div>
   })}
   <p className="hint">改名会同步更新该分类下的所有桌游。只能移除未使用的分类。</p>
  </section>
 </Dialog>
}
function Row({item,onEdit,change,busy}){
 const game=displayGame(item),image=useCover(game,privateCover)
 const trash=item.status==='deleted',live=item.status==='active'
 return <div className="gameRow">
  <div className="identity"><img src={image} alt=""/><div><strong>{item.name}</strong>{game.badge&&<em>{game.badge}</em>}<small>{item.en||game.tag}</small></div></div>
  <div className="info">{game.tag}</div>
  <div className="specs">{game.players}<span> · </span>{game.length}</div>
  <div className={'state '+item.status}>{states[item.status]}</div>
  <div className="actions">
   {trash?<button disabled={busy} onClick={()=>change('hidden')}><Undo2/>恢复</button>:<>
    <button disabled={busy} onClick={onEdit}><Pencil/>编辑</button>
    <button disabled={busy} onClick={()=>change(live?'hidden':'active')}>{live?<EyeOff/>:<Eye/>}{live?'下架':'上架'}</button>
   </>}
   <button disabled={busy} className="icon danger" aria-label={trash?'彻底删除':'移入回收站'} onClick={()=>change(trash?'purge':'deleted')}><Trash2/></button>
  </div>
 </div>
}
function Dashboard({initial,exit}){
 const [data,replace]=useState(initial),[status,filter]=useState('all'),[q,search]=useState('')
 const [modal,show]=useState(null),[busy,setBusy]=useState(false),[error,fail]=useState(''),[notice,tell]=useState('')
 function open(value){fail('');show(value)}
 const close=()=>open(null)
 useEffect(()=>{if(notice){const id=setTimeout(()=>tell(''),3000);return ()=>clearTimeout(id)}},[notice])
 async function save(op,params={},message){
  if(busy)return
  setBusy(true);fail('');tell('')
  try{
   const result=await request(op,{rev:data.rev,...params})
   replace(result);close();tell(message)
   if(op==='saveGame'){search('');filter('all')}
  }catch(e){
   if(e.code==='ADMIN')exit(e.message)
   else fail(e.message)
  }finally{setBusy(false)}
 }
 const match=(g,t)=>t==='all'?g.status!=='deleted':g.status===t
 const list=data.items.filter(g=>match(g,status)&&[g.name,g.en,g.tag,...g.aliases].join(' ').toLowerCase().includes(q.toLowerCase().trim()))
 const changes={hidden:'下架',active:'上架',deleted:'移至回收站',purge:'彻底删除'}
 const action=modal?.item?.status==='deleted'&&modal.status==='hidden'?'恢复为下架状态':changes[modal?.status]
 return <main className="dash">
  <div className="spread heading">
   <div><div className="kicker"><CloudCheck/> 云端仓库</div><h1>桌游管理</h1></div>
   <div className="controls">
    <button className="secondary" disabled={busy} onClick={()=>open({tags:true})}><Tags/>分类管理</button>
    <button className="primary" disabled={busy} onClick={()=>open({edit:newGame()})}><Plus/>新增桌游</button>
   </div>
  </div>
  <section className="board">
   <div className="toolbar spread">
    <nav>{Object.entries({all:'全部',...states}).map(([key,label])=><button key={key} onClick={()=>filter(key)} aria-pressed={key===status}>{label}<b>{data.items.filter(g=>match(g,key)).length}</b></button>)}</nav>
    <div className="tools"><div className="field"><Search/><input type="search" value={q} onChange={e=>search(e.target.value)} placeholder="搜索名称、别名或分类"/></div>
     <button className="icon" disabled={busy} aria-label="刷新仓库" onClick={()=>save('manage',{},'仓库已刷新')}><RefreshCw/></button>
    </div>
   </div>
   {!modal&&error&&<p className="pad" role="alert">{error}</p>}
   <div className="gameRow labels"><span>桌游</span><span>玩法分类</span><span>人数与时长</span><span>状态</span><span>操作</span></div>
   {list.map(g=><Row key={g.id} item={g} busy={busy} onEdit={()=>open({edit:g})} change={status=>open({status,item:g})}/>)}
   {!list.length&&<div className="empty"><Boxes size={38}/><p>{q?'没有找到匹配的桌游':'这里还没有桌游'}</p>{q&&<button onClick={()=>search('')}>清空搜索</button>}</div>}
  </section>
  <div className="spread foot"><span>网页和小程序刷新后同步</span><span>版本 {data.rev}</span></div>
  {modal?.edit&&<Editor {...{data,busy,save,close,error}} item={modal.edit}/>}
  {modal?.tags&&<Categories {...{data,busy,save,close,error}}/>}
  {modal?.status&&<Dialog small title={action} onClose={close} busy={busy}>
   <div className="pad"><p>将《{modal.item.name}》{action}？</p>
   <p className="hint">{modal.status==='purge'?'删除后无法从回收站恢复。':modal.status==='active'?'网页和小程序刷新后即可查看。':'网页和小程序刷新后将不再显示此桌游。'}</p>
   {error&&<p role="alert">{error}</p>}</div>
   <div className="dialogFoot"><button onClick={close} disabled={busy}>取消</button>
    <button className={['purge','deleted'].includes(modal.status)?'primary red':'primary'} disabled={busy} onClick={()=>save('status',{id:modal.item.id,status:modal.status},'已'+action)}>确认{action}</button>
   </div>
  </Dialog>}
  {notice&&<div role="status" className="toast"><CheckCircle2/>{notice}</div>}
 </main>
}
function App(){
 const [data,setData]=useState(null),[message,info]=useState('')
 function exit(message=''){logout();setData(null);info(message)}
 return <>
  <header><div className="spread top"><div className="brand"><img src="/logo.svg" alt=""/>桌游社<span>管理后台</span></div>
   <div className="links"><a href="/#library" target="_blank" rel="noopener">查看网站 <ArrowUpRight/></a>
   {data&&<button onClick={()=>exit()}><LogOut/>退出</button>}</div>
  </div></header>
  {data?<Dashboard initial={data} exit={exit}/>:<Login onSuccess={setData} message={message}/>}
 </>
}
createRoot(document.getElementById('app')).render(<App/>)
