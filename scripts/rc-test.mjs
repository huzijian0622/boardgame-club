import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {shared} from '../worker/shared.js'
import {memberIdentity} from '../worker/identity.js'
import {library} from '../src/data.js'
import {spirits,originalSpirits,spiritById} from '../src/spirits.js'

const adminEmail='875578174@qq.com'
// The test allowlist contains only a synthetic CloudBase subject.
const fixtureHash=createHash('sha256').update('capital').digest('hex')
const verify=profile=>memberIdentity('mock',{getUserInfo:async()=>profile},undefined,fixtureHash)
const admin=await verify({data:{sub:'capital',email:adminEmail}})
const player=await verify({sub:'panda',email:'member@example.com',email_verified:true,admin:true})
assert.deepEqual(admin,{uid:'capital',admin:true})
assert.equal(player.admin,false)
assert.equal((await verify({uid:'capital',email:adminEmail.toUpperCase(),emailVerified:true})).admin,true)
assert.equal((await verify({sub:'capital',email:adminEmail,email_verified:true})).admin,true)
assert.equal(await verify({sub:'capital',email:adminEmail,is_anonymous:true}),null)
assert.equal(await verify({sub:'capital',email:adminEmail,email_verified:false}),null)
assert.equal(await verify({sub:'capital',email:adminEmail,emailVerified:'false'}),null)
assert.equal(await verify({sub:'capital'}),null)
assert.equal((await verify({sub:'capital',email:'x'+adminEmail,email_verified:true})).admin,false)
assert.equal((await verify({sub:'other',email:adminEmail,email_verified:true})).admin,false)
assert.equal((await verify({sub:'other',uid:'capital',email:adminEmail,user_metadata:{sub:'capital',admin:true}})).admin,false)
assert.equal((await verify({sub:'other',email:adminEmail,email_confirmed_at:'2025-02-14T17:21:13Z'})).admin,false)
assert.equal((await memberIdentity('mock',{getUserInfo:async()=>({sub:'capital',email:adminEmail,email_verified:true})})).admin,false)
console.log('✓ 管理员登录同时核对云端账号编号和邮箱，缺少可选字段可识别，冒用邮箱及未验证账号均不能提权')

const profile=(name,av)=>({name,av,subs:[],notes:[]})
let row={rev:1,payload:JSON.stringify({
 games:library, owner:'panda',
 members:{panda:profile('小鹿',4),capital:profile('社长',0)},
 events:[{id:'round',gid:'g0',players:['capital'],cap:4,start:Date.now()+7200000}]
})}
const store={async read(){return row},async save(rev,next){if(row.rev!==rev)return false;row=next;return true}}
const call=(identity,action)=>shared(store,identity,{action,admin:true,uid:'capital',email:adminEmail})
const grant={type:'grantRC',amount:spiritById('raven').cost,reason:'周末活动',target:'panda',requestId:'sample1'}
const gift={type:'restoreAvatar',id:'star-fox',target:'panda'}
const update={type:'profile',name:'小鹿',av:4}
// A role change must invalidate a cached view without a club write. The cache
// tag never grants access, even when copied from an administrator's response.
{
 const ordinary={...admin,admin:false}
 const before=await call(ordinary)
 const refresh=(who,{rev,viewer})=>shared(store,who,{revision:{rev,viewer}})
 const after=await refresh(admin,before)
 assert.equal(after.me.admin,true)
 assert.equal(after.rev,before.rev)
 assert.ok(after.members.length)
 assert.notEqual(after.viewer,before.viewer)
 assert.deepEqual(await refresh(admin,after),{unchanged:true})
 for(const identity of [ordinary,player]){
  const back=await refresh(identity,after)
  assert.equal(back.me.admin,false)
  assert.equal(back.members,undefined)
  assert.equal(back.grants,undefined)
  assert.match((await shared(store,identity,{action:grant,revision:{rev:after.rev,viewer:after.viewer}})).error,/仅管理员/)
 }
 assert.equal(row.rev,before.rev)
}
const base=await call(player)
assert.equal(base.me.admin,false)
assert.equal(base.me.owner,true)
assert.equal(base.members,undefined)
assert.equal(base.grants,undefined)
assert.equal(base.me.wallet.balance,0)
for(const a of [grant,gift,{type:'redeem',id:'star-fox',cost:0},{type:'equip',id:'star-fox'},{...update,special:'star-fox'},{type:'win'},{type:'play'},{type:'settle'}]){
 assert.ok((await call(player,{...a,admin:true,uid:admin.uid})).error)
}
assert.equal((await call(player,{...update,wallet:{balance:800},admin:true})).me.wallet.balance,0)
assert.equal((await call(player,{type:'join',id:'round',won:true})).me.wallet.balance,0)
for(const amount of [0,-5,2.7,'2',Infinity,Number.MAX_SAFE_INTEGER+1]){
 assert.ok((await call(admin,{...grant,amount})).error)
}
assert.ok((await call(admin,{...grant,target:'missing'})).error)
assert.equal((await call(player)).me.wallet.balance,0)
console.log('✓ 普通社员无法自行领取、伪造发放或绕过兑换，预约不加余额')
const pair=await Promise.all([call(admin,grant),call(admin,grant)])
assert.ok(pair.every(v=>!v.error))
assert.equal((await call(admin)).grants.length,1)
assert.ok((await call(admin,{...grant,amount:grant.amount+1})).error)
const received=await call(player)
assert.equal(received.me.wallet.balance,grant.amount)
assert.equal(received.me.notes.filter(n=>n.text.includes(grant.amount+' rc')).length,1)
assert.equal((await call(admin)).me.wallet.balance,0)
const purchase={type:'redeem',id:'raven',cost:0}
const results=await Promise.all([call(player,purchase),call(player,purchase)])
assert.equal(results.filter(v=>v.error).length,1)
assert.equal((await call(player)).me.wallet.balance,0)
assert.equal((await call(player)).me.wallet.redeemed.length,1)
console.log('✓ 重复发放只到账一次，并发兑换按服务端定价扣款一次')
const wear=id=>call(player,{type:'equip',id})
for(const item of spirits){
 if(!originalSpirits.includes(item)){
  assert.ok((await call(admin,{...gift,id:item.id})).error)
  assert.ok((await call(player,{type:'redeem',id:item.id,cost:0})).error)
  await call(admin,{...grant,amount:item.cost,requestId:'avatar-test-'+item.id})
  const sale=await call(player,{type:'redeem',id:item.id,cost:0})
  assert.equal(sale.me.wallet.balance,0)
  assert.equal(sale.me.wallet.redeemed.at(-1).cost,item.cost)
  assert.ok((await call(player,{type:'redeem',id:item.id})).error)
 }else if(item.id!==purchase.id)assert.ok(!(await call(admin,{...gift,id:item.id})).error)
 assert.equal((await wear(item.id)).me.special,item.id)
 const other=await call({uid:'observer'})
 assert.deepEqual(other.events[0].players[1],{name:'小鹿',av:4,special:item.id})
 assert.ok(!JSON.stringify(other).includes(adminEmail))
 assert.equal(other.members,undefined)
 assert.equal(other.grants,undefined)
 assert.ok(!JSON.stringify(other).includes('周末活动'))
}
assert.ok((await call(admin,gift)).error)
assert.equal((await call(player)).me.wallet.balance,0)
await call(player,{...update,special:null})
assert.deepEqual((await call(admin)).events[0].players[1],{av:4,name:'小鹿'})
await call(player,{...update,special:'raven'})
assert.equal((await call(admin)).events[0].players[1].special,'raven')
await wear(null)
assert.equal((await call(admin)).events[0].players[1].special,undefined)
assert.ok(!row.payload.includes(adminEmail))
console.log('✓ 七款头像跨社员可见，圣诞奶龙限兑一次，取消佩戴、旧头像补录和余额隐私通过')
