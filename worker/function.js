import sdk from '@cloudbase/node-sdk'
import {webcrypto} from 'node:crypto'
import {shared} from './shared.js'
globalThis.crypto??=webcrypto
const app=sdk.init({env:process.env.TCB_ENV||process.env.SCF_NAMESPACE})
const table=app.database().collection('boardclub_v2')
const store={
 async read(){return (await table.where({_id:'club'}).limit(1).get()).data[0]},
 async save(rev,next){
  if(rev)return (await table.where({_id:'club',rev}).update(next)).updated===1
  try{await table.add({_id:'club',...next});return true}
  catch(e){if(await this.read())return false;throw e}
 }
}
export async function main(event){
 return shared(store,app.auth().getUserInfo(),event)
}
