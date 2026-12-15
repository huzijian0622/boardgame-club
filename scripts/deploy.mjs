import {spawnSync} from 'node:child_process'
const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey){
 console.log('::warning::未配置全部腾讯云 Secrets，仅完成构建，未发布。')
 process.exit(0)
}

// A stalled upload must not consume the whole Actions job. Give each stage
// one retry with a fresh client. Only index.html depends on the site's assets.
const stages={
 site:{seconds:160,options:{localPath:'dist',cloudPath:'/',entryFiles:['index.html'],ignore:['**/offline.html'],parallel:4,prune:false}},
 offline:{seconds:240,options:{localPath:'dist/offline.html',cloudPath:'/offline.html'}}
}
const stage=process.argv[2]
if(!stage){
 for(const [name,{seconds}] of Object.entries(stages)){
  for(let attempt=1;attempt<=2;attempt++){
   console.log('CloudBase upload',name,'attempt',attempt)
   const child=spawnSync(process.execPath,[process.argv[1],name],{
    stdio:'inherit',timeout:seconds*1000,env:{...process.env,COS_SDK_KEEPALIVE:'false'}
   })
   if(child.status===0)break
   console.error('Upload interrupted',name,child.error?.code||child.signal||child.status)
   if(attempt===2)process.exit(1)
  }
 }
 console.log('CloudBase 上传完成，请打开托管域名验收。')
}else{
 try{
  const {default:CloudBase}=await import('@cloudbase/manager-node')
  const app=CloudBase.init({envId,secretId,secretKey,...(region?{region}:{})})
  const options=stages[stage].options
  let result
  if(stage==='offline'){
   try{result=await uploadOffline(app,options)}
   catch(e){
    console.warn('分块上传不可用，改用常规上传。',e.statusCode||'')
    result=await app.hosting.uploadFiles(options)
   }
  }else result=await app.hosting.uploadFiles(options)
  if(result?.failedFiles?.length||result?.statusCode>=400)throw Error()
  console.log('CloudBase uploaded',stage)
 }catch(e){
  console.error('上传失败，请检查环境、地域和子用户权限。',String(e.code||'').replace(/[^a-zA-Z0-9_.-]/g,'').slice(0,60))
  process.exitCode=1
 }
}

// Use the same hosting bucket and shared-environment prefix as uploadFiles.
// One MiB parts can be retried without resending the full embedded game art.
async function uploadOffline(app,options){
 const {bucket,region,basePath=''}=await app.hosting.getHostingBucket()
 if(!bucket||!region)throw Error('Hosting target missing')
 const key=[...basePath.split('/'),'offline.html'].filter(Boolean).join('/')
 const cos=app.storage.getCos()
 return cos.sliceUploadFile({
  Bucket:bucket,Region:region,Key:key,FilePath:options.localPath,
  ContentType:'text/html; charset=utf-8',ChunkSize:1024*1024,AsyncLimit:3
 })
}
