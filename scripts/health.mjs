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
