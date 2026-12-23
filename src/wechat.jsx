import {useState} from 'react'
import {useClub} from './ui.jsx'
import './wechat.css'

export function WechatLink(){
 const {busy,send,open,say,now,data}=useClub()
 const [code,setCode]=useState(''),[unlink,setUnlink]=useState(false)
 const link=data.me.wechat
 const pending=link?.status==='pending'&&link.expires>now
 const linked=link?.status==='linked'
 const ready=link?.status==='ready'&&link.expires>now
 async function run(type){
  const result=await send({type,checkCode:link?.checkCode})
  if(!result)return
  setCode(result.pairCode||'')
  setUnlink(false)
  if(type==='wx.confirm')say('已关联微信，下次可直接在小程序登录')
  if(type==='wx.unlink')say('已解除微信绑定，社员数据不变')
 }
 return <div className="pad wxLink">
  <div className="modalTitle"><h2>微信小程序</h2><p>绑定后，两个入口共用预约、订阅、头像和 rc 余额。管理员发放 rc 须用指定邮箱验证登录。</p></div>
  {!link?<p>绑定暂未开放。</p>:linked?<section>
   <h3>{unlink?'确认解除绑定？':'已绑定微信'}</h3>
   <p>{unlink?'该微信将不能再访问这个账号。网页版仍可登录，预约和余额会保留。':'切换微信账号前，请先解除当前绑定。'}</p>
   {unlink?<div className="actions"><button className="btn soft" disabled={busy} onClick={()=>setUnlink(false)}>返回</button><button className="btn danger" disabled={busy} onClick={()=>run('wx.unlink')}>确认解除</button></div>:<button className="dangerText" onClick={()=>setUnlink(true)}>解除绑定</button>}
  </section>:pending?<section>
   <h3>核对两端的号码</h3><strong>{link.checkCode}</strong>
   <p>仅当你本人的小程序显示相同号码时确认。若号码不一致或并非本人操作，请立即取消。</p>
   <div className="actions"><button className="btn soft" disabled={busy} onClick={()=>run('wx.cancel')}>取消绑定</button><button className="btn primary grow" disabled={busy} onClick={()=>run('wx.confirm')}>号码一致，确认绑定</button></div>
  </section>:ready&&code?<section>
   <h3>在小程序「我的」输入以下绑定码</h3>
   <strong>{code.match(/.{4}/g).join(' ')}</strong>
   <p>5 分钟内有效，仅供自己使用。输入后返回这里，核对两端显示的 6 位数字。</p>
   <div className="actions"><button disabled={busy} onClick={()=>run('wx.cancel')}>作废</button><button className="btn primary grow" disabled={busy} onClick={async()=>{try{await navigator.clipboard.writeText(code);say('已复制绑定码')}catch{say('请手动复制上方绑定码')}}}>复制绑定码</button></div>
  </section>:<section>
   <h3>关联本人的微信</h3>
   <p>打开小程序，点击「微信登录」。把这里生成的绑定码填到小程序中，再回到本页确认。请勿将绑定码发给他人。</p>
   <button className="btn primary" disabled={busy} onClick={()=>run('wx.begin')}>{ready?'作废旧码并重新生成':'生成绑定码'}</button>
  </section>}
  <button className="wxReturn" disabled={busy} onClick={()=>open('profile')}>返回个人设置</button>
 </div>
}
