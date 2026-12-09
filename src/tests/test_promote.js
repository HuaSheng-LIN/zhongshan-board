// v1.58：駕駛找不到人時，由同車其他人員改當駕駛（12/9 實例：15 車駕駛被調去 11，23 張書瑜在瞄子手）
// 用法：在專案根目錄執行 python3 -m http.server 8765，再 node src/tests/test_promote.js
const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'✔':'✘ 失敗')+' '+m);};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1920,height:1080},timezoneId:'Asia/Taipei'});
 await c.route(/docs\.google\.com|script\.google\.com/,r=>r.abort());
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:8765/staging/');await p.waitForTimeout(2500);
 const run=(o)=>p.evaluate(o=>{const k=dutyKey(new Date());
   const P=o.on.map(([no,t,name])=>({no,t,name,tag:'',out:false}));S.rot[k]={n:P.filter(x=>x.t!=='役男').length,d:0,on:P,night:[],big:[],names:{}};
   const cols=['值班','緊急救護','外出勤務','二備救護','備勤','休息'];
   const slots=[];for(let h=0;h<24;h++){const cells={};cols.forEach(c=>cells[c]=[]);slots.push({s:h*60,e:(h+1)*60,label:`${String(h).padStart(2,'0')}:00–${String(h+1).padStart(2,'0')}:00`,cells});}
   const cur=slots[curSlot({slots},new Date())];Object.assign(cur.cells,o.cells);
   S.sched[k]={cols,slots,groups:o.groups.map(([g,rows])=>({g,rows:rows.map(([role,name])=>({role,name,names:splitPeople(name)}))})),memo:'',note:'',check:'',sheet:'測試'};
   S.qual=o.qual||null;S.vehicles.forEach(v=>{v.status='在隊';delete v.crewNames;});S.taskOv={};S.schedOv={};S.taskAuto=true;viewOff=0;setTab('task');renderTask();
   const a=autoTask(k,S.sched[k]);const g=n=>{const x=a.G.find(y=>y.g.startsWith(n));return x?x.rows.map(r=>r.role+':'+(r.names.filter(Boolean).join('、')||'—')).join('，'):'';};
   return {g11:g('11'),g15:g('15'),stand:a.stand15,ui15:[...document.querySelectorAll('#task .tg')].find(t=>t.querySelector('.gn').textContent.replace(/\s/g,'').startsWith('15')).classList.contains('tstand')};},o);
 // 12/9 18:00 實際勤務表：15 車駕駛 25 蔡長發 18 時起在 91 當班；23 張書瑜在 15 車瞄子手
 const on=[[4,'小隊長','莊智翔'],[5,'隊員','江耀軒'],[16,'隊員','周羿志'],[17,'隊員','曾柏豪'],[18,'隊員','金詮閎'],[21,'隊員','林華聖'],[22,'隊員','杜健榮'],[23,'隊員','張書瑜'],[24,'隊員','李柏霆'],[25,'隊員','蔡長發'],[26,'隊員','陳耀申'],[29,'役男','蔡朋家'],[30,'役男','吳少宇']];
 const cells={'值班':['30 吳少宇'],'緊急救護':['25 蔡長發','22 杜健榮'],'二備救護':['17 曾柏豪','23 張書瑜'],'備勤':['21 林華聖','24 李柏霆','26 陳耀申','05 江耀軒'],'休息':['04 莊智翔','16 周羿志','18 金詮閎']};
 const groups=[['11車',[['指揮官','04 莊智翔'],['駕駛','22 杜健榮'],['聯絡員','05 江耀軒'],['瞄子手（清潔2樓備勤室）','17 曾柏豪'],['瞄子手（清潔2樓備勤室）','21 林華聖']]],['15車',[['駕駛','25 蔡長發'],['瞄子手','23 張書瑜']]],
   ['86車',[['駕駛','24 李柏霆'],['瞄子手','26 陳耀申'],['瞄子手','']]],['91車',[['駕駛','16 周羿志'],['救護員','18 金詮閎']]],['值',[['火警值班','29 蔡朋家\n30 吳少宇']]]];
 const Q=[['莊智翔','2004-10'],['江耀軒','2017-11'],['周羿志','2009-10'],['曾柏豪','2020-10'],['金詮閎','2020-10'],['林華聖','2026-01'],['杜健榮','2018-01'],['張書瑜','2021-01'],['李柏霆','2024-10'],['蔡長發','2025-01'],['陳耀申','2026-01']];
 const qual={at:Date.now(),list:Q.map(([n,j])=>({n,j,x:false})).concat([{n:'蔡朋家',j:'',x:true},{n:'吳少宇',j:'',x:true}])};
 let r=await run({on,cells,groups,qual});console.log('  11：'+r.g11+'\n  15：'+r.g15+'\n  不出勤：'+r.stand);
 ok(/駕駛:張書瑜/.test(r.g15)&&!r.stand&&!r.ui15,'15 車駕駛（91 當班）找不到人補 → 同車 23 張書瑜改當駕駛，15 車照常出勤');
 ok(!/駕駛:—/.test(r.g11)&&!/莊智翔|杜健榮/.test(r.g11),'11 車照常補滿（休息的 04、91 當班的 22 不在 11 車）');
 // 15 車只剩役男 → 役男不會被改成駕駛，仍不出勤
 r=await run({on,cells,groups:[groups[0],['15車',[['駕駛','25 蔡長發'],['瞄子手','30 吳少宇']]],groups[2],groups[3],groups[4]],qual});
 console.log('  15（只剩役男）：'+r.g15+'｜不出勤：'+r.stand);ok(!/吳少宇/.test(r.g15),'役男不會被改成駕駛（15 車改由 86 車調人駕駛）');
 // 唯一幹部在 15 車瞄子手 → 不能改當駕駛
 r=await run({on:on.filter(x=>x[0]!==4).concat([[3,'小隊長','黃家浤']]),cells:{...cells,'休息':['16 周羿志','18 金詮閎']},groups:[groups[0],['15車',[['駕駛','25 蔡長發'],['瞄子手','03 黃家浤']]],groups[2],groups[3],groups[4]],qual});
 console.log('  15（只剩唯一幹部）：'+r.g15+'｜不出勤：'+r.stand);ok(!/駕駛:黃家浤/.test(r.g15),'唯一幹部不會被改成駕駛');
 ok(errs.length===0,'沒有程式錯誤'+(errs[0]?'：'+errs[0]:''));console.log(`test_promote ✔${pass} ✘${fail}`);await b.close();})();
