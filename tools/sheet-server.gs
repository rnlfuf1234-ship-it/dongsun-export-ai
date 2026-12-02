/* 동선 수출 AI — 구글 시트 서버 (복사해서 붙여 넣는 파일)
 *
 * 설치 (5분):
 * 1) sheets.new 로 새 구글 시트를 하나 만들어요 (이름 아무거나, 예: 동선수출AI-데이터)
 * 2) 시트 메뉴 [확장 프로그램] → [Apps Script] 를 열어요
 * 3) 열린 편집기의 내용을 전부 지우고, 이 파일 전체를 붙여 넣어요
 * 4) 바로 아래 SECRET 의 암호를 우리만 아는 말로 바꿔요 (앱 설정에 넣을 암호와 같아야 해요)
 * 5) 오른쪽 위 [배포] → [새 배포] → 유형 [웹 앱]
 *    - 실행 계정: 나
 *    - 액세스 권한: 모든 사용자
 *    → [배포] 를 누르고, 나온 웹 앱 URL(https://script.google.com/macros/s/…/exec)을 복사해요
 * 6) 동선 수출 AI 의 [사전·설정] → [여러 기기에서 같이 쓰기] 카드에 URL과 암호를 넣으면 끝
 *
 * 코드를 고친 뒤에는 [배포] → [배포 관리] → 연필 → 버전 [새 버전] 으로 다시 배포해야 반영돼요.
 */

var SECRET = "여기암호를바꿔요"; // ★ 꼭 바꿔요 — 앱 설정의 암호와 같게

function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(){
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName("state");
  if (!sh) { sh = ss.insertSheet("state"); sh.getRange(1,3).setValue("이 시트는 앱 데이터 보관용이에요 — 직접 고치지 말아요"); }
  return sh;
}

/* 읽기: GET ?token=암호 */
function doGet(e){
  try{
    if (!e || !e.parameter || e.parameter.token !== SECRET) return out_({ ok:false, error:"token" });
    var sh = sheet_();
    var n = Number(sh.getRange(1,1).getValue() || 0);
    if (!n) return out_({ ok:true, empty:true });
    var parts = [];
    for (var i=0; i<n; i++) parts.push(String(sh.getRange(2+i,1).getValue()));
    return out_({ ok:true, state: parts.join(""), upAt: Number(sh.getRange(1,2).getValue() || 0) });
  }catch(err){ return out_({ ok:false, error:String((err && err.message) || err) }); }
}

/* 쓰기: POST { token, upAt, state } — 서버 쪽이 더 새것이면 거절(older) */
function doPost(e){
  try{
    var req = JSON.parse(e.postData.contents);
    if (req.token !== SECRET) return out_({ ok:false, error:"token" });
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try{
      var sh = sheet_();
      var cur = Number(sh.getRange(1,2).getValue() || 0);
      if (req.upAt && cur && Number(req.upAt) < cur) return out_({ ok:false, error:"older", serverUpAt:cur });
      var s = String(req.state || "");
      var CH = 45000; // 셀 하나 글자 한도 아래로 쪼개 저장
      var n = Math.ceil(s.length / CH) || 0;
      var oldN = Number(sh.getRange(1,1).getValue() || 0);
      sh.getRange(1,1).setValue(n);
      sh.getRange(1,2).setValue(Number(req.upAt) || Date.now());
      if (oldN > n) sh.getRange(2+n, 1, oldN-n, 1).clearContent();
      for (var i=0; i<n; i++) sh.getRange(2+i,1).setValue(s.substr(i*CH, CH));
      return out_({ ok:true });
    } finally { lock.releaseLock(); }
  }catch(err){ return out_({ ok:false, error:String((err && err.message) || err) }); }
}
