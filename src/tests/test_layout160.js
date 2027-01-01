// v1.60：新版面（標題列天氣、帶隊官移位、任務編組在上＋紅框、值班台分頁順序）
// 用法：在專案根目錄執行 python3 -m http.server 8765，再 node src/tests/test_layout160.js [截圖資料夾]
const {chromium}=require('playwright');const SHOT=process.argv[2];const BASE=process.env.BASE||'/staging/';
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'✔':'✘ 失敗')+' '+m);};
const WXS=(()=>{const d=new Date('2026-12-24T10:30:00+08:00'),L=[];const W=['多雲','陰短暫雨','多雲時陰','晴時多雲','晴','多雲','陰時多雲'];
  for(let i=-1;i<8;i++){const x=new Date(d.getTime()+i*864e5);L.push({d:x.toISOString().slice(0,10),wx:W[(i+7)%7],hi:20+i%3,lo:15-i%2,pop:i*10});}return L;})();
(async()=>{const b=await chromium.launch();
for(const mode of ['tv','desk']){const c=await b.newContext({viewport:{width:1920,height:1080},timezoneId:'Asia/Taipei'});
 await c.route(/docs\.google\.com|script\.google\.com/,r=>r.abort());
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date('2026-12-24T10:30:00+08:00'));
 await p.addInitScript(w=>localStorage.setItem('zhongshanDutyBoard.wx',JSON.stringify({at:new Date().toISOString(),town:'北區',days:w,warn:['低溫特報']})),WXS);
 await p.goto('http://127.0.0.1:8765'+BASE+(mode==='tv'?'?tv=1':''));await p.waitForTimeout(2500);
 // 看板會用伺服器時間校正時鐘，測試固定日期要改設看板自己的時間差
 await p.evaluate(()=>{CLOCK_OFF=new _Date('2026-12-24T10:30:00+08:00')-_Date.now()-tzFix();syncClock=async()=>{};lastDD=-1;tick();});
 await p.evaluate(()=>{const k=dutyKey(new Date());
  const on=[[4,'小隊長','莊智翔'],[5,'隊員','江耀軒'],[16,'隊員','周羿志'],[17,'隊員','曾柏豪'],[18,'隊員','金詮閎'],[21,'隊員','林華聖'],[22,'隊員','杜健榮'],[23,'隊員','張書瑜'],[24,'隊員','李柏霆'],[25,'隊員','蔡長發'],[26,'隊員','陳耀申'],[29,'役男','蔡朋家'],[30,'役男','吳少宇']];
  S.rot[k]={n:11,d:0,on:on.map(([no,t,name])=>({no,t,name,tag:'',out:false})),night:[],big:[],names:{}};
  const cols=['值班','緊急救護','外出勤務','二備救護','備勤','休息'];const cells={'值班':['30 吳少宇'],'緊急救護':['25 蔡長發','22 杜健榮'],'二備救護':['17 曾柏豪','23 張書瑜'],'備勤':['21 林華聖','24 李柏霆','26 陳耀申','05 江耀軒'],'休息':['04 莊智翔','16 周羿志','18 金詮閎']};
  const f=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':00';
  const slots=[[480,600],[600,720],[720,840],[840,960],[960,1080],[1080,1200],[1200,1320],[1320,1800],[1800,1920]].map(([s,e])=>{const cc={};cols.forEach(x=>cc[x]=[...(cells[x]||[])]);return {s,e,label:f(s)+'–'+f(e),cells:cc};});
  const G=[['11車',[['指揮官','04 莊智翔'],['駕駛','22 杜健榮'],['聯絡員','05 江耀軒'],['瞄子手（清潔2樓備勤室）','17 曾柏豪'],['瞄子手（清潔2樓備勤室）','21 林華聖']]],['15車',[['駕駛','25 蔡長發'],['瞄子手','23 張書瑜']]],['86車',[['駕駛','24 李柏霆'],['瞄子手','26 陳耀申'],['瞄子手','']]],['91車',[['駕駛','16 周羿志'],['救護員','18 金詮閎']]],['值',[['火警值班','29 蔡朋家\n30 吳少宇']]]];
  S.sched[k]={cols,slots,groups:G.map(([g,rows])=>({g,rows:rows.map(([role,name])=>({role,name,names:splitPeople(name)}))})),memo:'',note:'每日08~09時請瞄子手清潔2樓備勤室',check:'',sheet:'測試'};
  S.vehicles.forEach(v=>{v.status='在隊';delete v.crewNames;});S.taskOv={};S.taskAuto=true;viewOff=0;renderAll();renderDuty();renderTask();});
 await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const $=s=>document.querySelector(s),vis=e=>!!e&&getComputedStyle(e).display!=='none'&&!e.hidden&&e.offsetParent!==null;
   return {days:document.querySelectorAll('#wxDays .day').length,today:($('#wxDays .day.t .n')||{}).textContent,warn:vis($('#wxWarn'))?$('#wxWarn').textContent:'',
   date:$('#dY').textContent+$('#dMD').textContent+$('#dW').textContent,b1:$('#brand .b1').textContent,unit:$('#unit').textContent,
   leaderInHead:!!$('#pHead .leader'),appSubInHead:!!$('#pHead #appSub'),appSub:$('#appSub').textContent,
   first:($('.rgt').firstElementChild||{}).id,tabs:[...document.querySelectorAll('#pDuty .tabs button')].filter(vis).map(x=>x.id),
   autoTv:vis($('#autoTv')),autoN:vis($('#autoN')),taskOn:$('#pDuty').classList.contains('taskOn'),tab:S.tab,
   hdrOver:$('header').scrollWidth>$('header').clientWidth+1};});
 console.log(mode,JSON.stringify(r));
 ok(r.days===7&&r.today==='今天','['+mode+'] 七日天氣卡（今天起 7 天）');
 ok(/低溫特報/.test(r.warn),'['+mode+'] 天氣特報紅標');
 ok(r.date==='民國115年12月24日星期四','['+mode+'] 標題列日期：'+r.date);
 ok(r.b1==='新竹市消防局第一大隊'&&r.unit==='中山分隊','['+mode+'] 兩行單位名稱');
 ok(r.leaderInHead&&r.appSubInHead&&/v1\.\d+/.test(r.appSub),'['+mode+'] 帶隊官、版本號移到今日上班人員');
 ok(!r.hdrOver,'['+mode+'] 標題列沒有擠出畫面');
 if(mode==='tv'){ok(r.first==='pTab','[tv] 即時任務編組在上、今日勤務表在下');ok(r.autoTv&&!r.autoN,'[tv] 標題後面顯示（已由系統自動補位）');}
 else{ok(r.tabs.join()==='tabTask,tabDuty,tabNotes','[desk] 分頁順序：即時任務編組、今日勤務表、交接事項');ok(r.tab==='task'&&r.taskOn&&r.autoN,'[desk] 預設開在即時任務編組，紅框與補位提示');
   await p.evaluate(()=>setTab('duty'));const off=await p.evaluate(()=>!document.getElementById('pDuty').classList.contains('taskOn'));ok(off,'[desk] 切到勤務表時不套紅框');await p.evaluate(()=>setTab('task'));
   await p.evaluate(()=>{S.taskAuto=false;renderTask();});const hid=await p.evaluate(()=>getComputedStyle(document.getElementById('autoN')).display==='none');ok(hid,'[desk] 關閉自動補位時不顯示補位提示');await p.evaluate(()=>{S.taskAuto=true;renderTask();});}
 await p.evaluate(()=>{localStorage.removeItem('zhongshanDutyBoard.wx');WXD=null;renderWx();});
 const nd=await p.evaluate(()=>document.getElementById('wx').classList.contains('nodays')&&document.getElementById('wxWarn').hidden&&!!document.getElementById('dMD').textContent);
 ok(nd,'['+mode+'] 沒有天氣資料時只顯示日期');
 if(SHOT){await p.evaluate(w=>{WXD={at:new Date().toISOString(),days:w,warn:['低溫特報']};renderWx();},WXS);await p.waitForTimeout(300);await p.screenshot({path:SHOT+'/v160_'+mode+'.png'});}
 ok(errs.length===0,'['+mode+'] 沒有程式錯誤'+(errs[0]?'：'+errs[0]:''));await c.close();}
console.log(`test_layout160 ✔${pass} ✘${fail}`);await b.close();})();
