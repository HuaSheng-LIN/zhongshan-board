// v1.60：休息班人員不出現在即時任務編組，也不再另列「休息」欄
// 用法：在專案根目錄執行 python3 -m http.server 8765，再 node src/tests/test_rest160.js
const {chromium}=require('playwright');const BASE=process.env.BASE||'/staging/';
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'✔':'✘ 失敗')+' '+m);};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1920,height:1080},timezoneId:'Asia/Taipei'});
 await c.route(/docs\.google\.com|script\.google\.com/,r=>r.abort());
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:8765'+BASE);await p.waitForTimeout(2500);
 const run=o=>p.evaluate(o=>{const k=dutyKey(new Date());
   S.rot[k]={n:o.on.length,d:0,on:o.on.map(([no,t,name])=>({no,t,name,tag:'',out:false})),night:[],big:[],names:{}};
   const cols=['值班','緊急救護','外出勤務','二備救護','備勤','休息'];const slots=[];
   for(let h=0;h<24;h++){const cells={};cols.forEach(x=>cells[x]=[...(o.cells[x]||[])]);slots.push({s:h*60,e:(h+1)*60,label:String(h).padStart(2,'0')+':00',cells});}
   S.sched[k]={cols,slots,groups:o.groups.map(([g,rows])=>({g,rows:rows.map(([role,name])=>({role,name,names:splitPeople(name)}))})),memo:'',note:'',check:'',sheet:'測試'};
   S.qual=null;S.vehicles.forEach(v=>{v.status='在隊';delete v.crewNames;});S.taskOv={};S.taskOv[k]=o.ov||[];S.taskAuto=o.auto!==false;viewOff=0;setTab('task');renderTask();
   const a=autoTask(k,S.sched[k]);const all=a.G.flatMap(g=>g.rows.flatMap(x=>x.names.filter(Boolean).map(n=>g.g+':'+x.role+':'+n)));
   return {all,ui:document.getElementById('task').innerText,trest:document.querySelectorAll('#task .trest').length};},o);
 const on=[[4,'小隊長','莊智翔'],[5,'隊員','江耀軒'],[16,'隊員','周羿志'],[17,'隊員','曾柏豪'],[18,'隊員','金詮閎'],[21,'隊員','林華聖'],[22,'隊員','杜健榮'],[23,'隊員','張書瑜'],[24,'隊員','李柏霆'],[25,'隊員','蔡長發'],[26,'隊員','陳耀申'],[29,'役男','蔡朋家'],[30,'役男','吳少宇']];
 const cells={'值班':['30 吳少宇'],'緊急救護':['25 蔡長發','22 杜健榮'],'二備救護':['17 曾柏豪','23 張書瑜'],'備勤':['21 林華聖','24 李柏霆','26 陳耀申','05 江耀軒'],'休息':['04 莊智翔','16 周羿志','18 金詮閎']};
 const groups=[['11車',[['指揮官','04 莊智翔'],['駕駛','22 杜健榮'],['聯絡員','05 江耀軒'],['瞄子手','17 曾柏豪'],['瞄子手','21 林華聖']]],['15車',[['駕駛','16 周羿志'],['瞄子手','23 張書瑜']]],
   ['86車',[['駕駛','24 李柏霆'],['瞄子手','26 陳耀申'],['瞄子手','18 金詮閎']]],['91車',[['駕駛','16 周羿志'],['救護員','18 金詮閎']]],['值',[['火警值班','29 蔡朋家\n30 吳少宇']]]];
 const REST=/莊智翔|周羿志|金詮閎/;
 let r=await run({on,cells,groups});console.log('  '+r.all.join('，'));
 ok(!r.all.some(x=>REST.test(x)),'休息班（04、16、18）不出現在任何車組');
 ok(!REST.test(r.ui),'畫面上也看不到休息班人員');
 ok(r.trest===0&&!/休\s*息/.test(r.ui.replace(/休息班/g,'')),'不再顯示「休息」欄');
 ok(r.all.some(x=>/^11車:指揮官:/.test(x)),'11 車指揮官（04 休息）由其他人補上');
 // 火警值班（不自動補位的位置）有人休息 → 直接拿掉
 r=await run({on,cells:{...cells,'值班':['29 蔡朋家'],'休息':[...cells['休息'],'30 吳少宇']},groups});
 ok(r.all.some(x=>/^值:.*蔡朋家/.test(x))&&!r.all.some(x=>/吳少宇/.test(x)),'火警值班的休息班人員也不顯示（29 仍在）');
 // 關閉自動補位時也不顯示休息班
 r=await run({on,cells,groups,auto:false});ok(!r.all.some(x=>REST.test(x)),'關閉自動補位時，休息班人員也不顯示（位置留空）');
 // 值班台手動指定休息班人員 → 尊重手動指定
 r=await run({on,cells,groups,ov:[{g:'86車',from:'陳耀申',to:'莊智翔'}]});ok(r.all.some(x=>/^86車:.*莊智翔/.test(x)),'值班台手動指定的休息班人員照手動顯示');
 ok(errs.length===0,'沒有程式錯誤'+(errs[0]?'：'+errs[0]:''));console.log(`test_rest160 ✔${pass} ✘${fail}`);await b.close();})();
