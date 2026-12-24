import {useState} from 'react'
import {Check,ChevronRight,Eye,History,Info,RotateCcw,Store,Ticket,ShieldCheck,Snowflake} from 'lucide-react'
import {useClub,Avatar,Empty,dateLabel,hm} from './ui.jsx'
import {hosted} from './account.jsx'
import {prizes} from './data.js'
import {spirits,christmasSpirit,spiritById,spiritStyle,ranks} from './spirits.js'

function Coin(){
 return <svg className="vCoin" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12.5" r="10.7" fill="#a05c24"/><circle cx="12" cy="11.4" r="10.1" fill="#ffdb82"/>
  <circle cx="12" cy="11.4" r="8.2" fill="#d98d36" stroke="#fff0a8" strokeWidth=".7"/>
  <path fill="#fff2b4" d="M12 4.2c.9 4.7 2.5 6.2 6.4 7.1-4 1.1-5.6 2.5-6.4 7.2-1-4.7-2.3-6.1-6.5-7.2 4.2-.9 5.6-2.4 6.5-7.1"/>
 </svg>
}
function Gem({level}){
 return <svg viewBox="0 0 34 24" aria-hidden="true" className="vGem">
  <path d="M17 2 24 12 17 22 10 12Z" stroke="currentColor" fill="none" strokeWidth="1.5"/>
  <path fill="currentColor" d="m17 6 4 6-4 6-4-6Z"/>
  {level>0&&<path fill="currentColor" d="m5 6 5 2-3 4 4 6-6-4-3-8Zm24 0-5 2 3 4-4 6 6-4 3-8Z"/>}
  {level>1&&<path fill="currentColor" d="m8 1 5 3-2 3ZM26 1l-5 3 2 3Z"/>}
  {level>2&&<path fill="currentColor" d="m0 13 7 5 1 4ZM34 13l-7 5-1 4Z"/>}
 </svg>
}

// A shared silhouette, with progressively more elaborate enamel work per tier.
function Regalia({rank}){
 const royal=rank>=2
 return <svg className="regalia" viewBox="0 0 360 360" aria-hidden="true">
  <defs>
   <linearGradient id="metal" x1="0" y1="0" x2=".2" y2="1">
    <stop stopColor={royal?'#fff0be':'var(--glint)'}/><stop offset=".24" stopColor={royal?'#b37337':'var(--shade)'}/>
    <stop offset=".5" stopColor={royal?'#ffeda5':'var(--jewel)'}/><stop offset=".78" stopColor={royal?'#9d5a25':'var(--shade)'}/>
    <stop offset="1" stopColor={royal?'#ffe6a5':'var(--glint)'}/>
   </linearGradient>
   <linearGradient id="opal" x1="0" y1="0" x2="1" y2=".7">
    <stop stopColor="var(--shade)"/><stop offset=".42" stopColor="var(--glint)"/><stop offset="1" stopColor="var(--jewel)"/>
   </linearGradient>
  </defs>
  <circle cx="180" cy="180" r="151" fill="none" stroke="url(#metal)" opacity=".55" strokeWidth=".8"/>
  <circle className="vTicks" cx="180" cy="180" r="144" stroke="url(#opal)" strokeDasharray="1 10.31" strokeWidth="3" fill="none"/>
  <g stroke="url(#metal)" fill="none">
   <circle cx="180" cy="180" r="133" strokeWidth="3"/>
   <circle cx="180" cy="180" r="126" strokeWidth="5"/>
   <circle cx="180" cy="180" r="121" stroke="url(#opal)" strokeWidth="1.5"/>
  </g>
  {[false,true].map(mirror=><g key={String(mirror)} transform={mirror?'translate(360) scale(-1 1)':undefined}>
   {royal&&<g fill="url(#metal)" stroke="#fff1c4" strokeWidth=".6">
    <path d="M180 57Q132 53 86 15L107 58 134 70Z"/>
    <path d="M148 56 119 14 174 43 180 57Z"/>
    <path d="M66 251Q101 306 162 307L180 329 128 300 100 305 103 293Z"/>
   </g>}
   {rank>0&&<>
    <path d="M48 207 22 165 13 117Q26 143 52 145L61 168Z" fill="url(#metal)" stroke="url(#opal)" strokeWidth="1"/>
    <path d="M43 185 26 144 48 156Z" fill="#192040"/>
    <path d="M42 173 31 153 45 158Z" fill="url(#opal)"/>
    <path d="M55 194Q49 251 133 307L78 287 41 236 29 187Z" fill="url(#metal)"/>
    <path d="M43 200Q50 255 110 296L76 276 47 237Z" fill="#192040"/>
   </>}
   {rank===3&&<>
    <path d="M56 163 22 112 25 73Q43 113 77 113Z" fill="url(#metal)" stroke="#ffe8d0" strokeWidth=".6"/>
    <path d="M54 148 30 98Q43 115 66 121Z" fill="#272348"/>
    <path d="M54 141 38 111 60 124Z" fill="url(#opal)"/>
    <path d="M79 111 46 48 100 83 86 85 63 68Z" fill="url(#metal)"/>
    <path d="m30 194-15 31 23 40-9-40Z" fill="url(#opal)"/>
    <path d="M74 266 49 266 92 302 80 285 104 295Z" fill="url(#opal)" stroke="#fff4d6" strokeWidth=".7"/>
   </>}
   <path d="M65 180 43 153 18 180 43 208Z" fill="#16172c" stroke="url(#metal)" strokeWidth="3"/>
   <path d="M55 180 43 161 29 180 43 196Z" fill="url(#opal)"/>
   <path d="m43 161-2 20-12-1Z" fill="white" opacity=".66"/>
  </g>)}
  {royal&&<>
   <path d="M180 6 211 44 180 72 149 44Z" fill="#121428" stroke="url(#metal)" strokeWidth="4"/>
   <path d="M180 15 202 44 180 65 158 44Z" fill="url(#opal)" stroke="#fff5c6" strokeWidth="1.5"/>
   <path d="M180 15 178 42 158 44Z" fill="white" opacity=".86"/>
   <path d="M180 65 178 42 202 44Z" fill="#471889" opacity=".45"/>
  </>}
  <path d="M180 338 151 307 180 293 209 307Z" fill="#171933" stroke="url(#metal)" strokeWidth="3"/>
  <path d="M180 328 164 308 180 300 196 308Z" fill="url(#opal)"/>
  <path d="M180 328 164 308 180 300Z" fill="white" opacity=".5"/>
 </svg>
}

function Showcase({item}){
 const {wallet,redeem,equip,data,say,busy,online,open}=useClub()
 const [mode,setMode]=useState('view')
 const [unlocked,celebrate]=useState(false)
 const festive=item.id===christmasSpirit.id
 const owned=wallet.redeemed.some(x=>x.id===item.id),active=wallet.equipped===item.id
 const trial=mode==='try',confirm=mode==='confirm'
 const missing=item.cost-wallet.balance
 const who={...data.me,special:item.id}
 async function action(){
  if(!online&&hosted)return open('account')
  if(owned){
   if(await equip(active?null:item.id))say(active?'已恢复基础头像':'已佩戴「'+item.name+'」 · 社员可见')
  }else if(!confirm){setMode('confirm');return}
  else if(await redeem(item))celebrate(true)
  setMode('view')
 }
 return <section className={'vShow tier'+item.rank+(festive?' winterShow':'')} style={spiritStyle(item)} aria-label="头像展示">
  <div className="vMist"/>
  <div className="vStage">
   {trial?<div className="vFitting">
    <div><Avatar p={who}/><strong>{who.name}</strong><small>个人资料</small></div>
    <div><span className="faces"><Avatar p={who}/><Avatar p={{av:5}}/><Avatar p={{av:8}}/></span><small>组局名单</small></div>
   </div>:<div className={'vHero'+(unlocked?' vUnlock':'')} aria-hidden="true" onAnimationEnd={e=>{if(e.animationName==='vAwake')celebrate(false)}}>
    <div className="vDisc"/><Regalia rank={item.rank}/>
    <div className="vSparkles">{Array.from({length:16},(_,i)=><i key={i} style={{'--a':i*137.5+'deg','--r':(40+i%5*2.2)+'cqw','--delay':-i*.43+'s'}}/>)}</div>
   </div>}
  </div>
  <div className="vDetails">
   <div className="vRarity">{festive?<Snowflake size={16}/>:<Gem level={item.rank}/>}{ranks[item.rank].name}</div>
   <h3>{item.name}</h3>
   <p>{confirm?'兑换后剩余 '+(wallet.balance-item.cost)+' rc':trial?'仅预览，尚未更改头像。':item.desc}</p>
  </div>
  <div className="vActions">
   <button className="vSecondary" onClick={()=>setMode(trial||confirm?'view':'try')}>
    {trial||confirm?<RotateCcw/>:<Eye/>}{confirm?'取消':trial?'返回':'试戴'}
   </button>
   <button className="vBuy" disabled={busy||(!owned&&missing>0&&(online||!hosted))} onClick={action}>
    {!online&&hosted?'登录后兑换':owned?<><ShieldCheck/>{active?'取消佩戴':'立即佩戴'}</>:missing>0?<>还差 {missing} rc</>:<><Coin/>{item.cost} rc<i/>{confirm?'确认兑换':'兑换头像'}</>}
   </button>
  </div>
 </section>
}

function Gallery({selected,select}){
 const {wallet}=useClub()
 const owned=s=>wallet.redeemed.some(p=>p.id===s.id)
 const total=spirits.filter(owned).length
 return <div className="vCollection">
  <Showcase key={selected.id} item={selected}/>
  <section className="vShelf" aria-label="头像列表">
   <button className="winterPick" aria-pressed={selected.id===christmasSpirit.id} onClick={()=>select(christmasSpirit)}>
    <Avatar p={{special:christmasSpirit.id}}/>
    <span className="winterLabel"><small><Snowflake size={14}/>圣诞特典</small><strong>{christmasSpirit.name}</strong></span>
    <span className="vCost">{owned(christmasSpirit)?<><Check/>{wallet.equipped===christmasSpirit.id?'佩戴中':'已收藏'}</>:<><Coin/>{christmasSpirit.cost} rc</>}</span>
    <ChevronRight size={18}/>
   </button>
   <div className="vShelfTitle">
    <div><h3>夜局幻灵</h3><span>VOL. 01</span></div>
    <span>已收藏 <b>{total}</b> / {spirits.length}</span>
   </div>
   <div className="vGrid">
    {spirits.filter(item=>item.id!==christmasSpirit.id).map(item=>{
     const current=selected.id===item.id
     return <button key={item.id} aria-pressed={current} className="vTile" style={spiritStyle(item)} onClick={()=>select(item)}>
      <span className="vTileArt"/>
      <span className="vRank"><Gem level={item.rank}/>{ranks[item.rank].name}</span>
      <span className="vName">{item.name}</span>
      <span className="vCost">{owned(item)?<><Check/>{wallet.equipped===item.id?'佩戴中':'已收藏'}</>:<><Coin/>{item.cost} rc</>}</span>
      {current&&<span className="vSelected"><Check/></span>}
     </button>
    })}
   </div>
  </section>
 </div>
}

function Rewards({kind,select}){
 const {wallet,redeem,getGame,busy}=useClub()
 if(kind==='我的兑换')return wallet.redeemed.length?<div className="redeemLog">{[...wallet.redeemed].reverse().map((row,i)=>{
  const item=spiritById(row.id),p=item||prizes.find(x=>x.id===row.id)
  return <div key={i}>{item?<Avatar p={{special:row.id}}/>:<Ticket/>}
   <div><strong>{p?.name||row.name||'奖品'}</strong><small>{dateLabel(row.at)} {hm(row.at)} · {row.restored?'管理员补录':(row.cost??p?.cost)+' rc'}</small></div>
   {item&&<button className="vInspect" onClick={()=>select(item)}>{row.id===wallet.equipped?'佩戴中':'查看'}<ChevronRight/></button>}
  </div>})}</div>:<Empty icon={Ticket} title="还没有兑换记录" hint="在商城兑换后，可在这里查看你的收藏和奖品。"/>
 return <div className="prizeGrid">{prizes.filter(p=>kind==='全部奖品'||p.kind===kind).map(p=>{
  const left=p.stock-wallet.redeemed.filter(x=>x.id===p.id).length,art=p.gid&&getGame(p.gid)?.art
  return <article key={p.id} className="prize">
   {art?<img src={clubAsset(art)} alt=""/>:<span className="prizeMark">{p.kind==='折扣券'?<Ticket/>:<Store/>}</span>}
   <div><div className="prizeTitle"><b>{p.name}</b><em>{p.kind}</em></div><p>{p.desc}</p>
   <div className="prizeFoot"><span>{p.cost} rc</span><small>剩 {Math.max(0,left)}</small>
   <button className="btn small primary" disabled={busy||left<=0||wallet.balance<p.cost} onClick={()=>redeem(p)}>{left<=0?'已兑完':wallet.balance<p.cost?'rc 不足':'兑换'}</button></div></div>
  </article>})}</div>
}

export function Mall(){
 const {wallet,data,online,open}=useClub()
 const [kind,setKind]=useState('珍藏头像')
 const [selected,select]=useState(()=>spiritById(wallet.equipped)||christmasSpirit)
 const [info,showInfo]=useState(false)
 const kinds=['珍藏头像','全部奖品',...new Set(prizes.map(p=>p.kind))]
 return <div className="vault">
  <div className="vHead">
   <h2><Store/>兑换商城</h2>
   <div className="vMoney"><Coin/><strong>{wallet.balance}</strong>rc</div>
   <button className="vHistory" aria-label="我的兑换" aria-pressed={kind==='我的兑换'} onClick={()=>setKind(kind==='我的兑换'?'珍藏头像':'我的兑换')}><History/><span>我的兑换</span></button>
  </div>
  <div className="vTabs">
   {data.me.admin&&<button className="rcManage" onClick={()=>open('rc')}><ShieldCheck size={16}/>发放 rc</button>}
   {kinds.map(k=><button key={k} aria-pressed={kind===k} onClick={()=>setKind(k)}>{k}</button>)}
  </div>
  {kind==='珍藏头像'?<Gallery selected={selected} select={select}/>:<div className="vOther">
   <h3>{kind}</h3><Rewards kind={kind} select={s=>{select(s);setKind('珍藏头像')}}/>
  </div>}
  <div className="vHelp">
   <span>{online?'佩戴的头像会展示在组局名单中':'登录后可兑换并同步头像'}</span>
   <button aria-expanded={info} onClick={()=>showInfo(!info)}><Info size={15}/>{info?'收起说明':'如何获得 rc'}</button>
  </div>
  {info&&<p className="vInfo" ref={el=>{el?.scrollIntoView({block:'nearest'})}}>rc 仅由管理员发放，到账时会收到通知。预约和获胜不会自动增加余额。已在旧版兑换过的头像，可请管理员补录。</p>}
 </div>
}
