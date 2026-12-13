import {useState} from 'react'
import {Field,useClub} from './ui.jsx'
export const hosted=location.hostname.endsWith('.tcloudbaseapp.com')
export function cloud(){
 if(window.clubCloud)return Promise.resolve(window.clubCloud)
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='/cloud.js'
  script.onerror=reject
  script.onload=()=>window.clubCloud?resolve(window.clubCloud):reject()
  document.head.append(script)
 })
}
export function Account(){
 const {connect,busy}=useClub()
 const [verify,setVerify]=useState(null),[message,set]=useState(''),[sending,wait]=useState(false)
 async function submit(e){
  e.preventDefault()
  const values=new FormData(e.currentTarget)
  set('')
  if(verify){
   const error=await connect(verify,values.get('token').trim())
   if(error)set(error)
   return
  }
  wait(true)
  try{
   const check=await (await cloud()).requestCode(values.get('email').trim())
   setVerify(()=>check)
  }catch{set('验证码发送失败，请检查邮箱地址，稍后重试。')}
  finally{wait(false)}
 }
 return <form className="pad" onSubmit={submit}>
 <div className="modalTitle"><h2>登录桌游社</h2>
 <p>{verify?'请查看邮箱，输入刚收到的验证码。':'首次验证将自动注册。登录后与社员共享组局，访客记录保留在本机。'}</p></div>
 <Field name="邮箱"><input type="email" name="email" autoComplete="email" readOnly={!!verify||sending} required placeholder="你的常用邮箱"/></Field>
 {verify&&<Field name="验证码"><input name="token" autoComplete="one-time-code" inputMode="numeric" required placeholder="输入邮箱验证码"/></Field>}
 {message&&<p role="alert">{message}</p>}
 <div className="actions">{verify&&<button type="button" disabled={busy} onClick={()=>{setVerify(null);set('')}}>重新获取</button>}
 <button disabled={busy||sending} className="btn primary grow">{busy||sending?'连接中…':verify?'进入共享大厅':'获取验证码'}</button></div>
 </form>
}
