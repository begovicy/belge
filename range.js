(function(root){
'use strict';
function parse(text,total,remaining){
 if(typeof text!=='string'||text.length>1200||!Number.isInteger(total)||total<1||total>200||!Number.isInteger(remaining)||remaining<0||remaining>200)throw Error('Geçersiz sayfa seçimi.');
 const out=[];
 for(const part of text.split(',')){
 const m=/^\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*$/.exec(part);
 if(!m)throw Error('Örnek seçim: 1, 3-5, 2');
 const a=Number(m[1]),b=m[2]?Number(m[2]):a;
 if(a<1||b<a||b>total)throw Error('Sayfa aralığı kaynak belge dışında veya ters.');
 if(out.length+b-a+1>remaining)throw Error('Çıktı 200 sayfayı aşamaz.');
 for(let i=a;i<=b;i++)out.push(i-1);
 }
 return out;
}
function editOutput(pages,text,action){
 if(!Array.isArray(pages)||!['rotate','remove','keep'].includes(action))throw Error('Geçersiz toplu işlem.');
 const indices=parse(text,pages.length,200),set=new Set(indices);
 if(action==='keep')return indices.map(i=>({...pages[i]}));
 if(action==='remove')return pages.filter((_,i)=>!set.has(i));
 return pages.map((p,i)=>set.has(i)?{...p,rotation:(p.rotation+90)%360}:p);
}
function review(pages){
 const sources=new Set(pages.map(p=>p.id)),unique=new Set(pages.map(p=>JSON.stringify([p.id,p.page])));
 return {pages:pages.length,sources:sources.size,duplicates:pages.length-unique.size,rotated:pages.filter(p=>p.rotation!==0).length};
}
const api={parse,editOutput,review};if(typeof module==='object'&&module.exports)module.exports=api;else root.BelgeRange=api;
})(globalThis);
