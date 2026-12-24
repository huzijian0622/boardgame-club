import CloudBase from '@cloudbase/manager-node'
const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey)throw Error('CloudBase configuration required')
const app=CloudBase.init({envId,secretId,secretKey,...(region?{region}:{})})
const name='boardclub_v2',fn='boardclubV2'
async function run(task,work){
 try{await work();console.log(task,'OK')}
 catch(e){console.error(String(e.message).match(/[0-9]{3,4}\b|runtime|Nodejs[0-9.]+|handler|unsupported|parameter|role|permission|access denied|invalid|installDependency|memory|[一-龥]{2,24}/ig)?.slice(0,12));console.error(task,/未开通文档型数据库/.test(e.message)?'NO_DOCUMENT_DATABASE':'',String(e.code||'failed').slice(0,80),String(e.message).match(/(?:tcb|scf|cos|cam|flexdb):[a-z]+/ig)||[]);process.exitCode=1}
}
let exists=false
await run('function lookup',async()=>{
 try{await app.functions.getFunctionDetail(fn);exists=true}
 catch(e){if(!/ResourceNotFound|FunctionNotFound|not exist|不存在/i.test(e.code+' '+e.message))throw e}
})
import {resolve} from 'node:path'
if(!process.exitCode)await run('function deploy',async()=>{
 const config={func:{name:fn,handler:'index.main',timeout:15,memorySize:1024},functionPath:resolve('.function'),deployMode:'zip'}
 if(exists)await app.functions.updateFunctionCode(config)
 else await app.functions.createFunction(config)
})
// pgdoc collections use the console's basic permission presets.
if(process.env.PGDOC_PRIVATE_COLLECTION!==name){
 console.error('Waiting for private pgdoc collection',name)
 process.exitCode=1
}

// Invoke only the fixed catalog migration. No member records leave CloudBase.
if(!process.exitCode&&exists&&process.env.RUNNER_TEMP){
 const {readFile,unlink}=await import('node:fs/promises')
 const path=resolve(process.env.RUNNER_TEMP,'club-catalog-once')
 const activate=await readFile(path,'utf8').catch(()=>null)
 if(activate){
  await unlink(path)
  let verified=false
  try{
   for(let attempt=0;attempt<3&&!verified;attempt++){
    await new Promise(done=>setTimeout(done,3000))
    const {RetMsg}=await app.functions.invokeFunction(fn,{activate})
    const result=typeof RetMsg==='string'?JSON.parse(RetMsg):RetMsg
    if(result?.catalogReady===true&&Number.isInteger(result.count)){
     verified=true
     console.log('Library migration verified',result.count,'games, cancellations this run',result.cancelled)
    }
   }
  }catch{ /* Deployment-only CAM roles may lack Invoke. Do not expand access. */ }
  if(!verified)console.log('Library migration deferred to authenticated sync')
 }
}
