import CloudBase from '@cloudbase/manager-node'
const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey)throw Error('CloudBase configuration required')
const app=CloudBase.init({envId,secretId,secretKey,...(region?{region}:{})})
const name='boardclub_v2',fn='boardclubV2'
async function run(task,work){
 try{await work();console.log(task,'OK')}
 catch(e){console.error(String(e.message).match(/runtime|Nodejs[0-9.]+|handler|unsupported|parameter|role|permission|access denied|invalid|installDependency|memory|[一-龥]{2,24}/ig)?.slice(0,12));console.error(task,/未开通文档型数据库/.test(e.message)?'NO_DOCUMENT_DATABASE':'',String(e.code||'failed').slice(0,80),String(e.message).match(/(?:tcb|scf|cos|cam|flexdb):[a-z]+/ig)||[]);process.exitCode=1}
}
let exists=false
await run('function lookup',async()=>{
 try{await app.functions.getFunctionDetail(fn);exists=true}
 catch(e){if(!/ResourceNotFound|FunctionNotFound|not exist|不存在/i.test(e.code+' '+e.message))throw e}
})
import {resolve} from 'node:path'
if(!process.exitCode)await run('function deploy',async()=>{
 const config={func:{name:fn,handler:'index.main',timeout:15,memorySize:256},functionPath:resolve('.function'),deployMode:'zip'}
 if(exists)await app.functions.updateFunctionCode(config)
 else await app.functions.createFunction(config)
})
await run('CreateTable',async()=>{
 try{await app.database.createCollection(name)}
 catch(e){if(!/ResourceInUse|AlreadyExists?|already exist|已存在/i.test(e.code+' '+e.message))throw e}
})
if(!process.exitCode)await run('ModifyResourcePermission',async()=>{
 await app.permission.modifyResourcePermission({resourceType:'collection',resource:name,permission:'ADMINONLY'})
})
