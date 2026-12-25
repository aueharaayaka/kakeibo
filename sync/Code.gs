// 週家計簿の同期先(Google Apps Script)。使い方は README.md
// データは圧縮して、このスクリプト専用の保存領域に入れる(スプレッドシートやドライブの権限は不要)
const APP = 'weekly-kakeibo';
const CHUNK = 8000; // 1項目に保存できるのは9KBまでなので分割する

function doGet() {
  return reply(Object.assign({ ok: true }, load()));
}

// { rev, state } を受け取る。rev が最新でなければ保存せず、最新のデータを返す(端末側で統合してやり直す)
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.app !== APP || !body.state || body.state.schema !== 1) return reply({ ok: false, error: 'invalid' });
    const now = load();
    if (body.rev !== now.rev) return reply(Object.assign({ ok: false, conflict: true }, now));
    save(now.rev + 1, body.state);
    return reply({ ok: true, rev: now.rev + 1 });
  } finally {
    lock.releaseLock();
  }
}

function load() {
  const p = PropertiesService.getScriptProperties().getProperties();
  if (!p.head) return { rev: 0, state: null };
  const head = JSON.parse(p.head);
  let text = '';
  for (let i = 0; i < head.chunks; i++) text += p[head.slot + i];
  const zip = Utilities.newBlob(Utilities.base64Decode(text), 'application/x-gzip');
  return { rev: head.rev, state: JSON.parse(Utilities.ungzip(zip).getDataAsString('UTF-8')) };
}

// 2つの置き場を交互に使い、最後に head を切り替える。途中で失敗しても前のデータが残る
function save(rev, state) {
  const store = PropertiesService.getScriptProperties();
  const old = store.getProperty('head');
  const slot = old && JSON.parse(old).slot === 'a' ? 'b' : 'a';
  const text = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(state), 'application/json')).getBytes());
  const parts = {};
  let n = 0;
  for (let i = 0; i < text.length; i += CHUNK) parts[slot + n++] = text.slice(i, i + CHUNK);
  store.setProperties(parts);
  store.setProperty('head', JSON.stringify({ rev: rev, slot: slot, chunks: n }));
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(Object.assign({ app: APP }, data))).setMimeType(ContentService.MimeType.JSON);
}
