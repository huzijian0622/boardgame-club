import {writeFile} from 'node:fs/promises'
import {functionURL} from '../src/entry.js'
// Never ship an API key for the server. Only allow explicitly anonymous
// CloudBase publishable credentials. Never log the token or user values.
export function publicClient(input){
 const key=(input||'').trim()
 if(!key)return ''
 let claims={}
 try{claims=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString())}catch{}
 const kind=[claims.role,claims.type,claims.key_type,claims.keyType,claims.scope,claims.sub,claims.user_type].map(v=>String(v).toLowerCase())
 const allowed=['publish_key','publishable','publishable_key','anon','anonymous']
 if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)||kind.some(s=>/admin|api_key|service_role/.test(s))||!kind.some(s=>allowed.includes(s))){
  throw Error('Expected an anonymous CloudBase client Publishable Key. Build stopped.')
 }
 return key
}
export async function configuration(){
 const key=publicClient(process.env.TCB_PUBLISHABLE_KEY)
 await writeFile('dist/invitation-client.json',JSON.stringify({key}))
 if(!key)console.log('Group card mode until a client Publishable Key is configured')
}
// Before changing production code, distinguish a gateway rejection from a
// function error the incoming deployment may repair. After deploy require ready.
export async function verifyGateway({beforeDeploy=false}={}){
 const key=publicClient(process.env.TCB_PUBLISHABLE_KEY)
 if(!key)return
 for(let attempt=0;attempt<5;attempt++){
  const res=await fetch(functionURL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({channel:'club-room-1',op:'health'})})
  const data=await res.json().catch(()=>null)
  if(res.status===403&&data?.code==='ACCESS_DENIED'){
   throw Error('403 ACCESS_DENIED · 请检查 CloudBase 环境管理 → 安全管控 → OPA 策略鉴权，确认 anon 可 POST /v1/functions/boardclubV2，且没有匹配的 deny。参见 WECHAT.md。')
  }
  if(res.status===401||res.status===403)throw Error('CloudBase rejected anonymous room access (HTTP '+res.status+'). Check client key and gateway policy.')
  if(beforeDeploy&&res.ok&&data)return
  if(res.ok&&data?.ready===true){console.log('Anonymous invitation endpoint verified',data.mode);return}
  if(attempt===4)throw Error('Anonymous room endpoint unavailable: '+res.status+' '+String(data?.code||'INVALID_RESPONSE').replace(/[^A-Z_]/g,'').slice(0,32))
  await new Promise(done=>setTimeout(done,3000))
 }
}
