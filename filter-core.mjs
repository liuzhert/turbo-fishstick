export function openDataset(parsed) {
 let key=null;
 if(!Array.isArray(parsed)) {
  if(parsed?.type==='FeatureCollection'&&Array.isArray(parsed.features))key='features';
  else key=['customCoordinates','locations','records'].find(k=>Array.isArray(parsed?.[k]));
  if(!key)throw new Error('未找到地点列表。支持 customCoordinates、locations、records、地点数组或 GeoJSON FeatureCollection。');
 }
 const records=key?parsed[key]:parsed;
 if(!records.length)throw new Error('题库中没有地点。');
 if(records.length>0xffffffff)throw new Error('题库数量超出本工具支持范围。');
 for(let i=0;i<records.length;i++)if(!records[i]||(typeof records[i]!=='object'&&typeof records[i]!=='string'))throw new Error(`第 ${i+1} 条不是地点记录，请检查文件。`);
 return {wrapper:key?parsed:null,key,records};
}
export function secureRandomInt(cryptoSource=globalThis.crypto) {
 if(!cryptoSource?.getRandomValues)throw new Error('当前浏览器不支持安全随机数，请用新版 Chrome 或 Edge 打开网页。');
 const pool=new Uint32Array(4096);let cursor=pool.length;
 return max=>{
  if(!Number.isSafeInteger(max)||max<1||max>0x100000000)throw new Error('随机范围无效。');
  const limit=Math.floor(0x100000000/max)*max;
  let x;do{if(cursor===pool.length){cryptoSource.getRandomValues(pool);cursor=0;}x=pool[cursor++];}while(x>=limit);
  return x%max;
 };
}
export function shuffledIndices(n,randomInt=secureRandomInt(),progress=()=>{}) {
 const order=new Uint32Array(n);for(let i=0;i<n;i++)order[i]=i;
 for(let i=n-1;i>0;i--){const j=randomInt(i+1);const t=order[i];order[i]=order[j];order[j]=t;if(i%25000===0)progress(n-i,n);}
 return order;
}
export function assertCount(count,n){if(!Number.isSafeInteger(count)||count<1||count>n)throw new Error(`请输入 1 到 ${n.toLocaleString()} 之间的整数。`);}
export function exportBlob(dataset,order,start,end,progress=()=>{}) {
 const {records,key,wrapper}=dataset,parts=[];const encoder=new TextEncoder();
 if(key){
  const header=[];
  for(const name of Object.keys(wrapper))if(name!==key){let value=wrapper[name];if(['totalSamples','totalLocations','count'].includes(name)&&typeof value==='number')value=end-start;header.push(JSON.stringify(name)+':'+JSON.stringify(value));}
  parts.push(encoder.encode('{'+(header.length?header.join(',')+',':'')+JSON.stringify(key)+':['));
 }else parts.push(encoder.encode('['));
 // Encode bounded batches: do not create a second 150k-entry array or one huge JSON string.
 for(let i=start;i<end;i+=1000){const chunk=[];for(let j=i;j<Math.min(end,i+1000);j++)chunk.push(JSON.stringify(records[order[j]]));parts.push(encoder.encode((i>start?',':'')+chunk.join(',')));progress(Math.min(end,i+1000)-start,end-start);}
 parts.push(encoder.encode(key?']}':']'));
 return new Blob(parts,{type:'application/json;charset=utf-8'});
}
