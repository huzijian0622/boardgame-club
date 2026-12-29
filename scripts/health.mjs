import manager from '@cloudbase/manager-node'
const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey)throw Error('Missing deployment config')
const api=manager.init({envId,secretId,secretKey,...(region?{region}:{})})
const {CdnDomain}=await api.hosting.checkStatus()
if(!/^[a-z0-9.-]+$/i.test(CdnDomain))throw Error('Missing static host')
const response=await fetch('https://'+CdnDomain+'/',{redirect:'error',signal:AbortSignal.timeout(10000)})
const html=await response.text()
if(!response.ok||!html.includes('桌游仓库与预约')||html.includes('cloud.js'))throw Error('Verify static hosting')
console.log('Static invitation site available')


// A failed deployment may leave an old or empty client config on the CDN.
// Check the candidate separately so an operator can test policy changes
// before publishing or redeploying the function. Never print raw policies,
// token claims, request headers, function parameters or server messages.
import {functionURL} from '../src/entry.js'
import {publicClient} from './public-client.mjs'
async function inspectPolicy(){
 try{
  const profile=await api.permission.describeAuthzProfile()
  console.log('Gateway engine',profile.engine,'PostgreSQL',profile.isPostgresql)
 }catch{console.warn('Cannot read gateway profile with the deployment account')}
 for(const name of ['authz.user.rego','authz.platform.extension.rego']){
  try{
   const {Item}=await api.permission.describeEnvAuthzConfig({key:name})
   const source=Item.Value.replace(/#.*$/mg,'').trim()
   console.log('Gateway policy',name,'present',!!source,'mentions deny',/\bdeny\b/.test(source),
    'mentions function',/boardclubV2/.test(source),'anonymous identities',/"anon(ymous)?"/.test(source))
  }catch(e){
   console.warn('Gateway policy unavailable',name,/UnauthorizedOperation/.test(e.code)?'CAM DescribeEnvConfig denied':'lookup failed')
  }
 }
}
const config=await fetch('https://'+CdnDomain+'/invitation-client.json',{redirect:'error',signal:AbortSignal.timeout(10000)})
if(!config.ok)throw Error('Client configuration unavailable')
const deployed=publicClient((await config.json()).key)
const candidate=publicClient(process.env.TCB_PUBLISHABLE_KEY)
const key=candidate||deployed
console.log('Client access',!key?'local only':key===deployed?'published':'pending release')
if(key){
 const claims=JSON.parse(Buffer.from(key.split('.')[1],'base64url'))
 console.log('Client role',claims.role==='anon'?'PG anon':claims.role==='anonymous'?'anonymous':'publishable')
 const res=await fetch(functionURL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
  body:JSON.stringify({channel:'club-room-1',op:'health'})})
 const health=await res.json()
 if(res.status===403&&health.code==='ACCESS_DENIED'){
  const reason=String(health.message||'')
  const tags=['deny','anonymous','anon','allow','login','guest','origin','referer','policy','permission','group','IP','user','function','未登录','匿名','鉴权','策略','访客'].filter(tag=>reason.toLowerCase().includes(tag.toLowerCase()))
  console.warn('Gateway reason categories',tags.join(',')||'no detail')
  await inspectPolicy()
  throw Error('CloudBase OPA ACCESS_DENIED for POST /v1/functions/boardclubV2')
 }
 if(!res.ok||!health.ready)throw Error('Anonymous room health failed, HTTP '+res.status)
 console.log('Room database ready. Invitation mode',health.mode)
}else{
 console.warn('::warning::Anonymous client pending. Only local invitations are enabled.')
}
