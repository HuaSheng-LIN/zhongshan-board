// v1.62：輪休表姓名空白（新進人員、下個月底稿）時的處理。用法：node src/tests/test_names162.js（不用開瀏覽器）
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(require('path').join(__dirname,'..','src.html'),'utf8');
const grab=(start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a);if(a<0||b<0)throw Error('找不到 '+start);return src.slice(a,b);};
const code=grab('const ON_TAGS=','let parsedRot=null;')+grab('function parseRotation(','function openImport(')+grab('function fillRotNames(','function applySched(');
const XLSX=require(require('path').join(__dirname,'..','xlsx.full.min.js'));
const c={XLSX,S:{slots:[8],rot:{},sched:{}},console,Date};vm.createContext(c);
vm.runInContext('function dutyDate(d){const x=new Date(d);if(x.getHours()<8)x.setDate(x.getDate()-1);x.setHours(12,0,0,0);return x;}\n'+code+';this.T={parseRotation,fillRotNames};',c);
let pass=0,fail=0;const ok=(v,m)=>{v?pass++:fail++;console.log((v?'✔ ':'✘ ')+m)};
const wd=(y,m,d)=>'日一二三四五六'[new Date(y,m-1,d).getDay()];
function month(y,m,people){const n=new Date(y,m,0).getDate(),ds=[...Array(n)].map((_,i)=>i+1);
  return [[`${m}月`,'','日期','','',...ds.map(String)],['','','星期','','',...ds.map(d=>wd(y,m,d))],['職稱','番號','輪休班'],
    ['上班戰力','','總人數','','',...ds.map(()=>'9')],['','','白天','','',...ds.map(()=>'9')],
    ...people.map(([t,no,nm,cells])=>[t,String(no),nm,'','',...ds.map((d,i)=>cells?cells(d):'')]),
    ['實習生','','','','',...ds.map(d=>d>=18?'':'○')],['值宿人員','','','','',...ds.map(()=>'')]];}
const jan=month(2027,1,[['小隊長',2,'甲二'],['隊員',5,'甲五'],['隊員',8,'甲八',()=>'公'],['隊員',31,'',d=>d<21?'○':'']]);
const feb=month(2027,2,[['分隊長',1,'甲一',()=>'x'],['隊員',5,'',d=>d%2?'○':''],['隊員',8,'',d=>d%2?'':'○'],['隊員',27,'',d=>d===1?'○':'']]);
const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(jan),'1月');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(feb),'2月');
const buf=XLSX.write(wb,{type:'buffer',bookType:'xlsx'}),wb2=XLSX.read(buf,{type:'buffer'});
// 用 1/21 10:00 當今天
const RD=Date;c.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super('2027-01-21T10:00:00+08:00')}static now(){return new RD('2027-01-21T10:00:00+08:00').getTime()}};
const res=c.T.parseRotation(wb2,[2027]);
const on=k=>(res.days[k]?.on||[]).map(p=>p.no+':'+p.name).join(' ');
ok(!/31/.test(on('2027-1-20')),'1/20 新進 31 番還沒報到（○）不列');
ok(/31:31番/.test(on('2027-1-21')),'1/21 新進 31 番沒姓名：列成「31番」');
ok(res.days['2027-1-21'].names[31]==='31番','當天番號對照也有 31番');
ok(/5:甲五/.test(on('2027-2-2'))&&!/5:/.test(on('2027-2-1')),'2 月底稿姓名空白：5 番借用 1 月的姓名，照格子判斷上下班');
ok(/8:甲八/.test(on('2027-2-1')),'2 月 8 番姓名空白：借用 1 月姓名');
ok(/27:27番/.test(on('2027-2-2')),'2 月 27 番 1 月沒有：寫「27番」');ok(!/27/.test(on('2027-1-5')),'姓名和格子都空白的列不算人');
ok(!/undefined|:\s/.test(on('2027-2-1')+on('2027-1-21')),'沒有空白姓名或 undefined');
ok(!res.days['2027-1-21'].on.some(p=>p._p),'內部暫存欄位有清掉');
ok(res.roster.join()==='甲二,甲五,甲八,31番','名冊（1 月）：'+res.roster.join());
ok(res.days['2027-1-21'].on.filter(p=>!p.no).length===0,'實習生沒番號不列（照舊）');
// 勤務表補姓名
c.S.rot=JSON.parse(JSON.stringify(res.days));
c.S.sched={'2027-1-21':{slots:[{cells:{'值班':['31 乙三一'],'緊急救護':['05 甲五','02 甲二']}}]}};
c.T.fillRotNames();
const p31=c.S.rot['2027-1-21'].on.find(p=>p.no===31);
ok(p31.name==='乙三一'&&!p31.ph,'勤務表有「31 乙三一」：輪休表的 31番 補成姓名');
ok(c.S.rot['2027-1-21'].names[31]==='乙三一','番號對照一起補');
ok(c.S.rot['2027-1-22'].on.find(p=>p.no===31).name==='31番','沒有勤務表的日子維持 31番');
// 舊格式（每人都有姓名）結果不變
const wb3=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb3,XLSX.utils.aoa_to_sheet(month(2027,1,[['隊員',5,'甲五'],['隊員',6,'甲六',d=>d===3?'○':'']])),'1月');
const r3=c.T.parseRotation(XLSX.read(XLSX.write(wb3,{type:'buffer',bookType:'xlsx'}),{type:'buffer'}),[2027]);
ok((r3.days['2027-1-3'].on.map(p=>p.name).join())==='甲五'&&r3.days['2027-1-4'].on.length===2,'姓名都有的表：結果和以前一樣');
console.log(`\n${pass} 過、${fail} 失敗`);process.exit(fail?1:0);
