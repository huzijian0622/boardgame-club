// Deployment credentials allow configuration checks. A real member is required for end-to-end tests.
import manager from '@cloudbase/manager-node'
const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey)throw Error('Missing deployment config')
const api=manager.init({envId,secretId,secretKey,...(region?{region}:{})})
try{
 const {Status,Runtime,Handler,Environment}=await api.functions.getFunctionDetail('boardclubV2')
 const bound=Environment?.Variables?.some(v=>v.Key==='CLOUDBASE_APIKEY')
 console.log('boardclubV2',Status,Runtime,Handler)
 if(Status!=='Active'||Handler!=='index.main')throw Error()
 if(!bound){
  console.log('::error::未检测到 CLOUDBASE_APIKEY。请在 boardclubV2 的环境变量中开启 API Key 设置，保存并发布。')
  process.exitCode=1
 }else console.log('CloudBase API Key 已配置。此检查只验证配置，登录和读写需要单独验证。')
}catch{
 console.log('::error::无法确认 boardclubV2 的运行状态或入口，请检查函数部署。')
 process.exitCode=1
}
