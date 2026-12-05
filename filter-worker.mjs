import {openDataset,secureRandomInt,shuffledIndices,assertCount,exportBlob} from './filter-core.mjs';
let dataset=null,order=null,count=null,baseName='map';
self.onmessage=async({data})=>{
 try{
  if(data.action==='load'){
   dataset=null;order=null;count=null;
   self.postMessage({type:'status',text:'正在读取和解析题库…'});
   const text=(await data.file.text()).replace(/^\uFEFF/,'');let parsed;
   try{parsed=JSON.parse(text)}catch{throw new Error('文件不是有效的 JSON，请检查文件是否完整。');}
   dataset=openDataset(parsed);baseName=data.file.name.replace(/\.(geojson|json)$/i,'').replace(/[<>:"/\\|?*]/g,'_').slice(0,100)||'map';
   self.postMessage({type:'loaded',total:dataset.records.length,name:data.file.name});
  }else if(data.action==='split'){
   if(!dataset)throw new Error('请先读取题库。');assertCount(data.count,dataset.records.length);
   order=shuffledIndices(dataset.records.length,secureRandomInt(),(done,total)=>self.postMessage({type:'status',text:`正在随机打乱：${Math.round(done/total*100)}%`}));count=data.count;
   self.postMessage({type:'split',total:dataset.records.length,selected:count,remaining:dataset.records.length-count});
  }else if(data.action==='export'){
   if(!dataset||!order)throw new Error('请先随机筛选。');
   const selected=data.part==='selected';if(!selected&&data.part!=='remaining')throw new Error('导出类型无效。');
   const start=selected?0:count,end=selected?count:order.length;
   const blob=exportBlob(dataset,order,start,end,(done,total)=>{if(done%10000===0)self.postMessage({type:'status',text:`正在准备导出：${done.toLocaleString()} / ${total.toLocaleString()}`});});
   self.postMessage({type:'download',blob,name:`${baseName}-${selected?'selected':'remaining'}-${end-start}.json`,count:end-start,part:data.part});
  }
 }catch(error){self.postMessage({type:'error',action:data.action,text:error.message});}
};
