// Bundled into the native client. No shared store, identity SDK or admin access.
import {seed} from '../src/data.js'
import {perform,view} from '../worker/club.js'
export function practice(){
 const data=seed(null),uid='practice'
 // One full table lets a single tester try the waitlist without a second client.
 const full=data.events.find(event=>event.gid==='g1')
 if(full){
  const available=Object.keys(data.members).filter(id=>!full.players.includes(id))
  full.players.push(...available.slice(0,Math.max(0,full.cap-full.players.length)))
 }
 data.members[uid]={name:'体验社员',av:3,subs:['g0'],notes:[{
  text:'欢迎体验桌游社！这 1000 rc 仅供测试，退出后所有操作都会重置。',at:Date.now()
 }],wallet:{balance:1000,redeemed:[],equipped:null}}
 let rev=1
 return action=>{
  if(action){
   if(!['read','profile','sub','add','create','join','leave','cancel','redeem','equip'].includes(action.type))
    throw Error('测试账号不支持该操作')
   perform(data,uid,action,Date.now(),false,()=> 'practice-'+rev)
   rev++
  }
  return view(data,uid,rev,false)
 }
}
