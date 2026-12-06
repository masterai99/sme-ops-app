/// 假別代碼 → 中文名稱。
///
/// 對齊 LIFF 的 `LEAVE_CODE_MAP`（leaveBalanceCalc.js）—— 兩邊必須一致，
/// 否則同一個人在 LIFF 和 App 看到的假別名稱會不一樣。
///
/// **為什麼需要這張表**：後端的假別欄位是英文代碼（annual / sick /
/// family_care…），但不是每個地方都一致 —— 請假單的 `type` 欄位實測
/// 會中英混用（有的回「特休」、有的回 `annual` / `comp`）。所以顯示前
/// 一律過這張表：是代碼就翻成中文，已經是中文（或自訂結算名稱如
/// 「特休假2025結算」）就原樣帶過。
const leaveCodeNames = <String, String>{
  'annual': '特休',
  'sick': '病假',
  'personal': '事假',
  'official': '公假',
  'disaster': '天災',
  'maternity': '產假',
  'paternity': '陪產假',
  'parental': '育嬰假',
  'menstrual': '生理假',
  'marriage': '婚假',
  'bereavement': '喪假',
  'family_care': '家庭照顧假',
  'occupational': '公傷病假',
  'nursing': '哺乳時間',
  'prenatal': '產檢假',
  'comp': '補休',
};

/// 把假別代碼翻成中文。查不到就原樣回傳（已是中文、或自訂結算名稱）。
String leaveTypeName(Object? code) {
  final s = '${code ?? ''}'.trim();
  return leaveCodeNames[s] ?? s;
}
