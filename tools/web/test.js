const path=require('path');const D=path.join(__dirname,'../../docs/');const F=require(D+'flasher.js'),U=require(D+'demo-unit.js');const fs=require('fs'),as=require('assert');
const img=new Uint8Array(fs.readFileSync(D+'firmware/'+fs.readdirSync(D+'firmware')[0]));
const run=async(o,i=img)=>{const p=new U(o),u=new F.Unit(p);await u.open();let e=null;try{await u.flash(i,()=>{})}catch(x){e=x}await u.close();return{p,e}};
(async()=>{
 let {p,e}=await run();as(!e,e);as(Buffer.from(p.log).equals(fs.readFileSync(process.argv[2])),'bytes differ');as(Buffer.from(p.flash).equals(Buffer.from(img)));as(p.address===0x08004000&&p.rebooted);console.log('ok: same bytes as lv_flash.py',p.log.length);
 for(const [n,regs] of [['running',[2,1,2,1,0]],['other device',[104,101,108,112,63]],['revision 3',[2,1,3,255,0]]]){const r=await run({regs});as(r.e&&!r.e.incomplete&&r.p.address===null&&!r.p.flash.length);console.log('ok refused:',n,'|',r.e.message)}
 const cut=await run({stopAfter:5});as(cut.e.incomplete&&!cut.p.rebooted);console.log('ok stopped:',cut.e.message);
 const bad=(n,b)=>{try{F.checkImage(b)}catch(e){return console.log('ok file refused:',n,'|',e.message)}throw Error('accepted '+n)};
 const big=new Uint8Array(245760);big.set(img);bad('245760',big);as(!F.checkImage(big.subarray(0,245759)));bad('short',img.subarray(0,1000));bad('zeros',new Uint8Array(5000));
 const wrong=img.slice();wrong[5]=0x00;bad('entry below 0x08004000',wrong);
 // Live monitor: a picture through the console text and back
 const M=require(D+'monitor.js'),W=320,H=480,px=new Uint8ClampedArray(W*H*4);for(let i=0;i<W*H;i++)px.set([(i>>4&31)*255/31,(i>>9&63)*255/63,(i%7?0:31)*255/31,255].map(Math.round),i*4);
 const text=U.captureText(px,W,H),u=new F.Unit(new U.Console([text]));await u.open();const c=new M.Console(u);as((await c.ask('version')).startsWith('DipMax'));
 const back=M.parse(await c.ask('capture'));await u.close();as.equal(back.reduce((n,w)=>n+w.w*w.h,0),W*H);as(back.every(w=>w.rgba.every((v,i)=>Math.abs(v-px[((w.y+(i>>2)/w.w|0)*W+(i>>2)%w.w)*4+i%4])<9)));
 as.throws(()=>M.parse(text.replace(/\*\d+ /,'*9 ')),/damaged/);console.log('ok: live monitor');
 // The page's demo: starts, every shortcut opens, a run of taps and jog on each screen, and no screen check fails
 const DM=require(D+'demo.js');let said='';const dm=DM.load(new WebAssembly.Module(fs.readFileSync(D+'demo.wasm')),s=>said+=s);dm.start();let ms=9000;
 for(let i=0;i<DM.START.length;i++){dm.open(i);as.notEqual(dm.view(),0,DM.START[i]);for(let k=0;k<60;k++){dm.tick(ms+=250);if(k%3==0)dm.jog(k%2?1:-1);if(k%5==0)dm.push(k%4==3);dm.tap((k*97)%320,(k*193)%480);}}
 as(!/FAIL/.test(said),said.slice(0,400));console.log('ok: demo');
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
