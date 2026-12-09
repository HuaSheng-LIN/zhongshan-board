// 基本檢查：值班台、電視、手機版開啟無程式錯誤，版本號正確
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
 for(const [name,url,vp] of [['值班台','/staging/',{width:1920,height:1080}],['電視','/staging/?tv=1',{width:1920,height:1080}],['手機','/staging/m/',{width:390,height:844}]]){
   const c=await b.newContext({viewport:vp,timezoneId:'Asia/Taipei'});await c.route(/docs\.google\.com|script\.google\.com/,r=>r.abort());
   const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://127.0.0.1:8765'+url);await p.waitForTimeout(2500);
   const v=await p.evaluate(()=>APP_VER);console.log((errs.length?'✘ 失敗':'✔')+` ${name} 開啟正常（${v}）`+(errs[0]?'：'+errs[0]:''));if(errs.length)bad++;await c.close();}
 console.log(bad?'有錯誤':'全部正常');await b.close();})();
