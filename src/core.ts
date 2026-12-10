export type Report={id:string;owner:string;kind:'lost'|'found';name:string;category:string;description:string;location:string;time:string;privateDetails:string[];tags:string[];ai:boolean};
export const WEIGHTS={category:20,text:30,visual:20,location:15,time:15};
const words=(s:string)=>[...new Set(s.toLowerCase().match(/[a-z0-9]+/g)??[])].filter(w=>!['a','the','and','with','on','in','of','my'].includes(w));
const overlap=(a:string[],b:string[])=>{const n=a.filter(x=>b.includes(x)).length;return n?n/Math.min(a.length,b.length):0};
export function score(l:Report,f:Report){
  const hours=(Date.parse(f.time)-Date.parse(l.time))/36e5;
  const parts={category:+(l.category===f.category),text:overlap(words(l.name+' '+l.description),words(f.name+' '+f.description)),
    visual:overlap(l.tags,f.tags),location:overlap(words(l.location),words(f.location)),time:hours< -2?0:Math.max(0,1-Math.abs(hours)/168)};
  const total=Math.round(Object.entries(WEIGHTS).reduce((s,[k,w])=>s+w*parts[k as keyof typeof parts],0));
  return {total,parts,hours:Math.round(hours),label:total>=70?'High potential match':total>=50?'Possible match':'Low-confidence match'};
}
// Never auto-approves: an admin decides.
export function evaluate(details:string[],answers:string[]){
  const given=words(answers.join(' '));
  const hits=details.filter(d=>{const w=words(d);return w.filter(x=>given.includes(x)).length>=Math.ceil(w.length/2)}).length;
  return {consistency:details.length?Math.round(100*hits/details.length):0,status:details.length&&!hits?'REJECTED':'PENDING_REVIEW'};
}
