import {spawnSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'

const {TCB_ENV_ID:envId,TENCENTCLOUD_SECRET_ID:secretId,TENCENTCLOUD_SECRET_KEY:secretKey,TCB_REGION:region}=process.env
if(!envId||!secretId||!secretKey){
 console.log('::warning::未配置全部腾讯云 Secrets，仅完成构建，未发布。')
 process.exit(0)
}

// Keep bounded retries inside the 15-minute job. Each attempt gets a fresh client.
const stages={
 site:{seconds:160,attempts:2,options:{localPath:'dist',cloudPath:'/',entryFiles:['index.html'],ignore:['**/offline.html'],parallel:4,prune:false}},
 offline:{seconds:165,attempts:3,options:{localPath:'dist/offline.html',cloudPath:'/offline.html'}}
}
const stage=process.argv[2]
if(!stage){
 for(const [name,{seconds,attempts}] of Object.entries(stages)){
  let plain=false
  for(let attempt=1;attempt<=attempts;attempt++){
   console.log('CloudBase upload',name,'attempt',attempt)
   const child=spawnSync(process.execPath,[process.argv[1],name,...(plain?['plain']:[])],{
    stdio:'inherit',timeout:seconds*1000,env:{...process.env,COS_SDK_KEEPALIVE:'false'}
   })
   if(child.status===0)break
   console.error('Upload interrupted',name,child.error?.code||child.signal||child.status)
   if(child.status===2||attempt===attempts)process.exit(1)
   if(child.status===3)plain=true
  }
 }
 console.log('CloudBase 上传完成，请打开托管域名验收。')
}else{
 try{
  const {default:CloudBase}=await import('@cloudbase/manager-node')
  const app=CloudBase.init({envId,secretId,secretKey,...(region?{region}:{})})
  const options=stages[stage].options
  if(stage==='offline')await uploadOffline(app,options,process.argv[3]==='plain')
  else{
   const result=await app.hosting.uploadFiles(options)
   if(result?.failedFiles?.length||result?.statusCode>=400)throw Error('Site upload failed')
  }
  if(!process.exitCode)console.log('CloudBase uploaded',stage)
 }catch(e){
  console.error('上传失败',stage,Number(e.statusCode)||'',String(e.code||'').replace(/[^a-zA-Z0-9_.-]/g,'').slice(0,60))
  process.exitCode=[401,403].includes(e.statusCode)?2:1
 }
}

// PutObject works with the existing write-only policy. The resumable uploader
// also lists in-progress uploads, which requires bucket-level permissions.
async function uploadOffline(app,{localPath,cloudPath},plain){
 const {bucket,region,basePath=''}=await app.hosting.getHostingBucket()
 if(!bucket||!region)throw Error('Hosting target missing')
 const key=[basePath.replace(/^\/+|\/+$/g,''),cloudPath.replace(/^\/+/,'')].filter(Boolean).join('/')
 const html=await readFile(localPath)
 const body=plain?html:gzipSync(html,{level:9})
 console.log('offline.html',plain?'identity':'gzip',html.length,'->',body.length,'bytes')
 const result=await app.storage.getCos().putObject({
  Bucket:bucket,Region:region,Key:key,Body:body,ContentLength:body.length,
  ContentMD5:createHash('md5').update(body).digest('base64'),
  ContentType:'text/html; charset=utf-8',CacheControl:'no-cache',
  ...(plain?{}:{ContentEncoding:'gzip'})
 })
 if(result?.statusCode!==200)throw Object.assign(Error('PutObject failed'),{statusCode:result?.statusCode})

 // Check the bytes a browser receives, without logging the environment domain.
 // A restricted or cached CDN response cannot attest to the new object.
 try{
  const {CdnDomain:host}=await app.hosting.checkStatus()
  if(!/^[a-z0-9.-]+$/i.test(host||''))throw Error('No hosting domain')
  const hash=createHash('sha256').update(html).digest('hex')
  const res=await fetch('https://'+host+cloudPath+'?v='+hash.slice(0,16),{
   redirect:'error',signal:AbortSignal.timeout(15000),headers:{'Accept-Encoding':'gzip'}
  })
  if(!res.ok)throw Error('Hosting unavailable')
  const received=Buffer.from(await res.arrayBuffer())
  if(received.equals(html))console.log('offline.html verified via HTTPS, SHA-256',hash)
  else if(!plain&&received.equals(body)){
   console.warn('::warning::托管端未保留 gzip 响应头，改用原始 HTML 上传。')
   process.exitCode=3
  }else console.warn('::warning::托管端返回的内容与本次构建不一致，请检查缓存或访问限制。')
 }catch{
  console.warn('::warning::离线包已上传，暂时无法通过托管域名回读。')
 }
}
