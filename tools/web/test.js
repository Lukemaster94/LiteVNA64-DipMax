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
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
