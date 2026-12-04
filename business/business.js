'use strict';

const EXEC_URL = globalThis.SAKE_DIAGNOSIS_EXEC_URL || '';
const NAV_B = [
  ['home', 'ホーム'], ['stock', '販売状態'], ['qr', 'QRコード'],
  ['stats', '回答・推薦の統計'], ['responses', '回答一覧'], ['manual', '使い方'],
];
const ERR = {
  AUTH: 'ログインの有効期限が切れました。もう一度ログインしてください。',
  FORBIDDEN: '事業者用のアカウントと操作権限を確認してください。',
  USER_NOT_FOUND: 'ログインIDまたはパスワードを確認してください。',
  WRONG_PASSWORD: 'ログインIDまたはパスワードを確認してください。',
  LOGIN_LOCKED: 'ログイン失敗が続いたため、一時的にロックされています。',
  USER_INACTIVE: 'アカウントが無効です。会社の担当者に連絡してください。',
  PASSWORD_RESET_REQUIRED: '会社の担当者にパスワードの再設定を依頼してください。',
  INVALID_BUSINESS: '事業者が無効です。会社の担当者に連絡してください。',
  INPUT: '入力を確認してください。',
  BUSY: '混雑しています。時間をおいてもう一度お試しください。',
  V2_MIGRATION_REQUIRED: '事業者画面は準備中です。会社の担当者に連絡してください。',
  CONNECTION: '会社の事業者サービスに接続できません。',
  SERVER: '処理を確認できませんでした。会社の担当者に連絡してください。',
};
const S = {view: 'connecting', token: '', expiry: 0, data: {}, message: null};
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));
const fmt = value => {
  const date = new Date(value);
  return !value || Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('ja-JP', {timeZone: 'Asia/Tokyo'});
};
const pill = status => `<span class="pill ${esc(status)}">${esc(status)}</span>`;

function fail(code) {
  const error = new Error(ERR[code] || ERR.SERVER);
  error.code = code;
  throw error;
}

async function api(action, params = {}) {
  const token = S.token;
  const p = token ? {...params, token} : params;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  let result;
  try {
    const response = await fetch(EXEC_URL, {
      method: 'POST', credentials: 'omit', redirect: 'follow',
      headers: {'Content-Type': 'text/plain;charset=utf-8'},
      body: JSON.stringify({channel: 'api', surface: 'business', action, p}),
      signal: controller.signal,
    });
    if (!response.ok) fail('CONNECTION');
    result = await response.json();
  } catch {
    fail('CONNECTION');
  } finally {
    clearTimeout(timeout);
  }
  if (token !== S.token) fail('AUTH');
  if (result?.ok !== true) {
    if (result?.error === 'AUTH' && token) endSession();
    fail(result?.error || 'SERVER');
  }
  return result.data;
}

function endSession() {
  clearTimeout(S.expiry);
  S.token = '';
  S.data = {};
  S.view = 'login';
}

async function run(work) {
  if (!$('busy').hidden) return;
  $('busy').hidden = false;
  S.message = null;
  try {
    await work();
  } catch (error) {
    S.message = {kind: 'err', text: ERR[error.code] || ERR.SERVER};
  } finally {
    $('busy').hidden = true;
    render();
  }
}

async function connect() {
  S.view = 'connection';
  if (!/^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/|macros\/)s\/[A-Za-z0-9_-]+\/exec$/.test(EXEC_URL)) fail('CONNECTION');
  try {
    if ((await api('businessReady'))?.surface !== 'business') fail('CONNECTION');
  } catch {
    fail('CONNECTION');
  }
  S.view = 'login';
}

async function login(login_id, password) {
  const result = await api('login', {login_id, password});
  if (result?.user?.role !== 'BUSINESS' || typeof result.token !== 'string' || !result.token) fail('FORBIDDEN');
  const duration = Date.parse(result.expires_at) - Date.now();
  if (!Number.isFinite(duration) || duration <= 0) fail('AUTH');
  S.token = result.token;
  S.expiry = setTimeout(() => {
    endSession();
    S.message = {kind: 'err', text: ERR.AUTH};
    render();
  }, duration);
  try {
    await load('home');
  } catch (error) {
    endSession();
    throw error;
  }
}

async function logout() {
  try {
    await api('logout');
    S.message = {kind: 'ok', text: 'ログアウトしました。'};
  } catch (error) {
    if (error.code !== 'AUTH') {
      S.message = {kind: 'err', text: 'この画面を終了しました。通信エラーのため、サーバー側のログアウトは確認できませんでした。'};
    }
  } finally {
    endSession();
  }
}

async function load(view, filters = S.data.stats?.filters || {}) {
  if (!S.token) fail('AUTH');
  if (view === 'home' || view === 'stock') S.data.home = await api('v2Home');
  if (view === 'qr') S.data.links = await api('v2Links');
  if (view === 'stats') {
    const {from, to, survey_id, source} = filters;
    S.data.stats = await api('v2Stats', {from, to, survey_id, source});
  }
  if (view === 'responses') S.data.responses = await api('v2Responses');
  S.view = view;
  window.scrollTo(0, 0);
}

function table(heads, rows) {
  return `<div class="tw"><table><thead><tr>${heads.map(head => `<th scope="col">${esc(head)}</th>`).join('')}</tr></thead><tbody>${rows.length
    ? rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${heads.length}" class="muted">データがありません</td></tr>`}</tbody></table></div>`;
}

function customerUrl(raw) {
  try {
    const url = new URL(raw);
    const projectPage = url.origin === 'https://sslsystem.github.io' && /^\/shimanami-sake-diagnosis\/?$/.test(url.pathname);
    const gasPage = url.origin === 'https://script.google.com' && /^\/(?:a\/macros\/[^/]+\/|macros\/)s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname);
    if ((projectPage || gasPage) && !url.username && !url.password && !url.hash &&
        url.searchParams.size === 1 && /^[A-Za-z0-9_-]{8,40}$/.test(url.searchParams.get('q') || '')) return url.href;
  } catch {
    // Unusable links stay visible as a status message without a QR or copy control.
  }
  return '';
}

function qrBox(link) {
  const url = customerUrl(link.url);
  let svg = '';
  try {
    if (url) svg = QR.svg(url, {size: 200});
  } catch {
    svg = '';
  }
  return `<div class="qrbox"><div><b>${esc(link.business_name)}</b></div><div class="muted">${esc(link.label)} ${esc(link.survey_label)}</div>
    ${svg || '<p class="muted">利用できるお客様用URLがありません。</p>'}
    <div class="u">${esc(url)}</div><div>${pill(link.active ? link.state?.status : 'NG')}
    <span class="muted">${esc(link.active ? link.state?.reason || `販売中の推薦対象 ${link.state?.available ?? '—'}件` : '停止中')}</span></div>
    ${url ? `<button class="b noprint" data-a="copy" data-url="${esc(url)}">URLをコピー</button>` : ''}</div>`;
}

function selectOption(value, current, label) {
  return `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;
}

const VIEWS = {
  connecting: () => '<p role="status">接続を確認しています…</p>',
  connection: () => '<h1>事業者画面の接続</h1><p>接続できない場合は会社の担当者に連絡してください。</p><button class="b p" data-a="connect">接続をやり直す</button>',
  login: () => `<div class="card login-card"><h1>ログイン</h1><form id="login">
    <label>ログインID<input name="login_id" autocomplete="username" required maxlength="60"></label><br>
    <label>パスワード<input name="password" type="password" autocomplete="off" required maxlength="4000"></label><br>
    <button class="b p">ログイン</button></form><p class="muted">会社から発行された事業者IDをご使用ください。</p></div>`,
  home: () => {
    const home = S.data.home;
    const out = home.stock.filter(item => item.status === 'out_of_stock').length;
    return `<h1>${esc(home.business_name)}</h1><div class="grid">
      <div class="card"><div class="muted">本日の診断（店舗入力・QR）</div><div class="stat">${esc(home.today)}</div></div>
      <div class="card"><div class="muted">取扱商品</div><div class="stat">${home.stock.length}</div><div class="muted">一時品切れ ${out} 件</div></div>
      <div class="card"><div class="muted">QRコード</div><div class="stat">${home.links.links.length}</div></div></div>
      <p class="muted">ログイン有効期限 ${fmt(home.token_expires_at)}</p>`;
  },
  stock: () => `<h1>販売状態</h1><p class="muted">一時品切れの商品はお客様に推薦されません。取扱終了・商品情報の変更は会社の担当者に依頼してください。</p>` +
    table(['商品', '状態', '操作'], S.data.home.stock.map(item => {
      const available = item.status === 'available';
      const out = item.status === 'out_of_stock';
      return [esc(item.name), available ? pill('OK') + ' 販売中' : out ? pill('WARN') + ' 一時品切れ' : '取扱終了',
        available || out ? `<button class="b" data-a="stock" data-id="${esc(item.link_id)}" data-status="${available ? 'out_of_stock' : 'available'}">${available ? '品切れにする' : '販売中に戻す'}</button>` : ''];
    })),
  qr: () => {
    const links = S.data.links;
    return `<h1>QRコード</h1>${links.ready ? '' : '<p class="msg err">QRコードは準備中です。</p>'}
      <p class="muted">QRには公開IDだけが入ります。印刷前にスマートフォンで開けることを確認してください。</p>
      ${links.links.some(link => customerUrl(link.url)) ? '<button class="b noprint" data-a="print">印刷</button>' : ''}
      <div class="qr">${links.links.map(qrBox).join('') || '<p class="muted">QRコードがありません。</p>'}</div>`;
  },
  stats: () => {
    const stats = S.data.stats;
    const filters = stats.filters;
    const maximum = Math.max(1, ...Object.values(stats.byDate));
    const recommendations = rows => table(['商品', '件数', '割合'], rows.map(item => [esc(item.name), esc(item.count), `${esc(item.share)}%`]));
    return `<h1>回答・推薦の統計</h1><form id="statsForm" class="card noprint">
      <label>開始日<input type="date" name="from" value="${esc(filters.from)}"></label>
      <label>終了日<input type="date" name="to" value="${esc(filters.to)}"></label>
      <label>アンケート<select name="survey_id">${selectOption('', filters.survey_id, 'すべて')}${stats.surveys.map(survey => selectOption(survey.survey_id, filters.survey_id, survey.survey_name)).join('')}</select></label>
      <label>経路<select name="source">${selectOption('', filters.source, 'すべて')}${selectOption('public_qr', filters.source, 'QR（お客様）')}${selectOption('staff', filters.source, '店舗入力')}</select></label>
      <button class="b p">表示</button></form>
      <div class="grid"><div class="card"><div class="muted">診断完了件数</div><div class="stat">${esc(stats.total)}</div><div class="muted">1診断=1件。テスト・削除分は除外。</div></div>
      <div class="card"><div class="muted">経路別</div>${Object.entries(stats.bySource).map(([key, count]) => `<div>${key === 'public_qr' ? 'QR' : '店舗入力'} <b>${esc(count)}</b></div>`).join('') || '—'}</div>
      <div class="card"><div class="muted">集計時刻</div><div>${fmt(stats.built_at)}</div><div class="muted">${stats.mode === 'raw' ? '原本から直接集計' : '集計表＋その後の原本'}</div></div></div>
      <p class="muted">${esc(stats.denominator_note)}</p>
      <h2>1位として推薦された商品</h2>${recommendations(stats.top1)}
      <h2>3位以内に推薦された商品</h2>${recommendations(stats.top3)}
      <h2>日別</h2>${table(['日付（日本時間）', '件数', ''], Object.entries(stats.byDate).sort().map(([date, count]) => [esc(date), esc(count), `<progress aria-label="日別診断件数" value="${esc(count)}" max="${esc(maximum)}"></progress>`]))}
      <h2>回答の分布（アンケート別）</h2>${stats.answers.map(group => `<div class="card"><b>${esc(stats.surveys.find(survey => survey.survey_id === group.survey_id)?.survey_name || group.survey_id)}</b>
        ${Object.entries(group.questions).map(([id, q]) => `<div class="muted answers">${esc(q.question || id)}</div>` +
          Object.values(q.options).sort((a, b) => b.n - a.n).map(option => `<div>${esc(option.label)} ${esc(option.n)}件</div>`).join('')).join('')}</div>`).join('') || '<p class="muted">データがありません</p>'}`;
  },
  responses: () => {
    const data = S.data.responses;
    return `<h1>回答一覧（最新）</h1><p class="muted">${esc(data.note)} お客様の回答は閲覧のみです。</p>` +
      table(['日時', '経路', 'アンケート', '言語', '1位の推薦', '回答'], data.rows.map(row => [fmt(row.created_at), esc(row.source), esc(row.survey_id), esc(row.language), esc(row.top1), esc((row.answers || []).join(' / '))]));
  },
  manual: () => `<article class="md card"><h1>使い方</h1>
    <h2>ログインとホーム</h2><p>会社から受け取った事業者IDとパスワードでログインします。ホームで本日の診断、商品数、QR数を確認できます。画面を閉じた後や有効期限後は再ログインしてください。作業後はログアウトします。</p>
    <h2>販売状態</h2><p>欠品した商品は「品切れにする」を押します。入荷したら「販売中に戻す」を押します。取扱終了と商品情報の変更は会社の担当者に連絡してください。</p>
    <h2>QRコード</h2><p>QRの状態と対象アンケートを確認し、「URLをコピー」または「印刷」を使います。WARNは推薦できる販売中の商品がない状態、NGは停止・未割当などです。テスト診断は会社の担当者に依頼してください。</p>
    <h2>回答・推薦の統計と回答一覧</h2><p>期間、アンケート、経路を選び「表示」を押します。診断完了件数は保存された診断数です。推薦件数は販売数ではありません。テスト記録は実績に含まれません。「回答一覧」は最近の自店の回答を閲覧できます。</p>
    <h2>ログインや通信で困ったとき</h2><p>期限切れは再ログインしてください。通信エラーで販売状態の変更を確認できないときは「販売状態」を開き直し、現状を確認してから操作してください。パスワードを忘れた場合は会社の担当者に連絡してください。</p></article>`,
};

function render() {
  $('who').innerHTML = S.token ? `${esc(S.data.home?.business_name)} <button class="b" data-a="logout">ログアウト</button>` : '';
  $('nav').hidden = !S.token;
  $('nav').innerHTML = S.token ? NAV_B.map(([key, name]) => `<button type="button" data-view="${key}"${S.view === key ? ' class="on" aria-current="page"' : ''}>${name}</button>`).join('') : '';
  const message = S.message ? `<div class="msg ${S.message.kind}" role="${S.message.kind === 'err' ? 'alert' : 'status'}">${esc(S.message.text)}</div>` : '';
  $('main').innerHTML = message + VIEWS[S.view]();
}

document.addEventListener('submit', event => {
  const form = event.target;
  if (form.id !== 'login' && form.id !== 'statsForm') return;
  event.preventDefault();
  if (!$('busy').hidden) return;
  if (form.id === 'login') {
    const loginId = form.elements.login_id.value;
    const password = form.elements.password.value;
    form.reset();
    run(() => login(loginId, password));
  } else {
    run(() => load('stats', Object.fromEntries(new FormData(form))));
  }
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || !$('busy').hidden) return;
  if (button.dataset.view && NAV_B.some(([key]) => key === button.dataset.view)) return run(() => load(button.dataset.view));
  const action = button.dataset.a;
  if (action === 'connect') return run(connect);
  if (!S.token) return;
  if (action === 'logout') return run(logout);
  if (action === 'stock') return run(async () => {
    await api('stockSave', {link_id: button.dataset.id, status: button.dataset.status});
    await load('stock');
    S.message = {kind: 'ok', text: '販売状態を変更しました。'};
  });
  if (action === 'copy') {
    const url = customerUrl(button.dataset.url);
    if (!url) return;
    return run(async () => {
      try {
        await navigator.clipboard.writeText(url);
        S.message = {kind: 'ok', text: 'URLをコピーしました。'};
      } catch {
        window.prompt('以下のURLをコピーしてください。', url);
      }
    });
  }
  if (action === 'print') window.print();
});

run(connect);
