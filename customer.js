"use strict";
const params=new URLSearchParams(location.search);
const PUBLIC_ID=params.get('q')||'';
const EXEC_URL=globalThis.SAKE_DIAGNOSIS_EXEC_URL||'';
let BOOT={ok:false,error:'SERVER'}, D=null, loading=true;
const T={
ja:{title:'あなたにおすすめの日本酒・お酒を診断します',lead:'いくつかの質問に答えると、このお店で今ご案内できる商品からおすすめを表示します。',privacy:'お名前・連絡先などの個人情報は入力・保存しません。回答と結果のみを記録します。',safetyTitle:'はじめにご確認ください',safety:'20歳未満の飲酒は法律で禁止されています。運転する方は飲酒しないでください。',age:'20歳以上です',driving:'飲酒後に車・自転車などを運転する予定はありません',safetyMissing:'20歳以上・運転予定なしの両方を確認してください。',start:'診断をはじめる',next:'次へ',back:'戻る',submit:'結果を見る',q:'質問',of:'/',saving:'結果を保存しています…',saved:'保存しました',receipt:'受付番号',resultTitle:'あなたへのおすすめ',again:'もう一度診断する',retry:'もう一度送信する',reload:'最初からやり直す',reason:'おすすめの理由',pairing:'料理との相性',alc:'アルコール',note:'おすすめは回答と商品情報に基づく参考です。飲酒や購入を勧めるものではありません。',none:'条件に合う根拠のある商品が見つかりませんでした。お店のスタッフにご相談ください。',resend:'前回の送信を確認しています…',offline:'通信できませんでした。電波の良い場所で「もう一度送信する」を押してください（二重に記録されません）。',translated:'この診断の質問は日本語・韓国語のみ翻訳されています。',test:'テスト診断（実績の集計には含まれません）',testNeedLogin:'テスト診断には管理画面でのログインが必要です。',err:{QR_INVALID:'このQRコードは現在ご利用いただけません。お店のスタッフにお声がけください。',NO_PRODUCTS:'ただいまご案内できる商品がありません。お店のスタッフにお声がけください。',CONFIG_CHANGED:'診断内容が更新されました。お手数ですが最初からやり直してください。',RATE_LIMIT:'アクセスが集中しています。少し時間をおいてお試しください。',BUSY:'混み合っています。もう一度送信してください（二重に記録されません）。',SAFETY_REQUIRED:'20歳以上・運転予定なしの確認が必要です。',V2_MIGRATION_REQUIRED:'ただいま準備中です。お店のスタッフにお声がけください。',INPUT:'回答を確認してください。',REQUEST_CONFLICT:'送信内容を確認できませんでした。最初からやり直してください。',SERVER:'エラーが発生しました。お店のスタッフにお声がけください。'}},
ko:{title:'나에게 맞는 사케·술을 진단합니다',lead:'몇 가지 질문에 답하면 이 가게에서 지금 안내 가능한 상품 중 추천을 보여 드립니다.',privacy:'이름·연락처 등 개인정보는 입력·저장하지 않습니다. 응답과 결과만 기록합니다.',safetyTitle:'먼저 확인해 주세요',safety:'20세 미만 음주는 금지됩니다. 운전 예정인 경우 음주하지 마세요.',age:'20세 이상입니다',driving:'음주 후 자동차·자전거 등을 운전할 예정이 없습니다',safetyMissing:'20세 이상·운전 예정 없음에 모두 확인해주세요.',start:'진단 시작',next:'다음',back:'이전',submit:'결과 보기',q:'질문',of:'/',saving:'결과를 저장하고 있습니다…',saved:'저장되었습니다',receipt:'접수 번호',resultTitle:'당신을 위한 추천',again:'다시 진단하기',retry:'다시 보내기',reload:'처음부터 다시',reason:'추천 이유',pairing:'요리와의 궁합',alc:'알코올',note:'추천은 응답과 상품 정보에 기반한 참고입니다. 음주나 구매를 권하는 것이 아닙니다.',none:'조건에 맞는 근거가 있는 상품을 찾지 못했습니다. 가게 직원에게 문의해 주세요.',resend:'이전 전송을 확인하고 있습니다…',offline:'통신하지 못했습니다. 전파가 좋은 곳에서 다시 보내기를 눌러 주세요(중복 기록되지 않습니다).',translated:'이 진단의 질문은 일본어·한국어만 번역되어 있습니다.',test:'테스트 진단(실적 집계에 포함되지 않음)',testNeedLogin:'테스트 진단은 관리 화면 로그인이 필요합니다.',err:{QR_INVALID:'이 QR 코드는 현재 이용할 수 없습니다. 가게 직원에게 문의해 주세요.',NO_PRODUCTS:'지금 안내 가능한 상품이 없습니다. 가게 직원에게 문의해 주세요.',CONFIG_CHANGED:'진단 내용이 갱신되었습니다. 처음부터 다시 해 주세요.',RATE_LIMIT:'접속이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.',BUSY:'혼잡합니다. 다시 보내 주세요(중복 기록되지 않습니다).',SAFETY_REQUIRED:'20세 이상·운전 예정 없음 확인이 필요합니다.',V2_MIGRATION_REQUIRED:'준비 중입니다. 가게 직원에게 문의해 주세요.',INPUT:'응답을 확인해 주세요.',REQUEST_CONFLICT:'전송 내용을 확인하지 못했습니다. 처음부터 다시 해 주세요.',SERVER:'오류가 발생했습니다. 가게 직원에게 문의해 주세요.'}},
en:{title:'Find a sake or drink that suits you',lead:'Answer a few questions to see recommendations from what this shop can serve right now.',privacy:'No name or contact details are collected. Only your answers and the result are recorded.',safetyTitle:'Before you start',safety:'Drinking under 20 is prohibited. Do not drink if you will drive.',age:'I am 20 or older',driving:'I will not drive a car, bicycle or other vehicle after drinking',safetyMissing:'Confirm both age 20+ and no driving plans.',start:'Start',next:'Next',back:'Back',submit:'See results',q:'Question',of:'/',saving:'Saving your result…',saved:'Saved',receipt:'Reference',resultTitle:'Recommended for you',again:'Start again',retry:'Send again',reload:'Start over',reason:'Why we recommend it',pairing:'Food pairing',alc:'ABV',note:'Recommendations are a guide based on your answers and product information. They do not encourage drinking or purchase.',none:'No product with matching evidence was found. Please ask the staff.',resend:'Checking your previous submission…',offline:'Could not connect. Move to a better signal and press "Send again" (it will not be recorded twice).',translated:'Questions for this survey are available in Japanese and Korean only.',test:'Test diagnosis (not counted in statistics)',testNeedLogin:'A test diagnosis requires signing in to the console.',err:{QR_INVALID:'This QR code is not available now. Please ask the staff.',NO_PRODUCTS:'No products are available right now. Please ask the staff.',CONFIG_CHANGED:'The questions were updated. Please start over.',RATE_LIMIT:'Too many requests. Please try again shortly.',BUSY:'Busy. Please send again (it will not be recorded twice).',SAFETY_REQUIRED:'Please confirm age 20+ and no driving.',V2_MIGRATION_REQUIRED:'Preparing. Please ask the staff.',INPUT:'Please check your answers.',REQUEST_CONFLICT:'Could not confirm the submission. Please start over.',SERVER:'An error occurred. Please ask the staff.'}},
zh:{title:'为您推荐合适的日本酒',lead:'回答几个问题，即可从本店当前可提供的商品中查看推荐。',privacy:'不收集姓名、联系方式等个人信息，仅记录回答与结果。',safetyTitle:'开始前请确认',safety:'未满20岁禁止饮酒。计划驾驶者请勿饮酒。',age:'我已年满20岁',driving:'饮酒后不驾驶汽车、自行车等车辆',safetyMissing:'请确认已满20岁且没有驾驶计划。',start:'开始',next:'下一题',back:'上一题',submit:'查看结果',q:'问题',of:'/',saving:'正在保存结果…',saved:'已保存',receipt:'受理编号',resultTitle:'为您推荐',again:'再测一次',retry:'重新发送',reload:'重新开始',reason:'推荐理由',pairing:'配餐',alc:'酒精度',note:'推荐仅为根据回答和商品信息的参考，并非劝酒或劝购。',none:'未找到有依据的匹配商品，请咨询店员。',resend:'正在确认上次的发送…',offline:'无法连接。请在信号良好处点击“重新发送”（不会重复记录）。',translated:'本问卷的问题仅提供日语和韩语版本。',test:'测试诊断（不计入统计）',testNeedLogin:'测试诊断需要先登录管理页面。',err:{QR_INVALID:'此二维码目前不可用，请咨询店员。',NO_PRODUCTS:'目前没有可推荐的商品，请咨询店员。',CONFIG_CHANGED:'问卷已更新，请重新开始。',RATE_LIMIT:'访问集中，请稍后再试。',BUSY:'繁忙，请重新发送（不会重复记录）。',SAFETY_REQUIRED:'需要确认已满20岁且不驾驶。',V2_MIGRATION_REQUIRED:'准备中，请咨询店员。',INPUT:'请确认回答。',REQUEST_CONFLICT:'无法确认发送内容，请重新开始。',SERVER:'发生错误，请咨询店员。'}}};
const store=(()=>{try{localStorage.setItem('sake.p','1');localStorage.removeItem('sake.p');return localStorage;}catch(e){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}})();
const KEY='sake.v2.customer.'+PUBLIC_ID;
const S={lang:(()=>{const s=store.getItem('sake.v2.lang');if(s&&T[s])return s;const n=(navigator.language||'ja').slice(0,2);return T[n]?n:'ja';})(),view:'intro',index:0,answers:{},safety:{age20:false,no_driving:false},pending:null,result:null,error:null,sending:false};
const t=k=>(T[S.lang]||T.ja)[k]??T.ja[k];const errText=c=>(t('err')[c]||t('err').SERVER);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const txt=o=>o?(o[S.lang]||o.ja||''):'';
function uuid(){if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
function persist(){try{store.setItem(KEY,JSON.stringify({pending:S.pending,result:S.result,at:Date.now()}));}catch(e){}}
function confirmed(safety){return safety?.age20===true&&safety.no_driving===true;}
function validForm(data){
 return data?.public_id===PUBLIC_ID&&typeof data.form_version==='string'&&data.survey&&
  Array.isArray(data.translated)&&Array.isArray(data.questions)&&data.questions.length>0&&
  data.questions.every(q=>typeof q?.id==='string'&&Array.isArray(q.options)&&q.options.length>0&&
   q.options.every(o=>typeof o?.id==='string'||Number.isInteger(o?.id)));
}
function saved(data){
 return data?.saved===true&&data.is_test!==true&&typeof data.receipt==='string'&&data.receipt.length>0&&
  Array.isArray(data.recommendations)&&data.recommendations.every(r=>r&&typeof r==='object'&&(!r.pairings||Array.isArray(r.pairings)));
}
function restore(){try{const v=JSON.parse(store.getItem(KEY)||'null');if(!v||Date.now()-v.at>6*3600000)return;if(!v.pending?.p?.preview_token&&confirmed(v.pending?.p?.safety)&&v.pending.p.public_id===PUBLIC_ID&&v.pending.p.form_version===D.form_version){S.pending=v.pending;S.view='sending';}else if(saved(v.result)){S.result=v.result;S.view='result';}}catch(e){}}
function call(action,p){const ctl=window.AbortController?new AbortController():null,timer=setTimeout(()=>ctl&&ctl.abort(),25000);
 return fetch(EXEC_URL,{method:'POST',credentials:'omit',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({channel:'public',action,p}),signal:ctl&&ctl.signal}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).finally(()=>clearTimeout(timer));}
async function send(){
 if(S.sending)return;S.sending=true;S.error=null;render();
 for(let attempt=0;attempt<3;attempt++){
  try{const r=await call('diagnose',S.pending.p);
   if(r?.ok===true&&saved(r.data)){S.result=r.data;S.pending=null;S.view='result';S.sending=false;persist();render();window.scrollTo(0,0);return;}
   const code=r&&r.error||'SERVER';if(code==='BUSY'&&attempt<2){await new Promise(z=>setTimeout(z,1500*(attempt+1)));continue;}
   S.error={code,trace:r&&r.trace_id};if(['CONFIG_CHANGED','REQUEST_CONFLICT','QR_INVALID','NO_PRODUCTS','SAFETY_REQUIRED'].includes(code)){S.pending=null;persist();}break;
  }catch(e){if(attempt<2){await new Promise(z=>setTimeout(z,1500*(attempt+1)));continue;}S.error={code:'NETWORK'};}
 }
 S.sending=false;render();
}
function header(){document.documentElement.lang=S.lang==='zh'?'zh-CN':S.lang;document.getElementById('lang').value=S.lang;document.getElementById('shop').textContent=D?D.business_name:'';}
function render(){
 header();const app=document.getElementById('app');
 if(loading){const labels={ja:'読み込み中…',ko:'불러오는 중…',en:'Loading…',zh:'正在加载…'};app.innerHTML=`<p class="status wait">${esc(labels[S.lang]||labels.ja)}</p>`;return;}
 if(!D){app.innerHTML=`<div class="card"><h1>SHIMANAMI SAKE</h1><p>${esc(BOOT.error==='NETWORK'?t('offline'):errText(BOOT.error))}</p>${BOOT.trace_id?`<p class="muted">ID: ${esc(BOOT.trace_id)}</p>`:''}${BOOT.error==='NETWORK'?`<button class="primary" data-a="reload">${esc(t('reload'))}</button>`:''}</div>`;return;}
 const trans=D.translated.includes(S.lang)?'':`<p class="muted">${esc(t('translated'))}</p>`;
 if(S.view==='intro'){
  const blocked=D.unavailable==='NO_PRODUCTS';
  app.innerHTML=`<h1>${esc(t('title'))}</h1><p>${esc(t('lead'))}</p>${D.survey.name?`<p class="muted">${esc(D.survey.name)}</p>`:''}${trans}
  <div class="card safety"><h2>${esc(t('safetyTitle'))}</h2><p><strong>${esc(t('safety'))}</strong></p>
  <label class="check"><input type="checkbox" id="age" ${S.safety.age20?'checked':''}><span>${esc(t('age'))}</span></label>
  <label class="check"><input type="checkbox" id="drive" ${S.safety.no_driving?'checked':''}><span>${esc(t('driving'))}</span></label></div>
  <p class="muted">${esc(t('privacy'))}</p>${blocked?`<p class="status err">${esc(errText('NO_PRODUCTS'))}</p>`:''}
  <button class="primary" data-a="start" ${blocked||!confirmed(S.safety)?'disabled':''}>${esc(t('start'))}</button>
  <p id="safety-hint" class="muted" ${confirmed(S.safety)?'hidden':''}>${esc(t('safetyMissing'))}</p>`;return;}
 if(S.view==='question'){
  const q=D.questions[S.index],chosen=S.answers[q.id],n=D.questions.length,last=S.index===n-1;
  app.innerHTML=`<div class="progress" aria-hidden="true"><i style="width:${Math.round((S.index+1)/n*100)}%"></i></div><p class="muted">${esc(t('q'))} ${S.index+1} ${esc(t('of'))} ${n}</p>
  <h2>${esc(txt(q.text))}</h2>${q.options.map(o=>`<button class="option ${chosen===o.id?'on':''}" data-a="pick" data-v='${esc(JSON.stringify(o.id))}' aria-pressed="${chosen===o.id}">${esc(txt(o.text))}</button>`).join('')}
  <div class="row"><button data-a="back">${esc(t('back'))}</button><button class="primary" data-a="${last?'submit':'next'}" ${chosen===undefined?'disabled':''}>${esc(last?t('submit'):t('next'))}</button></div>`;return;}
 if(S.view==='sending'){
  const err=S.error;app.innerHTML=`<div class="card">${S.sending?`<p class="status wait"><span class="spinner"></span>${esc(S.pending&&S.pending.resumed?t('resend'):t('saving'))}</p>`:''}
  ${err?`<p class="status err">${esc(err.code==='NETWORK'?t('offline'):errText(err.code))}${err.trace?' (ID: '+esc(err.trace)+')':''}</p>`:''}
  ${!S.sending&&S.pending?`<button class="primary" data-a="retry">${esc(t('retry'))}</button>`:''}${!S.sending&&(!S.pending||err)?`<div class="row"><button data-a="reload">${esc(t('reload'))}</button></div>`:''}</div>`;return;}
 if(S.view==='result'){
  const r=S.result;app.innerHTML=`${r.is_test?`<p class="test">${esc(t('test'))}</p>`:''}<h1>${esc(t('resultTitle'))}</h1><p class="status ok">✓ ${esc(t('saved'))} ・ ${esc(t('receipt'))} ${esc(r.receipt)}</p>
  ${r.recommendations.length?r.recommendations.map(p=>`<div class="card"><div class="rank">#${esc(p.rank)}</div><div class="name">${esc(p.name)}</div><div class="meta">${esc([p.category,p.manufacturer,p.alcohol_percentage!=null&&p.alcohol_percentage!==''?t('alc')+' '+p.alcohol_percentage+'%':''].filter(Boolean).join(' ・ '))}</div>
  ${p.reason?`<div class="reason"><b>${esc(t('reason'))}</b><br>${esc(p.reason)}</div>`:''}${p.description?`<p>${esc(p.description)}</p>`:''}${p.pairings&&p.pairings.length?`<p class="muted">${esc(t('pairing'))}</p>${p.pairings.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}`:''}</div>`).join(''):`<div class="card"><p>${esc(t('none'))}</p></div>`}
  <p class="muted">${esc(t('note'))}</p><p class="muted"><strong>${esc(t('safety'))}</strong></p><button data-a="again">${esc(t('again'))}</button>`;return;}
}
document.getElementById('app').addEventListener('change',e=>{
 if(e.target.id==='age')S.safety.age20=e.target.checked;
 if(e.target.id==='drive')S.safety.no_driving=e.target.checked;
 const start=document.querySelector('button[data-a="start"]');
 if(start)start.disabled=D.unavailable==='NO_PRODUCTS'||!confirmed(S.safety);
 const hint=document.getElementById('safety-hint');
 if(hint)hint.hidden=confirmed(S.safety);
});
document.getElementById('lang').addEventListener('change',e=>{S.lang=e.target.value;try{store.setItem('sake.v2.lang',S.lang);}catch(x){}render();});
document.getElementById('app').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
 if(a==='start'){if(!confirmed(S.safety))return;S.view='question';S.index=0;render();window.scrollTo(0,0);}
 else if(a==='pick'){S.answers[D.questions[S.index].id]=JSON.parse(b.dataset.v);render();}
 else if(a==='next'){S.index++;render();window.scrollTo(0,0);}
 else if(a==='back'){if(S.index===0)S.view='intro';else S.index--;render();}
 else if(a==='submit'){const p={public_id:PUBLIC_ID,request_id:uuid(),answers:{...S.answers},language:S.lang,safety:{...S.safety},form_version:D.form_version};S.pending={p};S.view='sending';persist();send();}
 else if(a==='retry'){send();}
 else if(a==='reload'){location.reload();}
 else if(a==='again'){try{store.removeItem(KEY);}catch(x){}S.answers={};S.safety={age20:false,no_driving:false};S.result=null;S.index=0;S.view='intro';render();window.scrollTo(0,0);}
});
async function boot(){
 render();
 try{
  if(!/^[A-Za-z0-9_-]{8,40}$/.test(PUBLIC_ID)||params.get('preview')==='1') BOOT={ok:false,error:'QR_INVALID'};
  else if(!/^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/|macros\/)s\/[A-Za-z0-9_-]+\/exec$/.test(EXEC_URL)) BOOT={ok:false,error:'SERVER'};
  else {
   BOOT=await call('start',{public_id:PUBLIC_ID});
   if(BOOT?.ok===true&&validForm(BOOT.data)) D=BOOT.data;
   else if(BOOT?.ok!==false||typeof BOOT.error!=='string') BOOT={ok:false,error:'SERVER'};
  }
 }catch(e){BOOT={ok:false,error:'NETWORK'};}
 loading=false;
 if(D){restore();if(S.pending)S.pending.resumed=true;}
 render();
 if(S.pending)send();
}
boot();
