import React,{useMemo,useState} from 'react'
import {Shift} from '../game/shift'
import {clusters,coin,cost,drills,licenses,mastery,packs,place,predict,recommend,transition} from '../ml/engine'
const test=[
 ['「水」を読みましょう。','みず','ひ','き'],
 ['お弁当は三百円です。','¥300','¥3,000','¥30'],
 ['ここで写真を撮って（　）ですか。','もいい','ほしいだ','くださいだ'],
 ['雨が降りそうなので、傘を持って（　）。','いきます','あります','おきましたから'],
 ['「少々お待ちいただけますか」の意味は？','Please wait a moment','Please leave now','You are late'],
 ['「ご要望に沿いかねます」に最も近いのは？','お受けすることが難しいです','ぜひお引き受けします','すでに対応しました']
]
const pct=(x:number)=>Math.round(x*100)+'%'
function Lab({s}:{s:Shift}){
 const a=s.logs,first=a.filter(r=>!r.retry),points=clusters(a),rec=recommend(a),t=transition(a,s.level)
 const win=useMemo(()=>predict(a,s.width),[s.width,a])
 return <><h2>AI Learning Lab · {first.length} missions / {a.length} attempts</h2>
 <p>Estimates from this browser’s play history. Small samples can be unreliable.</p>
 <div className="tiles">
 <article><strong>K-Means · skill groups</strong>
 {points.map(p=><div key={p.name}>{p.name} · {pct(1-p.x[0])} first try ({p.n}) <b>{p.weak?'Practice':''}</b></div>)}
 <small>Groups use errors, time and retries. Try two skills to compare.</small>
 <button onClick={()=>{s.audioOnly=!s.audioOnly;s.render()}}>Audio-only checkout · {s.audioOnly?'On':'Off'}</button></article>
 <article><strong>Markov · next level</strong>{s.level===1?'N1 is the highest level':t.n?'N'+s.level+' → N'+(s.level-1)+' · '+pct(t.p)+' across '+t.n+' transitions':'Play consecutive missions starting at N'+s.level}
 <small>Observed difficulty changes, including manual choices.</small></article>
 <article><strong>HMM · mastery estimate</strong>{first.length?pct(mastery(a)):'Answer a mission to begin'}<small>Two hidden states, updated from first attempts.</small></article>
 <article><strong>MLP · next first-try success</strong>{win===null?'Needs 5+ missions, with both hits and misses after the first.':pct(win)}
 <label>Hidden units · {s.width} <input type="range" min="2" max="16" value={s.width} onChange={e=>{s.width=+e.target.value;s.save();s.render()}}/></label><small>Backpropagation · score, time and retries</small></article>
 <article><strong>Cosine similarity · next practice</strong>{rec?licenses[rec.i]+' · '+rec.score.toFixed(2)+' match':'Complete a skill mission first'}</article>
 </div></>
}
function Quiz({s}:{s:Shift}){
 const clock=React.useRef(performance.now())
 const [answers,set]=useState<number[]>([]),[msg,note]=useState('')
 const practice=s.drill>=0,i=answers.length
 const order=useMemo(()=>{const n=Math.floor(Math.random()*3);return [n,(n+1)%3,(n+2)%3]},[i,msg])
 const q=practice?drills[s.drill]:test[i]
 if(!q)return <><h2>Recommended starting level · N{s.level}</h2><p>{answers.filter(Boolean).length} / 6 correct. Your next customer uses N{s.level} dialogue.</p><p>Decision tree fitted to simulated answer profiles. This is a practice estimate.</p></>
 if(practice&&answers.length)return <h2>正解！　{q[1]}</h2>
 function choose(j:number){
  const next=[...answers,+(j===0)]
  if(practice){
   s.elapsed=(performance.now()-clock.current)/1000;clock.current=performance.now()
   s.record([3,1,0][s.drill]??1,j===0)
   if(j!==0){s.beep(false);note('Try again · '+s.tries);return}
   s.beep(true)
  }else if(next.length===6){s.level=s.workplace=place(next);s.save();s.render()}
  set(next)
 }
 return <><p>{practice?msg||'Local practice':'Placement Test　/　'+(i+1)+' of 6'}</p><h2>{q[0]}</h2>
 {order.map(j=><button className="choice" key={j} onClick={()=>choose(j)}>{q[j+1]}</button>)}</>
}
const apps=['Placement Test','AI Learning Lab','Store & Japan Expansion']
export function Terminal({s}:{s:Shift}){
 const [app,open]=useState(-1),practice=s.drill>=0
 function leave(zone=s.zone){s.zone=zone;s.pc=false;s.drill=-1;s.render()}
 return <div className={'terminal '+(practice?'practice':'')}>
 <header><button onClick={()=>open(-1)}>◈　KOMOREBI OS</button><span>N{s.level}　 ¥{s.balance.toLocaleString()}　● {s.coins}</span><button onClick={()=>leave()}>Exit　×</button></header>
 {s.storageError&&<p>Local saving unavailable.</p>}
 <main>
 {s.drill<0&&mastery(s.logs.filter(r=>r.level===s.workplace))>=.8&&<button onClick={()=>{s.pc=false;s.interviewing=true;s.render()}}>面接 · Job interview</button>}
 {practice||app===0?<Quiz s={s}/>:app===1?<Lab s={s}/>:app===2?<><h2>Store & Japan Expansion</h2><p>Visit a counter to practice. Each pack adds three practice products beside the PC.</p>
 <div className="tiles">{[...licenses,...packs.slice(3)].map((name,i)=>{
 const owned=s.owned.includes(i),can=s.balance>=cost[i]&&s.coins>=coin[i]
 return <article key={name}><strong>{i>=3?'N'+(8-i)+' · ':''}{name}</strong>
 {owned?i<3?<button onClick={()=>leave(i)}>Travel →</button>:'On shelf ✓':<button disabled={!can} onClick={()=>{
 if(s.owned.includes(i)||s.balance<cost[i]||s.coins<coin[i])return
 s.balance-=cost[i];s.coins-=coin[i];s.owned=[...s.owned,i];s.save();s.render()
 }}>Unlock · ¥{cost[i]} + {coin[i]} coins</button>}</article>
 })}</div></>:<div className="desktop"><p>木漏れ日　 /　 Learning station</p>{apps.map((name,i)=><button key={i} onClick={()=>open(i)}><b>{['あ','⌁','旅'][i]}</b>{name}</button>)}</div>}
 </main></div>
}
