const $=id=>document.getElementById(id);
let worker=null,loaded=false,hasSplit=false,busy=false,total=0,selected=0,remaining=0,version=0;
function controls(){
 $('filterFile').disabled=busy;$('filterLoad').disabled=busy||!$('filterFile').files.length;
 $('filterCount').disabled=busy||!loaded;$('filterSplit').disabled=busy||!loaded;
 $('filterSelected').disabled=busy||!hasSplit;$('filterRemaining').disabled=busy||!hasSplit;
 $('filterCancel').disabled=!busy;$('filterReset').disabled=busy||!worker;
}
function summary(){for(const [id,n]of [['filterTotal',total],['filterSelectedCount',selected],['filterRemainingCount',remaining]])$(id).textContent=n.toLocaleString();}
function reset(message){version++;worker?.terminate();worker=null;loaded=false;hasSplit=false;busy=false;total=selected=remaining=0;summary();$('filterStatus').textContent=message;controls();}
function load(){
 const file=$('filterFile').files[0];if(!file)return;
 reset('正在读取题库…');busy=true;controls();const token=version;
 try{
  worker=new Worker(new URL('./filter-worker.mjs',import.meta.url),{type:'module'});
  worker.onerror=()=>{if(token===version)reset('过滤器模块加载失败，请确认已上传三个 filter-*.mjs 文件，并通过网站地址打开页面。');};
  worker.onmessage=({data})=>{
   if(token!==version)return;
   if(data.type==='status'){$('filterStatus').textContent=data.text;return;}
   busy=false;
   if(data.type==='loaded'){loaded=true;total=data.total;hasSplit=false;selected=remaining=0;$('filterCount').max=total;$('filterCount').value=Math.min(10000,total);$('filterStatus').textContent=`已读取 ${data.name}：${total.toLocaleString()} 条。请输入要筛出的数量。`;}
   else if(data.type==='split'){hasSplit=true;selected=data.selected;remaining=data.remaining;$('filterStatus').textContent=`随机筛选完成：选中 ${selected.toLocaleString()} 条，剩余 ${remaining.toLocaleString()} 条。两次导出对应同一轮筛选。`;}
   else if(data.type==='download'){
    const url=URL.createObjectURL(data.blob),a=document.createElement('a');a.href=url;a.download=data.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    $('filterStatus').textContent=`已准备${data.part==='selected'?'选中':'剩余'}地点文件（${data.count.toLocaleString()} 条）。请在浏览器下载列表查看；当前筛选结果仍保留。`;
   }else if(data.type==='error'){if(data.action==='load')loaded=false;$('filterStatus').textContent='操作失败：'+data.text;}
   summary();controls();
  };
  worker.postMessage({action:'load',file});
 }catch(error){reset('过滤器启动失败：'+error.message);}
}
$('filterFile').onchange=()=>{reset('已选择文件，点击“读取题库”。');};
$('filterLoad').onclick=load;
$('filterSplit').onclick=()=>{
 const count=Number($('filterCount').value);
 if(!Number.isSafeInteger(count)||count<1||count>total){$('filterStatus').textContent=`请输入 1 到 ${total.toLocaleString()} 之间的整数。`;return;}
 if(hasSplit&&!confirm('再次筛选会替换本轮结果，并从原始完整题库重新抽取。需要保存当前结果时，请先导出两份文件。继续吗？'))return;
 hasSplit=false;selected=remaining=0;summary();busy=true;controls();$('filterStatus').textContent='正在随机筛选…';worker.postMessage({action:'split',count});
};
for(const [id,part]of [['filterSelected','selected'],['filterRemaining','remaining']])$(id).onclick=()=>{busy=true;controls();$('filterStatus').textContent='正在准备导出文件…';worker.postMessage({action:'export',part});};
$('filterCancel').onclick=()=>reset('已取消，请点击“读取题库”重新加载。');
$('filterReset').onclick=()=>reset('已清空过滤器结果；原始文件未修改。');
controls();summary();
