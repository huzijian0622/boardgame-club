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

// Diagnose which public endpoint can serve account-free reservations.
// Report only the presence of the expected route and deployment settings.
async function inspect(name,check){
 try{console.log('Invitation check',name,await check())}
 catch(e){console.log('Invitation check',name,String(e.code||e.name).replace(/[^a-zA-Z0-9_.-]/g,'').slice(0,60))}
}
await inspect('routes',async()=>{
 const {Domains=[]}=await api.env.describeHttpServiceRoute({EnvId:envId})
 return Domains.map(site=>({
  type:site.Domain===CdnDomain?'hosting':site.Domain?.endsWith('.tcloudbasegateway.com')?'gateway':site.Domain?.split('.').slice(-3).join('.'),
  routes:site.Routes?.length||0,room:site.Routes?.some(r=>r.Path==='/club-room'&&r.UpstreamResourceName==='boardclubV2'&&!r.EnableAuth)||false
 }))
})
await inspect('function settings',async()=>{
 const details=await api.functions.getFunctionDetail('boardclubV2')
 const keys=(details.Environment?.Variables||[]).map(item=>item.Key)
 return {database:keys.includes('CLOUDBASE_APIKEY'),wxCode:keys.includes('WECHAT_APP_SECRET'),runtime:details.Runtime}
})
await inspect('anonymous access',async()=>{
 const result=await api.env.describeApiKeyList({KeyType:'publish_key'})
 return {publicClientKey:result.Data?.some(row=>row.Name==='publish_key'&&/^[\w-]+\.[\w-]+\.[\w-]+$/.test(row.ApiKey))||false}
})
