const path=require('path');const D=path.join(__dirname,'../../docs/');const F=require(D+'flasher.js'),U=require(D+'demo-unit.js');const fs=require('fs'),as=require('assert');
const img=new Uint8Array(fs.readFileSync(D+'firmware/'+fs.readdirSync(D+'firmware').sort().pop()));
const run=async(o,i=img)=>{const p=new U(o),u=new F.Unit(p);await u.open();let e=null;try{await u.flash(i,()=>{})}catch(x){e=x}await u.close();return{p,e}};
(async()=>{
 // Every version of the history is there, as listed, and nothing else
 const V=require(D+'versions.js');as.deepEqual(V.map(v=>path.basename(v.file)).sort(),fs.readdirSync(D+'firmware').sort());
 for(const v of V){const b=new Uint8Array(fs.readFileSync(D+v.file));as.equal(b.length,v.size,v.name);as.equal(require('crypto').createHash('sha256').update(b).digest('hex'),v.sha,v.name);F.checkImage(b);as(Buffer.from(b).includes(v.name),v.name+' is not in the file');}
 console.log('ok: versions',V.map(v=>v.name).join(' '));
 let {p,e}=await run();as(!e,e);as(!(await run({regs:[2,1,2,255,0]})).e);as(Buffer.from(p.log).equals(fs.readFileSync(process.argv[2])),'bytes differ');as(Buffer.from(p.flash).equals(Buffer.from(img)));as(p.address===0x08004000&&p.rebooted);console.log('ok: same bytes as lv_flash.py',p.log.length);
 for(const [n,regs] of [['running',[2,1,2,1,0]],['other device',[104,101,108,112,63]],['revision 3',[2,1,3,255,0]]]){const r=await run({regs});as(r.e&&!r.e.incomplete&&r.p.address===null&&!r.p.flash.length);console.log('ok refused:',n,'|',r.e.message)}
 const cut=await run({stopAfter:5});as(cut.e.incomplete&&!cut.p.rebooted);console.log('ok stopped:',cut.e.message);
 const bad=(n,b)=>{try{F.checkImage(b)}catch(e){return console.log('ok file refused:',n,'|',e.message)}throw Error('accepted '+n)};
 const big=new Uint8Array(245760);big.set(img);bad('245760',big);as(!F.checkImage(big.subarray(0,245759)));bad('short',img.subarray(0,1000));bad('zeros',new Uint8Array(5000));
 const wrong=img.slice();wrong[5]=0x00;bad('entry below 0x08004000',wrong);
 // Live control: a picture through the console text and back, a damaged one is noticed, and an answer right after a picture is found
 const M=require(D+'monitor.js'),W=320,H=480,px=new Uint8ClampedArray(W*H*4);for(let i=0;i<W*H;i++)px.set([(i>>4&31)*255/31,(i>>9&63)*255/63,(i%7?0:31)*255/31,255].map(Math.round),i*4);
 const text=U.captureText(px,W,H),feed=(t,step)=>{const u={},got=[];let bad=0;const c=new M.Console(u,w=>got.push(w),()=>bad++);for(let i=0;i<t.length;i+=step)u.onData(new TextEncoder().encode(t.slice(i,i+step)));return{c,got,bad}};
 {const {c,got,bad}=feed('DipMax\r\nch> '+text+'ch> ',61);as.equal(bad,0);as.equal(c.prompts,2);as.equal(got.reduce((n,w)=>n+w.w*w.h,0),W*H);as(got.every(w=>w.rgba.every((v,i)=>Math.abs(v-px[((w.y+(i>>2)/w.w|0)*W+(i>>2)%w.w)*4+i%4])<9)));}
 {const {c,got,bad}=feed(text.replace(/\*\d+ /,'*9 ')+'ch> ',999);as(bad===1&&got.length===11&&c.prompts===1);}
 {const cut=text.slice(0,3000)+text.slice(text.indexOf('W',1)),{c,got,bad}=feed(cut+'ch> ',500);as(bad===1&&got.length===11&&c.prompts===1);}
 // The page's pretend unit, a new and an old version
 const DM=require(D+'demo.js'),wasm=new WebAssembly.Module(fs.readFileSync(D+'demo.wasm'));let said='';
 for(const old of [false,true]){const u=new F.Unit(new U.Console(DM.load(wasm,()=>{}),old));await u.open();let n=0;const c=new M.Console(u,()=>n++),r=new M.Remote(c);as((await c.ask('version')).startsWith('DipMax'));as.equal(await r.begin(),!old);
  if(old){await c.ask('capture');as.equal(n,30);}else{as.equal(n,30);const run=r.run();r.send('jog right');r.send('tap 100 200');await new Promise(k=>setTimeout(k,300));as(n>30,'nothing changed');r.end();await run;}
  await u.close();}
 console.log('ok: live control');
 // The page's demo: starts, every shortcut opens, a run of taps and jog on each screen, and no screen check fails
 const dm=DM.load(wasm,s=>said+=s);dm.start();let ms=9000;
 for(let i=0;i<DM.START.length;i++){dm.open(i);as.notEqual(dm.view(),0,DM.START[i]);for(let k=0;k<60;k++){dm.tick(ms+=250);if(k%3==0)dm.jog(k%2?1:-1);if(k%5==0)dm.push(k%4==3);dm.tap((k*97)%320,(k*193)%480);}}
 // Live readings move, HOLD keeps the picture (and the readings in it), RESUME goes on, the crosses take three taps, the restart goes dark
 {const d=DM.load(new WebAssembly.Module(fs.readFileSync(D+'demo.wasm')),s=>said+=s);d.start();let ms=1000;const run=n=>{for(let i=0;i<n;i++)d.tick(ms+=250)},pic=()=>Buffer.from(new Uint8Array(d.memory.buffer,d.screen(),460800)),big=p=>p.subarray(30*960,95*960);
 d.open(0);const wait=pic();run(7);const live=pic();as(!big(live).equals(big(wait)),'no reading after 1.75 s');run(12);as(!pic().equals(live),'the readings stand still');
 d.tap(30,465);const held=pic();run(20);as(pic().equals(held),'HOLD does not hold');d.tap(30,465);run(20);as(!pic().equals(held),'RESUME does not go on');
 d.open(7);d.tap(100,40);d.tap(100,192);const c0=pic();d.tap(40,60);d.tap(280,60);as(!pic().equals(c0));d.tap(40,420);as(!pic().equals(c0));
 d.open(7);d.tap(100,232);d.tap(100,40);as(!d.dark());d.tap(100,40);run(12);as(d.dark(),'the restart into the bootloader');}
 as(!/FAIL/.test(said),said.slice(0,400));console.log('ok: demo');
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
