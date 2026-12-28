import {appContext, audioPlayback, Column, KeyEvent, state, Text, UIScene, type InputEvent, type UI} from 'rapp'
import {hhmm, dayLabel, remaining} from './alarm.ts'
import {Dial} from './dial.ts'
import {japanese as ja} from './language.ts'

const white=0xffffff, black=0
const words=ja ? {
  hour:'時を選択', minute:'分を選択', booked:'予約済み', cancel:'取り消しますか', cleared:'取り消しました', ring:'時間です',
  next:'回して時　押して分へ', set:'回して分　押して予約', change:'押して変更　右で取消',
  keep:'左で戻る　押して取消', edit:'押して時の設定へ', stop:'押して止める', active:'アプリ起動中のみ', silent:'音を再生できません', old:'現在 '
} : {
  hour:'Choose hour', minute:'Choose minute', booked:'Alarm set', cancel:'Cancel alarm?', cleared:'Alarm canceled', ring:'Time to go!',
  next:'Turn hour • Press next', set:'Turn min • Press set', change:'Press edit • Right cancel',
  keep:'Left keep • Press cancel', edit:'Press to set another', stop:'Press to dismiss', active:'Keep the app open', silent:'Sound unavailable', old:'Still set for '
}

class Alarm extends UIScene {
  private dial=new Dial(Date.now())
  private title=state('')
  private time=state('')
  private detail=state('')
  private hint=state('')
  private ink=state(white)
  private fill=state(black)
  private timer?:ReturnType<typeof setTimeout>
  private closed=false
  private sound?:string
  private muted=false
  private generation=0

  protected override onCreate(){
    super.onCreate()
    const off=appContext.onSceneVisibilityChanged(change=>{
      if(change.target==='glasses' && change.visible && !this.closed) this.refresh()
    })
    this.container.registerSceneCleanup(()=>{
      this.closed=true
      off()
      if(this.timer!==undefined)clearTimeout(this.timer)
      this.stop()
    })
    this.refresh()
  }

  private stop(){
    this.generation++
    const id=this.sound
    this.sound=undefined
    if(id)void audioPlayback.stop(id).catch(()=>{})
  }

  private async play(){
    const current=++this.generation
    this.muted=false
    try{
      const result=await audioPlayback.playResource({resId:'@chime.wav',targets:['phone'],conflict:'mix',onTargetLoss:'stopAll'})
      if(current!==this.generation){
        await audioPlayback.stop(result.requestId).catch(()=>{})
        return
      }
      if(['failed','cancelled','interrupted'].includes(result.state))throw Error('sound')
      this.sound=result.requestId
    }catch{
      if(current!==this.generation)return
      this.muted=true
      this.draw(Date.now())
    }
  }

  private refresh(code?:number){
    if(this.closed)return
    if(this.timer!==undefined)clearTimeout(this.timer)
    const now=Date.now()
    const effect=code===undefined?(this.dial.tick(now)?'ring':undefined):this.dial.input(code,now)
    if(effect==='ring')void this.play()
    if(effect==='stop')this.stop()
    this.draw(now)
    if(this.dial.mode==='ring'||this.dial.mode==='cleared')return
    const wait=this.dial.booking?Math.min(15000,this.dial.booking-now):60000-now%60000
    this.timer=setTimeout(()=>this.refresh(),Math.max(1,wait))
  }

  private draw(now:number){
    const {mode,due,booking}=this.dial
    const edit=mode==='hour'||mode==='minute'
    const ringing=mode==='ring'
    this.title.set(words[mode])
    this.time.set(mode==='cleared'?'--:--':hhmm(due))
    this.ink.set(ringing?black:white)
    this.fill.set(ringing?white:black)
    this.detail.set(ringing?(this.muted?words.silent:dayLabel(due,now)):mode==='cleared'?'':
      edit&&booking&&booking!==due?words.old+hhmm(booking):
      dayLabel(due,now)+' • '+(mode==='booked'||mode==='hour'?words.active:remaining(due,now)))
    this.hint.set(mode==='hour'?words.next:mode==='minute'?words.set:mode==='booked'?words.change:
      mode==='cancel'?words.keep:ringing?words.stop:words.edit)
  }

  protected override onInputEvent(e:InputEvent){
    if(!(e instanceof KeyEvent)||e.repeat||this.closed||!appContext.isSceneVisible('glasses'))return
    if(e.code===13||e.code===37||e.code===39)this.refresh(e.code)
  }

  protected override buildContent():UI{
    return Column({align:'center'},[
      Text({str:this.title,gravity:'center',maxLines:1}).style({width:520,height:32,fontSize:24,textColor:white}),
      Text({str:this.time,gravity:'center',maxLines:1}).style({width:520,height:90,fontSize:72,textColor:this.ink,background:this.fill}),
      Text({str:this.detail,gravity:'center',maxLines:1}).style({width:520,height:42,fontSize:20,textColor:white}),
      Text({str:this.hint,gravity:'center',maxLines:1}).style({width:520,height:36,fontSize:21,textColor:white})
    ]).style({width:540,height:220,padding:10,background:black})
  }
}
export function main(){return appContext.runScene(Alarm,{on:'glasses'})}
