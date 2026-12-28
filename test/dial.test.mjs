import test from 'node:test'
import assert from 'node:assert/strict'
import {Dial} from '../src/dial.ts'
import {hhmm, nextTime} from '../src/alarm.ts'

const at=new Date(2026,11,31,23,58,51).getTime()
function book() {
  const d=new Dial(at)
  d.input(13,at)
  d.input(13,at+500)
  return d
}
test('year rollover, double presses and repeat filtering',()=>{
  const d=new Dial(at)
  assert.equal(hhmm(d.due),'00:00')
  assert.equal(new Date(d.due).getFullYear(),2027)
  d.input(13,at)
  d.input(13,at+50)
  d.input(13,at+600,true)
  assert.equal(d.booking,0)
  d.input(39,at+900)
  d.input(39,at+950)
  assert.equal(hhmm(d.due),'00:01')
  d.input(39,at+1030)
  assert.equal(hhmm(d.due),'00:06')
})
test('editing and cancellation prompts do not suppress a due alarm',()=>{
  for (const action of [13,39]) {
    const d=book(),when=d.booking
    d.input(action,at+1200)
    assert.equal(d.tick(when-1),false)
    assert.equal(d.input(13,when),'ring')
    assert.equal(d.tick(when+1),false)
    assert.equal(d.input(13,when+500),'stop')
  }
})
test('cancel requires confirmation and can be backed out',()=>{
  const d=book(),when=d.booking
  d.input(39,at+1500)
  d.input(37,at+1800)
  assert.equal(d.mode,'booked')
  d.input(39,at+2100)
  d.input(13,at+2600)
  assert.equal(d.booking,0)
  assert.equal(d.tick(when),false)
})
test('all 1440 local minute choices roll forward',()=>{
  const start=performance.now()
  for(let n=0;n<1440;n++) {
    const t=nextTime(at,Math.floor(n/60),n%60)
    assert.ok(t>at && t<=at+86400000)
    assert.equal(new Date(t).getHours()*60+new Date(t).getMinutes(),n)
  }
  console.log('1440 choices, ms',performance.now()-start)
})
test('editing replaces the old time only after confirmation',()=>{
  const d=book()
  const first=d.booking
  d.input(13,at+1000)
  d.input(39,at+1500)
  assert.equal(d.booking,first)
  d.input(13,at+2000)
  d.input(13,at+2500)
  assert.equal(d.booking,first+3600000)
  assert.equal(d.tick(first),false)
  assert.equal(d.tick(d.booking+30000),true)
})
