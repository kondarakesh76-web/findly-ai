import express from 'express';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {Report,score,evaluate} from './core.js';
import {analyze} from './gemini.js';
import {load,save} from './db.js';
// DEMO identities and data saved in Firestore. Replace logins with Firebase Auth.
const USERS:Record<string,string>={asha:'USER',ravi:'USER',admin:'ADMIN'};
const QUESTIONS=['What is attached to or stuck on it?','What is inside it?','Any damage or personal mark?'];
const reports:Report[]=[],matches:any[]=[],notes:{id:string,to:string,text:string}[]=[];
const persist=()=>save({reports,matches,notes});
const notify=(to:string,text:string)=>notes.push({id:randomUUID(),to,text});
const Input=z.object({kind:z.enum(['lost','found']),name:z.string().min(2).max(80),category:z.string().max(30),description:z.string().min(5).max(500),
  location:z.string().min(2).max(80),time:z.string().refine(s=>!isNaN(Date.parse(s))),privateDetails:z.array(z.string().max(120)).max(5),
  image:z.string().regex(/^data:image\/(png|jpeg|webp);base64,/).max(2_800_000).optional()});
async function intake(owner:string,body:unknown){
  const {image,...d}=Input.parse(body);
  const r={...d,...await analyze(d.name+'. '+d.description,image),id:randomUUID(),owner} as Report;
  reports.push(r);
  for(const o of reports.filter(o=>o.kind!==r.kind&&o.owner!==owner)){
    const [lost,found]=r.kind==='lost'?[r,o]:[o,r],result=score(lost,found);
    if(result.total<45) continue;
    matches.push({id:randomUUID(),lost,found,result,status:'NOT_STARTED',answers:[],confirmed:[],
      log:[`Intake: ${r.ai?'Gemini analysis':'fallback mode'}`,`Matching: score ${result.total}`,'Notification: claimant told']});
    notify(lost.owner,'Possible match for '+lost.name);
  }
  return r;
}
const mine=(u:string)=>matches.filter(m=>u==='admin'||m.lost.owner===u||m.found.owner===u);
// Only safe fields leave the server.
const view=(m:any,u:string)=>({id:m.id,lost:m.lost.name,found:m.found.name,...m.result,status:m.status,claimant:m.lost.owner===u,
  ai:m.lost.ai&&m.found.ai,log:m.log,review:u==='admin'?{answers:m.answers,notes:m.found.privateDetails,consistency:m.consistency}:undefined});
const app=express();app.use(express.static('public'));app.use(express.json({limit:'3mb'}));
const hits=new Map<string,number>();setInterval(()=>hits.clear(),60000).unref();
app.use('/api',(req,res,next)=>{
  const n=(hits.get(req.ip!)??0)+1;hits.set(req.ip!,n);
  if(n>120) return void res.status(429).json({error:'Too many requests. Wait a minute.'});
  const u=req.get('x-demo-user')??'';
    if(!Object.prototype.hasOwnProperty.call(USERS,u)) return void res.status(401).json({error:'Sign in first.'});
  res.locals.user=u;
  load({reports,matches,notes}).then(()=>next(),next); // serverless: reload each time
});
app.get('/api/state',(_q,res)=>{const u=res.locals.user;res.json({matches:mine(u).map(m=>view(m,u)),notes:notes.filter(n=>n.to===u),questions:QUESTIONS})});
app.post('/api/reports',async(req,res)=>{try{const r=await intake(res.locals.user,req.body);await persist();res.status(201).json({ai:r.ai})}
  catch(e){res.status(400).json({error:'Could not save. Check the fields and image, then try again.'})}});
app.post('/api/matches/:id/:action',async(req,res)=>{
  const u=res.locals.user,a=req.params.action,m=mine(u).find(x=>x.id===req.params.id);
  const deny=()=>void res.status(403).json({error:'That action is not allowed now.'});
  if(!m) return deny();
  if(a==='verify'){
    const p=z.array(z.string().max(100)).length(3).safeParse(req.body?.answers);
    if(m.lost.owner!==u||m.status!=='NOT_STARTED'||!p.success) return deny();
    Object.assign(m,evaluate(m.found.privateDetails,p.data),{answers:p.data});notify('admin','Claim: '+m.status);notify(u,'Verification: '+m.status);
  }else if(a==='approve'||a==='reject'){
    if(u!=='admin'||m.status!=='PENDING_REVIEW') return deny();
    m.status=a==='approve'?'APPROVED':'REJECTED';[m.lost.owner,m.found.owner].forEach(x=>notify(x,'Claim '+m.status));
  }else if(a==='confirm'){
    if(![m.lost.owner,m.found.owner].includes(u)||m.status!=='APPROVED'||m.confirmed.includes(u)) return deny();
    m.confirmed.push(u);if(m.confirmed.length===2){m.status='RECOVERED';m.confirmed.forEach((x:string)=>notify(x,'Item recovered'))}
  }else return deny();
  m.log.push(`${a} by ${u}: ${m.status}`);try{await persist()}catch(e){console.error(e);return void res.status(503).json({error:'Database unavailable. Try again.'})}
  res.json(view(m,u));
});
await load({reports,matches,notes});
const base={category:'Bags',location:'Library block',time:'2026-12-09T10:00',description:'Black laptop bag with two zippers'};
if(!reports.length){
await intake('asha',{...base,kind:'lost',name:'[DEMO] Black laptop bag',privateDetails:[]});
await intake('ravi',{...base,kind:'found',name:'[DEMO] Black bag',privateDetails:['blue keychain','star sticker']});
await persist();}
app.listen(Number(process.env.PORT)||8080,()=>console.log('Findly running'));
app.get('/',(_req,res)=>res.redirect('/index.html'));
export default app;
