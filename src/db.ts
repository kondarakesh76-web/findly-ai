import {Firestore} from '@google-cloud/firestore';
const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
const key=raw?JSON.parse(raw):null;
const db=key?new Firestore({projectId:key.project_id,credentials:{client_email:key.client_email,private_key:key.private_key},ignoreUndefinedProperties:true}):null;
type Data=Record<string,{id:string}[]>;
export async function load(data:Data){
  if(!db) return;
  for(const [name,rows] of Object.entries(data)){
    const fresh=(await db.collection(name).get()).docs.map(d=>d.data() as {id:string});
    rows.splice(0,rows.length,...fresh);
  }
}
export async function save(data:Data){
  if(!db) return;
  for(const [name,rows] of Object.entries(data))
    await Promise.all(rows.map(r=>db.collection(name).doc(r.id).set(r)));
}
