import {Shift} from './shift'
import {isActiveProfile,key,record,save,type Profile} from '../services/storageService'
import {adaptation} from '../ml/mlEngine'
import {loadWorkplaceDialogues} from '../services/contentService'

export const s=new Shift()
export let student:Profile|undefined
function refreshDialogues(p:Profile){
 const {lang,level}=p
 void s.reloadDialogues(()=>loadWorkplaceDialogues(lang,level))
}
window.addEventListener('pagehide',()=>{
 if(student && isActiveProfile(student) && localStorage.getItem(key(student.id)))s.save()
})
export function start(p:Profile){
 student=p
 p.phase??="MORNING_APARTMENT"
 s.storageKey=key(p.id)+':shift'
 s.day=p.day
 s.level=s.workplace=p.level
 s.ruby=p.level>=4
 s.load()
 s.examiner=p.id==='examiner'
 if(s.level!==p.level)s.applyLevel(p.level)
 s.day=p.day
 if(!s.progress&&s.level<=3&&s.stage==='walk')s.open=true
 s.onRecord=(skill,ok,seconds,retries,spoken)=>{
  record(p,spoken?'Speaking':skill===2?'Listening':skill===1?'Vocab':'Reading',ok,seconds*1000,retries,p.lang)
  s.shoplifterBoost=adaptation(p).shoplifterBoost
 }
 s.onSave=()=>{
  const changed=p.level!==s.level
  p.day=s.day
  p.level=s.level
  save(p)
  if(changed){
   refreshDialogues(p)
   window.dispatchEvent(new Event('rank-change'))
  }
 }
 refreshDialogues(p)
 s.save()
}
export function rank(n:number){
 if(!student)return
 const same=student.level===n
 s.applyLevel(n)
 if(same)refreshDialogues(student)
 s.save()
 s.render()
}
