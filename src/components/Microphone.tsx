import {useEffect,useRef,useState} from 'react'
import {similarity} from '../ml/engine'
type Recognition={lang:string,start():void,stop():void,abort():void,onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string,confidence:number}>>})=>void)|null,onerror:(()=>void)|null,onend:(()=>void)|null}
export function Microphone({target,result}:{target:string,result:(accuracy:number,confidence:number|null)=>void}){
 const API=window as unknown as Record<string,new()=>Recognition>
 const Constructor=API.SpeechRecognition||API.webkitSpeechRecognition
 const ref=useRef<Recognition|null>(null),callback=useRef(result);callback.current=result
 const [status,set]=useState('')
 useEffect(()=>{
  if(!Constructor)return
  function down(e:KeyboardEvent){if(e.code==='KeyV'&&!e.repeat)start()}
  function up(e:KeyboardEvent){if(e.code==='KeyV')ref.current?.stop()}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up)
  return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);if(ref.current){ref.current.onresult=null;ref.current.abort();ref.current=null}}
 },[target,Constructor])
 function start(){
  if(!Constructor||ref.current)return
  const mic=new Constructor();ref.current=mic;mic.lang='ja-JP'
  mic.onresult=e=>{const alt=e.results[0][0];callback.current(similarity(alt.transcript,target),alt.confidence>0?alt.confidence:null)}
  mic.onerror=()=>set('Mic unavailable · choose a reply')
  mic.onend=()=>{ref.current=null;set(v=>v==='Listening…'?'':v)}
  try{window.speechSynthesis?.cancel();mic.start();set('Listening…')}catch{ref.current=null;set('Choose a reply')}
 }
 return <button disabled={!Constructor} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);start()}} onPointerUp={()=>ref.current?.stop()} onPointerCancel={()=>ref.current?.abort()}>{status||(Constructor?'🎙 Hold V or hold to speak':'Mic unavailable · choose a reply')}</button>
}
