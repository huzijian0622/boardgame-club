import {useEffect,useState} from 'react'
import {Field,useClub} from './ui.jsx'
export const hosted=location.hostname.endsWith('.tcloudbaseapp.com')
let loading
export function cloud(){
 if(window.clubCloud)return Promise.resolve(window.clubCloud)
 return loading??=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=__CLUB_CLOUD_URL__
  script.onerror=reject
  script.onload=()=>window.clubCloud?resolve(window.clubCloud):reject()
  document.head.append(script)
 }).catch(e=>{loading=null;throw e})
}
export function Account(){
 const {connect,busy,reauth}=useClub()
 const [expired,setExpired]=useState(reauth)
 const [verify,setVerify]=useState(null),[message,set]=useState(''),[sending,wait]=useState(false)
 const [ready,setReady]=useState(false)
 const [email,setEmail]=useState('')
 useEffect(()=>{
  let current=true
  if(!expired&&!email&&!verify&&!ready){
   cloud().then(client=>client.hasSession?.()).then(active=>{if(current&&active)setReady(true)}).catch(()=>{})
  }
  return ()=>{current=false}
 },[expired,email,verify,ready])
 async function submit(e){
  e.preventDefault()
  if(sending||busy)return
  set('')
  if(ready||verify){
   const code=verify?new FormData(e.currentTarget).get('token').trim():''
   const error=await connect(verify,code,()=>{setReady(true);setVerify(null)})
   if(error?.reauth){
    setReady(false)
    setVerify(null)
    setExpired(true)
    return
   }
   if(error)set(error)
   return
  }
  const address=new FormData(e.currentTarget).get('email').trim()
  setEmail(address)
  wait(true)
  try{
   const check=await (await cloud()).requestCode(address)
   setVerify(()=>check)
  }catch{set('验证码发送失败，请检查邮箱地址，稍后重试。')}
  finally{wait(false)}
 }
 async function reset(){
  if(ready){
   wait(true)
   try{await (await cloud()).logout()}
   catch{set('退出当前账号失败，请检查网络后重试。');return}
   finally{wait(false)}
  }
  setReady(false);setVerify(null);set('')
 }
 return <form className="pad" onSubmit={submit}>
 <div className="modalTitle"><h2>{ready?'回到桌游社':'登录桌游社'}</h2>
 <p>{ready?'邮箱已验证，可以直接连接共享大厅。':verify?'请查看邮箱，输入刚收到的验证码。':expired?'上次登录已失效，请重新验证社员邮箱。原有预约和余额会保留。':'首次验证将自动注册。登录后与社员共享组局，访客记录保留在本机。'}</p></div>
 {!ready&&<Field name="邮箱"><input type="email" name="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} readOnly={!!verify||sending} required placeholder="你的常用邮箱"/></Field>}
 {verify&&<Field name="验证码"><input name="token" autoComplete="one-time-code" inputMode="numeric" required placeholder="输入邮箱验证码"/></Field>}
 {message&&<p role="alert">{message}</p>}
 <div className="actions">{(verify||ready)&&<button type="button" disabled={busy||sending} onClick={reset}>{ready?'换个邮箱':'重新获取'}</button>}
 <button disabled={busy||sending} className="btn primary grow">{busy||sending?'连接中…':ready&&message?'重新连接':verify||ready?'进入共享大厅':'获取验证码'}</button></div>
 </form>
}
