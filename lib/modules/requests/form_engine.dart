import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

/// 欄位型別。新增一種單通常只是組合這幾種，不用寫新畫面。
///
/// [FieldKind.lookup] 的選項來自後端（門市、職位、部門、可登記的員工），
/// 寫死在 App 裡遲早會跟實際組織對不起來。
enum FieldKind { date, time, select, number, text, store, lookup }

/// 一個欄位的定義。
class Field {
  const Field({
    required this.key,
    required this.label,
    required this.kind,
    this.required = true,
    this.options = const [],
    this.hint,
    this.suffix,
    this.showIf,
    this.lookup,
  });

  /// 送進 payload 的鍵
  final String key;

  final String label;
  final FieldKind kind;
  final bool required;

  /// select 用：(值, 顯示文字)
  final List<(String, String)> options;

  final String? hint;

  /// number 用：單位
  final String? suffix;

  /// 條件顯示。回傳 false 就不顯示也不驗證 ——
  /// 例如「請整天」時就不該再問起訖時間。
  final bool Function(Map<String, dynamic> values)? showIf;

  /// [FieldKind.lookup] 的來源。
  final Lookup? lookup;
}

/// 一個由後端供應的選單。
class Lookup {
  const Lookup(this.rpc, {this.valueKey = 'id', this.labelKey = 'name'});

  /// `(p_line_user_id)` 進、陣列出的 RPC
  final String rpc;

  /// 送進 payload 的欄位
  final String valueKey;

  /// 顯示用的欄位
  final String labelKey;
}

/// 一張單的定義：欄位 + 送出方式。
///
/// 把欄位寫成資料而不是各寫一個畫面，是因為 15 張單的版面其實一樣，
/// 各寫一次等於同樣的東西做 15 遍，而且每一遍都有機會做得不一樣，
/// 使用者就得重新學。差異只在欄位與送出前的檢查。
class FormDef {
  const FormDef({
    required this.id,
    required this.title,
    required this.rpc,
    required this.fields,
    this.accent = AppColors.accent,
    this.note,
    this.fixed = const {},
    this.validate,
    this.args,
  });

  final String id;
  final String title;

  /// 送出用的 RPC 名稱。一律是 `(p_line_user_id, p_payload)`。
  final String rpc;

  final List<Field> fields;
  final Color accent;

  /// 表單頂端的提醒
  final String? note;

  /// 固定帶上的 payload（例如 status）
  final Map<String, dynamic> fixed;

  /// 送出前的額外檢查。回傳錯誤訊息，null 表示通過。
  ///
  /// 額度不足、超過上限這類「聰明事」掛在這裡 —— 引擎本身不懂業務，
  /// 但各單據可以把自己的規則插進來，不必為此放棄共用版面。
  final String? Function(Map<String, dynamic> values)? validate;

  /// 組出 RPC 的具名參數（不含 `p_line_user_id`）。
  ///
  /// 預設是 `{'p_payload': 欄位值}`，多數單據就是這樣；但提早下班收的是
  /// 一串獨立參數、留停還多一個 `p_id`，所以留一個掛鉤給它們自己接。
  final Map<String, dynamic> Function(Map<String, dynamic> values)? args;
}

/// 數字欄位轉型。空字串給 null，不要送空字串進 int 欄位。
int? _int(dynamic v) =>
    (v == null || '$v'.trim().isEmpty) ? null : int.tryParse('$v'.trim());

String? _str(dynamic v) =>
    (v == null || '$v'.trim().isEmpty) ? null : '$v'.trim();

/// 三張人資單。其餘的照同樣方式加。
const formDefs = <String, FormDef>{
  // ── 請假 ──
  'leave': FormDef(
    id: 'leave',
    title: '請假',
    rpc: 'liff_insert_leave_request',
    accent: AppColors.info,
    fixed: {'status': '待審核'},
    note: '送出後主管會收到通知。特休、病假等額度不足時會被擋下。',
    fields: [
      Field(
        key: 'type',
        label: '假別',
        kind: FieldKind.select,
        options: [
          ('特休', '特休'),
          ('事假', '事假'),
          ('病假', '病假'),
          ('生理假', '生理假'),
          ('家庭照顧假', '家庭照顧假'),
          ('喪假', '喪假'),
          ('婚假', '婚假'),
          ('公假', '公假'),
          ('補休', '補休'),
        ],
      ),
      Field(key: 'start_date', label: '開始日期', kind: FieldKind.date),
      Field(
          key: 'end_date',
          label: '結束日期',
          kind: FieldKind.date,
          hint: '同一天就填一樣'),
      Field(
          key: 'start_time',
          label: '開始時間',
          kind: FieldKind.time,
          required: false,
          hint: '請整天可留空'),
      Field(
          key: 'end_time',
          label: '結束時間',
          kind: FieldKind.time,
          required: false),
      Field(key: 'reason', label: '事由', kind: FieldKind.text),
    ],
  ),

  // ── 加班 ──
  'overtime': FormDef(
    id: 'overtime',
    title: '加班申請',
    rpc: 'liff_insert_overtime_request',
    accent: AppColors.warning,
    fixed: {'status': '待審核'},
    note: '每月加班上限 46 小時。接近上限時主管會特別留意。',
    fields: [
      Field(key: 'date', label: '加班日期', kind: FieldKind.date),
      Field(key: 'start_time', label: '開始時間', kind: FieldKind.time),
      Field(key: 'end_time', label: '結束時間', kind: FieldKind.time),
      Field(
          key: 'hours',
          label: '時數',
          kind: FieldKind.number,
          suffix: '小時'),
      Field(
        key: 'ot_type',
        label: '結算方式',
        kind: FieldKind.select,
        options: [('pay', '加班費'), ('comp_time', '補休')],
        hint: '補休送出後不能改成加班費',
      ),
      Field(key: 'store', label: '加班門市', kind: FieldKind.store),
      Field(key: 'reason', label: '加班原因', kind: FieldKind.text),
    ],
  ),

  // ── 補打卡 ──
  'correction': FormDef(
    id: 'correction',
    title: '補打卡',
    rpc: 'liff_insert_clock_correction',
    accent: AppColors.accent,
    note: '一次補一個時段。上班和下班都要補的話，請分兩筆送出。',
    fields: [
      Field(key: 'date', label: '補打卡日期', kind: FieldKind.date),
      Field(
        key: 'type',
        label: '補哪一筆',
        kind: FieldKind.select,
        options: [('clock_in', '上班'), ('clock_out', '下班')],
      ),
      Field(
          key: 'correction_time',
          label: '正確時間',
          kind: FieldKind.time,
          hint: '例 15:00'),
      Field(
        key: 'clock_mode',
        label: '打卡模式',
        kind: FieldKind.select,
        options: [('normal', '一般'), ('outing', '外出')],
      ),
      Field(key: 'store', label: '門市', kind: FieldKind.store),
      Field(key: 'reason', label: '原因', kind: FieldKind.text),
    ],
  ),

  // ── 提早下班登記 ──
  // 店方幫人登記，所以第一欄是選員工；收的是一串獨立參數而非 payload。
  'early_leave': FormDef(
    id: 'early_leave',
    title: '提早下班登記',
    rpc: 'liff_create_early_leave',
    accent: AppColors.warning,
    note: '店方安排的提早下班才登記，登記後該時段不計早退。',
    fields: [
      Field(
        key: 'employee_id',
        label: '員工',
        kind: FieldKind.lookup,
        lookup: Lookup('liff_list_early_leave_employees'),
      ),
      Field(key: 'date', label: '日期', kind: FieldKind.date),
      Field(
          key: 'early_from',
          label: '提早起',
          kind: FieldKind.time,
          required: false),
      Field(
          key: 'early_to',
          label: '提早迄',
          kind: FieldKind.time,
          required: false),
      Field(
          key: 'reason',
          label: '原因',
          kind: FieldKind.text,
          required: false),
    ],
    args: _earlyLeaveArgs,
  ),

  // ── 離職 ──
  'resignation': FormDef(
    id: 'resignation',
    title: '離職申請',
    rpc: 'liff_insert_resignation_request',
    accent: AppColors.danger,
    note: '送出後會依簽核鏈往上送，核准前都還可以撤回。',
    fields: [
      Field(
          key: 'planned_resign_date', label: '預計離職日', kind: FieldKind.date),
      Field(
        key: 'reason',
        label: '離職原因',
        kind: FieldKind.select,
        options: [
          ('個人因素', '個人因素'),
          ('生涯規劃', '生涯規劃'),
          ('薪資待遇', '薪資待遇'),
          ('工作環境', '工作環境'),
          ('家庭因素', '家庭因素'),
          ('健康因素', '健康因素'),
          ('其他', '其他'),
        ],
      ),
      Field(
          key: 'reason_detail',
          label: '補充說明',
          kind: FieldKind.text,
          required: false),
      Field(
          key: 'handover_notes',
          label: '交接事項',
          kind: FieldKind.text,
          required: false,
          hint: '手上的工作、帳號、鑰匙…'),
    ],
  ),

  // ── 留職停薪 ──
  'loa': FormDef(
    id: 'loa',
    title: '留職停薪',
    rpc: 'liff_upsert_loa',
    accent: AppColors.danger,
    note: '育嬰留停等依法有最短／最長期間，核准後以人資確認為準。',
    fields: [
      Field(key: 'start_date', label: '開始日期', kind: FieldKind.date),
      Field(key: 'planned_end_date', label: '預計復職日', kind: FieldKind.date),
      Field(
        key: 'reason_type',
        label: '事由',
        kind: FieldKind.select,
        options: [
          ('產假', '產假'),
          ('育嬰留停', '育嬰留停'),
          ('兵役', '兵役'),
          ('進修', '進修'),
          ('家庭因素', '家庭因素'),
          ('其他', '其他'),
        ],
      ),
      Field(
          key: 'reason_detail',
          label: '補充說明',
          kind: FieldKind.text,
          required: false),
    ],
    // 這支是 upsert，新增時 p_id 要明確給 null
    args: _loaArgs,
  ),

  // ── 人事異動 ──
  'transfer': FormDef(
    id: 'transfer',
    title: '人事異動',
    rpc: 'liff_insert_personnel_transfer_request',
    accent: AppColors.pink,
    note: '調店、調職、調薪都走這張單。只填會變動的欄位即可。',
    fields: [
      Field(
        key: 'transfer_type',
        label: '異動類型',
        kind: FieldKind.select,
        options: [
          ('調店', '調店'),
          ('調職', '調職'),
          ('調薪', '調薪'),
          ('其他', '其他'),
        ],
      ),
      Field(key: 'effective_date', label: '生效日', kind: FieldKind.date),
      Field(
        key: 'new_store_id',
        label: '新門市',
        kind: FieldKind.lookup,
        required: false,
        lookup: Lookup('liff_list_stores'),
      ),
      Field(
        key: 'new_position',
        label: '新職位',
        kind: FieldKind.lookup,
        required: false,
        lookup: Lookup('liff_list_positions', valueKey: 'name'),
      ),
      Field(
        key: 'new_department_id',
        label: '新部門',
        kind: FieldKind.lookup,
        required: false,
        lookup: Lookup('liff_list_departments'),
      ),
      Field(
          key: 'new_base_salary',
          label: '新本薪',
          kind: FieldKind.number,
          required: false,
          suffix: '元'),
      Field(key: 'reason', label: '原因說明', kind: FieldKind.text),
    ],
    args: _transferArgs,
  ),
};

Map<String, dynamic> _earlyLeaveArgs(Map<String, dynamic> v) => {
      'p_employee_id': _int(v['employee_id']),
      'p_date': v['date'],
      'p_early_from': _str(v['early_from']),
      'p_early_to': _str(v['early_to']),
      'p_reason': _str(v['reason']),
    };

Map<String, dynamic> _loaArgs(Map<String, dynamic> v) => {
      'p_id': null,
      'p_payload': {
        'start_date': v['start_date'],
        'planned_end_date': v['planned_end_date'],
        'reason_type': v['reason_type'],
        'reason_detail': _str(v['reason_detail']),
      },
    };

Map<String, dynamic> _transferArgs(Map<String, dynamic> v) => {
      'p_payload': {
        'transfer_type': v['transfer_type'],
        'effective_date': _str(v['effective_date']),
        'new_position': _str(v['new_position']),
        'new_store_id': _int(v['new_store_id']),
        'new_department_id': _int(v['new_department_id']),
        'new_base_salary': _int(v['new_base_salary']),
        'reason': _str(v['reason']),
      },
    };
