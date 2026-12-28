// Only load a development build made from this checkout.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {Script} from 'node:vm'
import {setImmediate as flush} from 'node:timers/promises'
import {verifyPackage} from '../node_modules/@rayneo/rapp-pack/signer/packageSignature.mjs'
import {readArchive} from '../node_modules/@rayneo/rapp-pack/signer/archive.mjs'

export async function simulate(name,permissions,initial){
  const data=readFileSync('build/'+name+'.rpk')
  const sig=verifyPackage(data,{allowDevelopment:true})
  const files=readArchive(data)
  const manifest=JSON.parse(files.get('manifest.json'))
  assert.ok(sig.cryptographicallyValid)
  assert.equal(sig.identity.appId,JSON.parse(readFileSync('manifest.json')).package)
  assert.equal(sig.identity.version,manifest.version)
  assert.deepEqual(manifest.permissions,permissions)
  assert.deepEqual(manifest.networkHosts,[])
  let now=initial,scene,serial=0,visible=true
  const cleanup=[],views=[],callbacks=new Map(),listeners=new Set(),frames={}
  const counts={rings:0,stops:0}
  const input={quiet:false}
  class Clock extends Date {static now(){return now}}
  class KeyEvent {constructor(code,repeat){this.code=code;this.repeat=repeat}}
  const element=type=>(props,children)=>{
    const n={type,props,style(style){this.styleInfo=style;return this}}
    views.push(n)
    children?.()
    return n
  }
  const rapp={
    timers:{
      setTimeout(fn,delay){callbacks.set(++serial,{fn,at:now+delay});return serial},
      clearTimeout(id){callbacks.delete(id)}
    },
    UIScene:class{constructor(c){this.container=c} onCreate(){}},
    KeyEvent,Column:element('Column'),Text:element('Text'),
    state:value=>({value,get(){return this.value},set(v){this.value=v}}),
    withUIConfigure(make,args,configure){const n=make(...args);configure(n);return n},
    audioPlayback:{
      async playResource(options){
        counts.rings++
        assert.deepEqual([...options.targets],['phone'])
        assert.equal(options.resId,'@chime.wav')
        assert.ok([...files.values()].some(b=>b.equals(readFileSync('res/chime.wav'))))
        if(input.quiet)throw Error('no audio')
        return {requestId:'local',state:'playing'}
      },
      async stop(){counts.stops++}
    },
    appContext:{
      isSceneVisible:()=>visible,
      onSceneVisibilityChanged(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
      async runScene(Scene,options){
        assert.equal(options.on,'glasses')
        scene=new Scene({registerSceneCleanup(fn){cleanup.push(fn)}})
        scene.onCreate()
        scene.buildContent()
      }
    }
  }
  new Script(files.get('main.js').toString()).runInNewContext({rapp,Date:Clock,__appRuntimeMeta:{argv:[]}},{timeout:1300})
  await flush()
  assert.equal(views[0].styleInfo.height,220)
  assert.equal(views.slice(1).reduce((acc,n)=>acc+n.styleInfo.height,0)+2*views[0].styleInfo.padding,220)
  const value=v=>v?.value??v
  function frame(id){
    const rows=views.slice(1).map(n=>{
      const style=n.styleInfo
      const text=n.props.str.value
      assert.ok(text.split('\n').length<=n.props.maxLines)
      return {text,size:value(style.fontSize),height:style.height,invert:value(style.background)===0xffffff,center:n.props.gravity==='center'}
    })
    if(id)frames[id]=rows
    return rows.map(r=>r.text)
  }
  return {
    frame,counts,input,
    async move(ms){
      const end=now+ms
      for(let i=0;i<7000;i++){
        const [k,c]=[...callbacks].sort((a,b)=>a[1].at-b[1].at)[0]??[]
        if(!c||c.at>end){now=end;await flush();return}
        now=c.at;callbacks.delete(k);c.fn();await flush()
      }
      throw Error('timer loop')
    },
    async key(code=13,repeat=false){
      scene.onInputEvent(new KeyEvent(code,repeat))
      await flush()
    },
    async show(flag){
      visible=flag
      for(const f of listeners)f({target:'glasses',visible:flag})
      await flush()
    },
    async finish(){
      for(const f of cleanup)f()
      await flush()
      assert.equal(callbacks.size,0)
      assert.equal(listeners.size,0)
      writeFileSync('build/frames.json',JSON.stringify(frames,null,2))
      console.log('Replay OK:',Object.keys(frames).length,'frames')
    }
  }
}
