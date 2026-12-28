// キッチン用の短い上昇音を合成する。音声デバイスや外部音源を使わない。
import {writeFileSync} from 'node:fs'
const rate=22050,frames=rate*3,pcm=Buffer.alloc(44+frames*2)
pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8)
pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22)
pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*2,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34)
pcm.write('data',36);pcm.writeUInt32LE(frames*2,40)
for(let i=0;i<frames;i++){
  let sample=0
  for(const [start,freq] of [[0,659.25],[0.18,880],[0.38,1174.66]]){
    const t=(i%rate)/rate-start
    if(t<0||t>0.57)continue
    const phase=t*freq*2*Math.PI
    const envelope=Math.min(1,t/0.012,(0.57-t)/0.05)*Math.exp(-6*t)
    sample+=(Math.sin(phase)+0.17*Math.sin(phase*2))*envelope
  }
  pcm.writeInt16LE(Math.round(sample*16800),44+2*i)
}
writeFileSync(new URL('../res/chime.wav',import.meta.url),pcm)
