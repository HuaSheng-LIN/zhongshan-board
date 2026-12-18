// v1.59：勤務表同一天有多段時，採用內容最完整的那段（12/18 實例：第三段為空白）
const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'✔':'✘ 失敗')+' '+m);};
(async()=>{const b=await chromium.launch();const c=await b.newContext({timezoneId:'Asia/Taipei'});await c.route(/docs\.google\.com|script\.google\.com/,r=>r.abort());
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://127.0.0.1:8765/staging/');await p.waitForTimeout(2000);
 const r=await p.evaluate(()=>{
   const T=['08:00～09:00','09:00～10:00','10:00～11:00'];
   const blk=(date,full)=>{const rows=[[`${date}（五）  火警任務編組`,'','','','','','','','','中山分隊勤務表'],['車輛','任務','番號＋姓名','目前勤務','車輛','任務','番號＋姓名','目前勤務','','時段','值班','緊急救護','休息']];
     const g=[['11車','指揮官',full?'03 黃家浤':''],['','駕駛',full?'22 杜健榮':''],['91車','駕駛',full?'07 蔡孟樵':'']];
     T.forEach((t,i)=>{const a=g[i]||['','',''];rows.push([a[0],a[1],a[2],'','','','','','',t,full?'07 蔡孟樵':'',full?'09 溫柏勝\n26 陳耀申':'',full?'05 江耀軒':'']);});
     rows.push(['備註','測試']);rows.push(['確認',full?'依目前來源資料核對':'尚無有效來源，無法交叉核對。']);rows.push([]);return rows;};
   const make=order=>{const aoa=[].concat(...order.map(([d,f])=>blk(d,f)));const wb={SheetNames:['勤務表（2026-12）'],Sheets:{'勤務表（2026-12）':XLSX.utils.aoa_to_sheet(aoa)}};return parseSched(wb,XLSX);};
   const cnt=d=>d?d.slots.reduce((t,x)=>t+Object.values(x.cells).reduce((a,l)=>a+l.length,0),0):-1;
   const a=make([['2026-12-18',true],['2026-12-18',true],['2026-12-17',true],['2026-12-18',false]]);
   const b2=make([['2026-12-18',false],['2026-12-18',true]]);
   const c2=make([['2026-12-19',false]]);
   return {a:cnt(a['2026-12-18']),ag:a['2026-12-18'].groups.length,b:cnt(b2['2026-12-18']),c:cnt(c2['2026-12-19']),d17:cnt(a['2026-12-17'])};});
 console.log('  ',JSON.stringify(r));
 ok(r.a>0&&r.ag>0,'完整段在前、空白段在後 → 採用完整段（12/18 實例）');
 ok(r.b>0,'空白段在前、完整段在後 → 採用完整段');
 ok(r.c===0,'只有空白段時照常讀入（顯示空白）');
 ok(r.d17>0,'其他日期不受影響');
 ok(errs.length===0,'沒有程式錯誤'+(errs[0]?'：'+errs[0]:''));console.log(`test_dupday ✔${pass} ✘${fail}`);await b.close();})();
