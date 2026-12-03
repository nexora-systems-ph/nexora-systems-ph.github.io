import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,collection,getDocs} from 'firebase/firestore';
import fs from 'fs';
const RULES=process.env.RULES||'../firestore.rules';
const env=await initializeTestEnvironment({projectId:'demo-fems',firestore:{rules:fs.readFileSync(RULES,'utf8'),host:'127.0.0.1',port:8080}});
await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();
  await setDoc(doc(d,'members/vDC'),{level:'view',codes:['DCORON']});
  await setDoc(doc(d,'members/eDC'),{level:'edit',codes:['DCORON']});
  await setDoc(doc(d,'members/eSM'),{level:'edit',codes:['DSAMAL']});
  await setDoc(doc(d,'co/DCORON'),{name:'DC'});await setDoc(doc(d,'co/DSAMAL'),{name:'SM'});
  await setDoc(doc(d,'req/DCORON'),{code:'DCORON',email:'a@b.c'});await setDoc(doc(d,'req/DSAMAL'),{code:'DSAMAL',email:'x@y.z',plan:'Monthly'});
  await setDoc(doc(d,'t/DSAMAL/config/accounts'),{a:{u:{hash:'h'}}});await setDoc(doc(d,'cfg/admin'),{hash:'h'});await setDoc(doc(d,'cfg/billing'),{monthly:1});
});
const ctx={owner:env.authenticatedContext('o',{email:'rogadogerick@gmail.com',email_verified:true}).firestore(),
  stranger:env.authenticatedContext('s',{email:'s@x.com',email_verified:true}).firestore(),
  vDC:env.authenticatedContext('vDC',{email:'v@x.com'}).firestore(),eDC:env.authenticatedContext('eDC',{email:'e@x.com'}).firestore(),eSM:env.authenticatedContext('eSM',{email:'m@x.com'}).firestore()};
const T=[
 ['stranger reads other co','stranger',d=>getDoc(doc(d,'co/DSAMAL')),false],
 ['DC member reads own co','vDC',d=>getDoc(doc(d,'co/DCORON')),true],
 ['DC member reads Samal co','eDC',d=>getDoc(doc(d,'co/DSAMAL')),false],
 ['stranger lists req','stranger',d=>getDocs(collection(d,'req')),false],
 ['stranger reads req Samal','stranger',d=>getDoc(doc(d,'req/DSAMAL')),false],
 ['DC member reads req Samal','eDC',d=>getDoc(doc(d,'req/DSAMAL')),false],
 ['Samal member reads own req','eSM',d=>getDoc(doc(d,'req/DSAMAL')),true],
 ['Samal adds payment ref','eSM',d=>updateDoc(doc(d,'req/DSAMAL'),{'pay.p1':{ref:'1'}}),true],
 ['Samal changes own plan','eSM',d=>updateDoc(doc(d,'req/DSAMAL'),{plan:'Yearly'}),false],
 ['DC edits Samal req','eDC',d=>updateDoc(doc(d,'req/DSAMAL'),{'pay.p2':{ref:'1'}}),false],
 ['stranger reads Samal accounts','stranger',d=>getDoc(doc(d,'t/DSAMAL/config/accounts')),false],
 ['DC reads Samal accounts','eDC',d=>getDoc(doc(d,'t/DSAMAL/config/accounts')),false],
 ['DC writes Samal data','eDC',d=>setDoc(doc(d,'t/DSAMAL/x/y'),{a:1}),false],
 ['DC viewer writes DC data','vDC',d=>setDoc(doc(d,'t/DCORON/x/y'),{a:1}),false],
 ['DC editor writes DC data','eDC',d=>setDoc(doc(d,'t/DCORON/x/y'),{a:1}),true],
 ['member reads cfg/admin','eDC',d=>getDoc(doc(d,'cfg/admin')),false],
 ['member reads billing','eDC',d=>getDoc(doc(d,'cfg/billing')),true],
 ['owner reads all req','owner',d=>getDocs(collection(d,'req')),true],
 ['owner reads cfg/admin','owner',d=>getDoc(doc(d,'cfg/admin')),true],
 ['stranger writes support','stranger',d=>setDoc(doc(d,'sup/1'),{t:1}),false],
 ['member writes support','eDC',d=>setDoc(doc(d,'sup/2'),{t:1}),true],
 ['stranger makes himself member','stranger',d=>setDoc(doc(d,'members/s'),{level:'edit',codes:['*']}),false],
];
let bad=0;for(const [n,w,f,ok] of T){let r;try{await f(ctx[w]);r=true}catch(e){r=false}const pass=r===ok;if(!pass)bad++;console.log((pass?'PASS':'FAIL')+'  '+n+'  -> '+(r?'allowed':'denied'))}
console.log(bad?bad+' unexpected':'all as expected');await env.cleanup();if(badconsole.log(bad?bad+' unexpected':'all as expected');await env.cleanup();console.log(bad?bad+' unexpected':'all as expected');await env.cleanup();!process.env.REPORT_ONLY)process.exit(1);
