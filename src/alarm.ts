import {japanese as ja} from './language.ts'
// Local wall time. A skipped hour must never turn into a different alarm.
const pad = (n:number)=>String(n).padStart(2,'0')
export function hhmm(at:number) {
  const d=new Date(at)
  return pad(d.getHours())+':'+pad(d.getMinutes())
}
export function dayLabel(at:number, now:number) {
  const d=new Date(at), today=new Date(now)
  if (d.toDateString()===today.toDateString()) return ja?'今日':'Today'
  today.setDate(today.getDate()+1)
  return d.toDateString()===today.toDateString()?(ja?'明日':'Tomorrow'):(d.getMonth()+1)+'月'+d.getDate()+'日'
}
export function remaining(at:number, now:number) {
  const minutes=Math.ceil((at-now)/60000)
  if (!ja) {
    if (minutes<=0) return 'Time reached'
    if (at-now<60000) return 'Under a minute'
    return 'In '+(minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60?minutes%60+'m':'')
  }
  if (minutes<=0) return '時刻を過ぎました'
  if (at-now<60000) return 'あと1分未満'
  return 'あと'+(minutes>=60?Math.floor(minutes/60)+'時間':'')+(minutes%60?minutes%60+'分':'')
}
function onDay(now:number, offset:number, h:number, m:number):number {
  const d=new Date(now)
  d.setDate(d.getDate()+offset)
  d.setHours(h,m,0,0)
  // 夏時間で消える時刻を別の時間に読み替えない。
  return d.getHours()===h && d.getMinutes()===m ? d.getTime() : NaN
}
export function nextTime(now:number, hour:number, minute:number) {
  const today=onDay(now,0,hour,minute)
  return today>now?today:onDay(now,1,hour,minute)
}
export function nextHour(now:number) {
  const d=new Date(now)
  d.setHours(d.getHours()+1,0,0,0)
  return d.getTime()
}
