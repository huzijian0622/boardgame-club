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


// Do not expose any keys, request bodies or names in Actions logs.
const config=await fetch('https://'+CdnDomain+'/invitation-client.json',{redirect:'error',signal:AbortSignal.timeout(10000)})
if(!config.ok)throw Error('Client configuration unavailable')
const {key}=await config.json()
const {functionURL}=await import('../src/entry.js')
const data={channel:'club-room-1',op:'health'}
let health
if(key){
 const res=await fetch(functionURL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(data)})
 if(!res.ok)throw Error('Anonymous group service not ready')
 health=await res.json()
}else{
 console.warn('::warning::Anonymous client pending. Only local invitations are enabled.')
 try{
  const result=await api.functions.invokeFunction('boardclubV2',data)
  health=JSON.parse(result.RetMsg)
 }catch{
  console.warn('::warning::Cannot run private function health check with the deployment account.')
 }
}
if(health){
 if(!health.ready)throw Error('Room database health check failed')
 console.log('Room database ready. Invitation mode',health.mode)
}
