const {games,categories,places,durations,version,searchGames,seats,draft,choose,dateOptions,makeInvite,readInvite}=require('./model')
const app=getApp()
const sky=Array.from({length:45},(_,i)=>'left:'+((i*37.51)%100)+'%;top:'+((i*i*3.764+i*89.5)%100)+'%;opacity:'+(0.2+i%6/8))
const home='/pages/club/index'
const top=()=>wx.pageScrollTo({scrollTop:0,duration:0})
const byId=id=>games.find(g=>g.id===id)
Page({
 data:{
  version,opening:false,sky,pieces:['ace','meeple','pawn','chip','coin','coin','coin'],
  games,categories,places,durations,labels:games.map(g=>g.name),durationLabels:durations.map(n=>n+' 分钟'),
  wall:[[2,5,1],[6,0,4],[1,4,3],[5,3,2]].map(ids=>ids.map(i=>games[i].image)),
  category:'全部',query:'',results:games,game:null,screen:'library',error:'',form:null,card:null,
  picking:false,selected:games[0],dates:dateOptions(),capacity:[],capIndex:0,gameIndex:0,minuteIndex:0
 },
 onLoad(options={}){
  if(options.i!==undefined){app.incoming=undefined;this.receive(options.i)}
  else this.setData({opening:!app.entered})
 },
 onShow(){
  if(app.incoming!==undefined){
   const key=app.incoming
   app.incoming=undefined
   if(this.data.card?.token!==key)this.receive(key)
  }
  if(this.data.card)this.setData({card:readInvite(this.data.card.token)})
  this.setData({dates:dateOptions()})
  clearInterval(this.clock)
  this.clock=setInterval(()=>{
   if(this.data.card)this.setData({card:readInvite(this.data.card.token)})
   if(this.data.dates.min!==dateOptions().min)this.setData({dates:dateOptions()})
  },30000)
 },
 onHide(){clearInterval(this.clock)},
 onUnload(){clearInterval(this.clock)},
 enter(){app.entered=true;this.setData({opening:false})},
 filter(query,category){this.setData({query,category,results:searchGames(query,category)})},
 search(e){this.filter(e.detail.value,this.data.category)},
 category(e){this.filter(this.data.query,e.currentTarget.dataset.name)},
 reset(){this.filter('','全部')},
 detail(e){this.setData({game:byId(e.currentTarget.dataset.id)})},
 close(){this.setData({game:null})},
 stop(){},
 library(){
  this.setData({screen:'library',game:null,error:'',card:null,received:false})
  top()
 },
 create(e){
  const game=byId(e?.currentTarget?.dataset?.id)
  const form=game?draft(game):this.data.form||draft()
  this.fill(form)
  top()
 },
 fill(form){
  const selected=byId(form.gid)
  const capacity=seats(selected)
  this.setData({screen:'form',form,selected,dates:dateOptions(),game:null,card:null,received:false,
   gameIndex:games.indexOf(selected),capacity,capIndex:Math.max(0,capacity.indexOf(form.cap)),
   minuteIndex:Math.max(0,durations.indexOf(form.minutes)),error:''})
 },
 pickGame(e){this.fill(choose(this.data.form,games[+e.detail.value]))},
 change(e){
  const {field,value}=e.currentTarget.dataset
  let input=value??e.detail.value
  if(field==='cap')input=this.data.capacity[+input]
  if(field==='minutes')input=durations[+input]
  if(field==='place')input=+input
  this.fill({...this.data.form,[field]:input})
 },
 generate(){
  const card=makeInvite(this.data.form)
  if(card.error)return this.setData({error:card.error})
  this.setData({screen:'card',card,error:'',received:false})
  top()
 },
 receive(key){
  app.entered=true
  const card=readInvite(key)
  this.setData({screen:card.error?'invalid':'card',received:true,opening:false,game:null,
   card:card.error?null:card,error:card.error||'',form:null})
  top()
 },
 edit(){
  const {card,received}=this.data
  if(!card)return
  this.fill(received||card.expired?draft(card.game):card.form)
  top()
 },
 onShareAppMessage(){
  const card=this.data.card&&readInvite(this.data.card.token)
  if(card&&!card.expired&&!card.error)return {title:card.title,path:home+'?i='+card.token,imageUrl:card.game.image}
  return {title:'桌游社 · 今天，玩点啥？',path:home,imageUrl:games[0].image}
 }
})
