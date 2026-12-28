import {nextHour, nextTime} from './alarm.ts'

export type Mode = 'hour'|'minute'|'booked'|'cancel'|'ring'|'cleared'

// A turn edits a draft. The original alarm stays live until the second press.
export class Dial {
  mode: Mode = 'hour'
  due: number
  booking = 0
  private lock = 0
  private last?: {code:number, at:number}

  constructor(now:number) { this.due=nextHour(now) }

  tick(now:number) {
    if (!this.booking || now<this.booking) return false
    this.due=this.booking
    this.booking=0
    this.mode='ring'
    this.lock=now+420
    return true
  }

  input(code:number, now:number, repeat=false) {
    if (this.tick(now)) return 'ring'
    if (repeat || now<this.lock) return
    const press=code===13
    if (press) {
      this.lock=now+420
      this.last=undefined
      switch(this.mode) {
        case 'hour':
          if (this.due<=now) this.due=nextHour(now)
          else this.mode='minute'
          break
        case 'minute':
          if (this.due<=now) {
            this.mode='hour'
            this.due=nextHour(now)
            break
          }
          this.booking=this.due
          this.mode='booked'
          break
        case 'booked': this.mode='hour'; break
        case 'cancel': this.booking=0; this.mode='cleared'; break
        case 'cleared':
        case 'ring': this.mode='hour'; this.due=nextHour(now); return 'stop'
      }
      return
    }
    if (code!==37 && code!==39) return
    const prev=code===37
    const gap=this.last?.code===code ? now-this.last.at : Infinity
    if (gap<90) return
    this.last={code,at:now}
    if (this.mode==='booked' && !prev) this.mode='cancel'
    else if (this.mode==='cancel' && prev) this.mode='booked'
    else if (this.mode==='hour' || this.mode==='minute') {
      const d=new Date(this.due), h=d.getHours(), m=d.getMinutes()
      const amount=(prev?-1:1)*(this.mode==='minute' && gap<170 ? 5 : 1)
      const at=this.mode==='hour'?nextTime(now,(h+amount+24)%24,m):nextTime(now,h,(m+amount+60)%60)
      if (Number.isFinite(at)) this.due=at
    }
  }
}
