import {seed} from './data.js'
import {syncLibrary} from '../worker/library.js'
import {perform,view,enroll} from '../worker/club.js'
const key='zhuoyoushe.guest.1',uid='visitor'
let state
function load(){
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved?.data?.members?.visitor){
   if(syncLibrary(saved.data))saved.rev++
   return saved
  }
 }catch{}
 const data=seed('demo-owner')
 enroll(data,uid)
 return {data,rev:1}
}
export function guest(action){
 state??=load()
 if(action){
  perform(state.data,uid,action)
  if(action.type==='add'&&action.cover)state.data.games[0].art=action.cover
  if(action.type==='create')state.data.events[0].demo=true
  state.rev++
 }
 try{localStorage.setItem(key,JSON.stringify(state))}catch{}
 return view(state.data,uid,state.rev)
}
