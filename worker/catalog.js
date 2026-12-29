import {createHash} from 'node:crypto'
import {documentStore} from './pgdoc.js'
import {initialCatalog,jpeg,coverId} from '../src/catalog.js'
import {levels} from '../src/data.js'
import {isOperator} from './operator.js'

const conflict={code:'REVISION',error:'仓库已有新改动。请刷新后台核对后再保存。'}
const error=message=>({code:'INPUT',error:message})
const invalid=error('请核对桌游资料。')
const isText=(s,max,required=false)=>typeof s==='string'&&s.length<=max&&(!required||s.trim().length>0)&&!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(s)
const single=(s,max,required)=>isText(s,max,required)&&!s.includes('\n')
const positive=(n,max,min=1)=>Number.isInteger(n)&&n>=min&&n<=max
function editGame(catalog,event){
 const g=event.game
 if(!g||typeof g!=='object')return invalid
 const old=catalog.items.find(x=>x.id===g.id)
 if(g.id&&!old)return error('桌游不存在，请刷新。')
 if(!old&&catalog.items.length>=250)return error('仓库已达 250 款上限，请先清理回收站。')
 if(!single(g.name,40,true)||!single(g.en,80)||!isText(g.desc,500)||!Array.isArray(g.aliases)||g.aliases.length>8||g.aliases.some(s=>!single(s,40,true)))return invalid
 if(catalog.items.some(x=>x.id!==g.id&&x.status!=='deleted'&&x.name.toLowerCase()===g.name.trim().toLowerCase()))return error('已存在同名桌游。')
 if(g.tag!==''&&!catalog.tags.includes(g.tag))return error('请选择已有分类。')
 if(!['active','hidden'].includes(g.status)||!['','week','hot'].includes(g.feature))return invalid
 if(!(g.min===null&&g.max===null)&&(!positive(g.min,30,1)||!positive(g.max,30,g.min)))return error('人数范围应为 1 至 30 人，最大人数不能小于最小人数。')
 if(g.minutes!==null&&!positive(g.minutes,720,5))return error('时长应在 5 至 720 分钟之间。')
 if(g.level!==null&&!positive(g.level,levels.length-1,0))return invalid
 const item={id:old?.id||'g'+catalog.next++,name:g.name.trim(),en:g.en.trim(),desc:g.desc.trim(),aliases:g.aliases.map(a=>a.trim()),
  tag:g.tag,min:g.min,max:g.max,minutes:g.minutes,level:g.level,status:g.status,feature:g.feature,cover:old?.cover||''}
 if(event.image!==undefined){
  if(!jpeg(event.image))return error('请使用压缩后的 JPEG 封面。')
  const bytes=Buffer.from(event.image.split(',')[1],'base64')
  if(bytes.length<100||bytes.readUInt16BE(bytes.length-2)!==0xffd9)return error('封面文件不完整。')
  item.cover='c'+createHash('sha256').update(bytes).digest('hex').slice(0,28)
 }
 if(!old&&!item.cover)return error('请上传桌游封面。')
 if(old)Object.assign(old,item)
 else catalog.items.unshift(item)
 return {item}
}
function change(catalog,event){
 if(event.op==='saveGame')return editGame(catalog,event)
 if(event.op==='status'){
  const g=catalog.items.find(i=>i.id===event.id)
  if(!g||!['active','hidden','deleted','purge'].includes(event.status))return invalid
  if(event.status==='purge'){
   if(g.status!=='deleted')return invalid
   catalog.items=catalog.items.filter(i=>i!==g)
  }else{
   if(event.status!=='deleted'&&catalog.items.some(i=>i!==g&&i.name===g.name&&i.status!=='deleted'))return error('已有同名桌游，请先修改名称。')
   g.status=event.status
  }
  return {}
 }
 if(event.op==='tag'){
  const {from,to}=event
  if(typeof from!=='string'||typeof to!=='string'||!from&&!to||from&&!catalog.tags.includes(from))return invalid
  if(to&&(!single(to,10,true)||to!==to.trim()||['全部','待确认',...catalog.tags].includes(to)))return error('分类名无效或已存在。')
  if(!from&&catalog.tags.length>=30)return error('最多可创建 30 个分类。')
  const used=catalog.items.filter(g=>g.tag===from)
  if(from&&!to&&used.length)return error('仍有桌游使用此分类，请先改分类或清理回收站。')
  if(from){
   catalog.tags=catalog.tags.map(t=>t===from?to:t).filter(Boolean)
   used.forEach(g=>{g.tag=to})
  }else catalog.tags.push(to)
  return {}
 }
 return invalid
}
export function catalogService(db=documentStore,authorize=isOperator){
 const store=db('game_catalog_v1')
 async function load(){
  const current=await store.read()
  if(current.rev)return current
  const value=initialCatalog()
  if(await store.save(0,value))return {rev:1,value}
  return store.read()
 }
 async function run(event){
  const admin=!['catalog','cover'].includes(event.op)
  if(admin&&!await authorize(event.operatorToken))return {code:'ADMIN',error:'请用指定的管理员邮箱重新验证。'}
  const {rev,value}=await load()
  if(event.op==='cover'||event.op==='preview'){
   if(!coverId(event.id)||!value.items.some(g=>g.cover===event.id&&(admin||g.status==='active')))return invalid
   const row=await db(event.id).read()
   return row.value?{image:row.value}:error('未找到封面。')
  }
  if(!admin){
   if(event.rev===rev)return {rev,unchanged:true}
   return {rev,tags:value.tags,items:value.items.filter(g=>g.status==='active')}
  }
  if(event.op==='manage')return {rev,...value}
  if(event.rev!==rev)return conflict
  const result=change(value,event)
  if(result.error)return result
  if(value.next>1000000||Buffer.byteLength(JSON.stringify(value))>450000)return error('仓库容量不足，请精简简介或清理回收站。')
  // Store an immutable cover before committing the pointer, never inline in the list.
  if(result.item&&event.image)await db(result.item.cover).save(0,event.image)
  if(!await store.save(rev,value))return conflict
  return {rev:rev+1,...value}
 }
 return {run,load}
}
export const catalog=catalogService()
