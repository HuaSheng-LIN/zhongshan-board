// v1.61：輪休預定表每年一份檔案，跨年時依月份讀對應年度的檔案
// 用法：在專案根目錄執行 python3 -m http.server 8765，再 node src/tests/test_year161.js
const {chromium}=require('playwright');const XLSX=require('../xlsx.full.min.js');const BASE=process.env.BASE||'/staging/';
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'✔':'✘ 失敗')+' '+m);};
const ID115='12Elx8VPPKIexvkFN0-gNPH8C8vuJ0wezQHTeJfbQqSo',ID116='1tTbmALpeeZUa6frlaS0ZuZJFs2pBv6DSbw3ZbVx2u_c';
// 做一張「○月」工作表：people=[[職稱,番號,姓名]]，全部人每天上班
function month(y,m,people){const n=new Date(y,m,0).getDate(),ds=[...Array(n)].map((_,i)=>i+1);
  const rows=[[`${m}月`,'','日期','','',...ds.map(String)],['','','星期','','',...ds.map(d=>'日一二三四五六'[new Date(y,m-1,d).getDay()])],
    ['職稱','番號','輪休班','',''],['上班戰力','','總人數','','',...ds.map(()=>String(people.length))],['','','白天','','',...ds.map(()=>String(people.length))],
    ...people.map(([t,no,nm])=>[t,String(no),nm,'','',...ds.map(()=>'')]),['值宿','','','','',...ds.map(()=>'')]];
  return XLSX.utils.aoa_to_sheet(rows);}
function book(tabs){const wb=XLSX.utils.book_new();tabs.forEach(([name,ws])=>XLSX.utils.book_append_sheet(wb,ws,name));return Buffer.from(XLSX.write(wb,{type:'buffer',bookType:'xlsx'}));}
const P115=[['分隊長',1,'舊年甲'],['隊員',16,'舊年乙']],P116=[['分隊長',1,'新年甲'],['隊員',16,'新年乙'],['隊員',17,'新年丙']];
// 115 檔案也有一張「1月」（115年1月），不可被當成 116年1月
const B115=book([['12月',month(2026,12,P115)],['1月',month(2026,1,P115)],['11月',month(2026,11,P115)]]);
const B116=book([['1月',month(2027,1,P116)],['2月',month(2027,2,P116)]]);
async function at(b,iso,share116=true){const c=await b.newContext({viewport:{width:1920,height:1080},timezoneId:'Asia/Taipei'});const got=[];
  await c.route(/script\.google\.com/,r=>r.abort());
  await c.route(/docs\.google\.com/,r=>{const u=r.request().url();got.push(u.includes(ID116)?116:u.includes(ID115)?115:0);
    if(/export\?format=xlsx/.test(u)&&u.includes(ID115))return r.fulfill({status:200,body:B115,contentType:'application/octet-stream'});
    if(/export\?format=xlsx/.test(u)&&u.includes(ID116)&&share116)return r.fulfill({status:200,body:B116,contentType:'application/octet-stream'});
    return r.abort();});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8765'+BASE);await p.waitForTimeout(1500);got.length=0;
  const r=await p.evaluate(async t=>{CLOCK_OFF=t-_Date.now()-tzFix();S.rot={};S.sheetUrl='https://docs.google.com/spreadsheets/d/12Elx8VPPKIexvkFN0-gNPH8C8vuJ0wezQHTeJfbQqSo/edit';syncing=false;await syncOnline(true);
    const nm=k=>(S.rot[k]?.on||[]).map(x=>x.name).join('');
    return {jan1:nm('2027-1-1'),dec31:nm('2026-12-31'),jan1old:nm('2026-1-1'),feb:nm('2027-2-1'),roster:S.roster.join(''),err:syncErr,file:S.rotFile,
      list:document.getElementById('onlist').innerText};},new Date(iso).getTime());
  await c.close();return {...r,got,errs};}
(async()=>{const b=await chromium.launch();
 let r=await at(b,'2027-01-01T10:05:00+08:00');console.log('  1/1：',JSON.stringify({jan1:r.jan1,dec31:r.dec31,roster:r.roster,file:r.file,err:r.err}));
 ok(r.jan1==='新年甲新年乙新年丙','116/1/1 讀到 116 年檔案的人員');
 ok(r.dec31==='舊年甲舊年乙','115/12/31 仍由 115 年檔案提供（前一天、跨夜可看）');
 ok(!/新年/.test(r.jan1old),'115 年檔案裡的「1月」沒有被當成 116 年 1 月');
 ok(r.roster==='新年甲新年乙新年丙','名冊以本年度（116 年 1 月）為準');
 ok(r.got.includes(115)&&r.got.includes(116),'兩個年度的檔案都有讀');
 ok(/新年甲/.test(r.list),'今日上班人員畫面顯示新年度人員');
 ok(!/輪休表/.test(r.err||''),'輪休表沒有同步錯誤'+(/輪休表/.test(r.err||'')?'：'+r.err:''));
 r=await at(b,'2026-12-20T10:00:00+08:00');
 ok(r.dec31==='舊年甲舊年乙'&&r.jan1==='新年甲新年乙新年丙','12 月時：本月讀 115 年檔案、下個月（1 月）讀 116 年檔案');
 ok(r.roster==='舊年甲舊年乙','12 月時名冊仍是 115 年 12 月');
 r=await at(b,'2027-03-10T10:00:00+08:00');ok(!r.got.includes(115),'3 月時不再讀 115 年檔案');
 r=await at(b,'2027-01-01T10:05:00+08:00',false);console.log('  116 未開放：',r.err);
 ok(/116/.test(r.err||''),'116 年檔案讀不到時，錯誤訊息會指出是 116 年的檔案');
 ok(r.errs.length===0,'沒有程式錯誤'+(r.errs[0]?'：'+r.errs[0]:''));
 console.log(`test_year161 ✔${pass} ✘${fail}`);await b.close();})();
