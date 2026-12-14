import { C } from './theme';

// 表單定義寫成資料，畫面只有一份引擎 —— 新增一種單是加一筆設定，
// 不是寫一個新畫面。15 張單版面本來就一樣，各寫一次只會讓人每張重學。

export type FieldKind = 'date' | 'time' | 'select' | 'number' | 'text' | 'store' | 'lookup' | 'attach';

// 需附證明的假別（對齊 LIFF PROOF_REQUIRED_CODES）：病/喪/婚/產/陪產/產檢/育嬰/公傷病。
export const PROOF_REQUIRED_LEAVE = new Set([
  '病假', '喪假', '婚假', '產假', '陪產假', '產檢假', '育嬰假', '公傷病假',
]);

export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean; // 預設 true
  options?: [string, string][]; // select：[值, 顯示]
  hint?: string;
  suffix?: string;
  lookup?: { rpc: string; valueKey?: string; labelKey?: string };
  showIf?: (v: Record<string, any>) => boolean;
};

export type FormDef = {
  id: string;
  title: string;
  rpc: string;
  accent: string;
  note?: string;
  fields: Field[];
  fixed?: Record<string, any>;
  // 組 RPC 具名參數（不含 p_line_user_id）；預設 { p_payload: 值 }
  args?: (v: Record<string, any>) => Record<string, any>;
  // 送出前的業務檢查；回錯誤訊息，undefined 表通過
  validate?: (v: Record<string, any>) => string | undefined;
};

const str = (v: any) => {
  const s = String(v ?? '').trim();
  return s === '' ? null : s;
};
const int = (v: any) => {
  const s = String(v ?? '').trim();
  if (s === '') return null;
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : null;
};

export const FORM_DEFS: Record<string, FormDef> = {
  leave: {
    id: 'leave',
    title: '請假',
    rpc: 'liff_insert_leave_request',
    accent: C.info,
    fixed: { status: '待審核' },
    note: '送出後主管會收到通知。特休、病假等額度不足時會被擋下。',
    fields: [
      {
        key: 'type', label: '假別', kind: 'select',
        options: [['特休', '特休'], ['事假', '事假'], ['病假', '病假'], ['生理假', '生理假'],
          ['家庭照顧假', '家庭照顧假'], ['喪假', '喪假'], ['婚假', '婚假'], ['公假', '公假'], ['補休', '補休']],
      },
      { key: 'start_date', label: '開始日期', kind: 'date' },
      { key: 'end_date', label: '結束日期', kind: 'date', hint: '同一天就填一樣' },
      { key: 'start_time', label: '開始時間', kind: 'time', required: false, hint: '請整天可留空' },
      { key: 'end_time', label: '結束時間', kind: 'time', required: false },
      { key: 'reason', label: '事由', kind: 'text' },
      { key: '__attach', label: '附件證明', kind: 'attach', required: false,
        hint: '病假／喪假／婚假／產假等需附證明（診斷書等），以免被駁回' },
    ],
  },

  overtime: {
    id: 'overtime',
    title: '加班申請',
    rpc: 'liff_insert_overtime_request',
    accent: C.warning,
    fixed: { status: '待審核' },
    note: '每月加班上限 46 小時。接近上限時主管會特別留意。',
    fields: [
      { key: 'date', label: '加班日期', kind: 'date' },
      { key: 'start_time', label: '開始時間', kind: 'time' },
      { key: 'end_time', label: '結束時間', kind: 'time' },
      { key: 'hours', label: '時數', kind: 'number', suffix: '小時' },
      {
        key: 'ot_type', label: '結算方式', kind: 'select',
        options: [['pay', '加班費'], ['comp_time', '補休']], hint: '補休送出後不能改成加班費',
      },
      { key: 'store', label: '加班門市', kind: 'store' },
      { key: 'reason', label: '加班原因', kind: 'text' },
    ],
  },

  correction: {
    id: 'correction',
    title: '補打卡',
    rpc: 'liff_insert_clock_correction',
    accent: C.accent,
    note: '一次補一個時段。上班和下班都要補的話，請分兩筆送出。',
    fields: [
      { key: 'date', label: '補打卡日期', kind: 'date' },
      { key: 'type', label: '補哪一筆', kind: 'select', options: [['clock_in', '上班'], ['clock_out', '下班']] },
      { key: 'correction_time', label: '正確時間', kind: 'time', hint: '例 15:00' },
      { key: 'clock_mode', label: '打卡模式', kind: 'select', options: [['normal', '一般'], ['outing', '外出']] },
      { key: 'store', label: '門市', kind: 'store' },
      { key: 'reason', label: '原因', kind: 'text' },
    ],
  },

  early_leave: {
    id: 'early_leave',
    title: '提早下班登記',
    rpc: 'liff_create_early_leave',
    accent: C.warning,
    note: '店方安排的提早下班才登記，登記後該時段不計早退。',
    fields: [
      { key: 'employee_id', label: '員工', kind: 'lookup', lookup: { rpc: 'liff_list_early_leave_employees' } },
      { key: 'date', label: '日期', kind: 'date' },
      { key: 'early_from', label: '提早起', kind: 'time', required: false },
      { key: 'early_to', label: '提早迄', kind: 'time', required: false },
      { key: 'reason', label: '原因', kind: 'text', required: false },
    ],
    args: (v) => ({
      p_employee_id: int(v.employee_id),
      p_date: v.date,
      p_early_from: str(v.early_from),
      p_early_to: str(v.early_to),
      p_reason: str(v.reason),
    }),
  },

  resignation: {
    id: 'resignation',
    title: '離職申請',
    rpc: 'liff_insert_resignation_request',
    accent: C.danger,
    note: '送出後會依簽核鏈往上送，核准前都還可以撤回。',
    fields: [
      { key: 'planned_resign_date', label: '預計離職日', kind: 'date' },
      {
        key: 'reason', label: '離職原因', kind: 'select',
        options: [['個人因素', '個人因素'], ['生涯規劃', '生涯規劃'], ['薪資待遇', '薪資待遇'],
          ['工作環境', '工作環境'], ['家庭因素', '家庭因素'], ['健康因素', '健康因素'], ['其他', '其他']],
      },
      { key: 'reason_detail', label: '補充說明', kind: 'text', required: false },
      { key: 'handover_notes', label: '交接事項', kind: 'text', required: false, hint: '手上的工作、帳號、鑰匙…' },
    ],
  },

  loa: {
    id: 'loa',
    title: '留職停薪',
    rpc: 'liff_upsert_loa',
    accent: C.danger,
    note: '育嬰留停等依法有最短／最長期間，核准後以人資確認為準。',
    fields: [
      { key: 'start_date', label: '開始日期', kind: 'date' },
      { key: 'planned_end_date', label: '預計復職日', kind: 'date' },
      {
        key: 'reason_type', label: '事由', kind: 'select',
        options: [['產假', '產假'], ['育嬰留停', '育嬰留停'], ['兵役', '兵役'], ['進修', '進修'], ['家庭因素', '家庭因素'], ['其他', '其他']],
      },
      { key: 'reason_detail', label: '補充說明', kind: 'text', required: false },
    ],
    args: (v) => ({
      p_id: null, // upsert，新增時明確給 null
      p_payload: {
        start_date: v.start_date,
        planned_end_date: v.planned_end_date,
        reason_type: v.reason_type,
        reason_detail: str(v.reason_detail),
      },
    }),
  },

  // 需後端 liff_insert_headcount_request（migration 已寫，待套進 demo 庫）
  headcount: {
    id: 'headcount',
    title: '人力需求單',
    rpc: 'liff_insert_headcount_request',
    accent: C.pink,
    note: '核准後會自動開出招募職缺。只填必要欄位即可，細節可補在職務說明。',
    fields: [
      { key: 'job_title', label: '職務名稱', kind: 'text', hint: '例：門市 PT、業務助理' },
      { key: 'headcount', label: '需求人數', kind: 'number', suffix: '人' },
      {
        key: 'job_type', label: '聘用類型', kind: 'select',
        options: [['正職', '正職'], ['兼職', '兼職'], ['約聘', '約聘'], ['工讀', '工讀']],
      },
      { key: 'store_id', label: '需求門市', kind: 'lookup', required: false, lookup: { rpc: 'liff_list_stores' } },
      { key: 'need_dept_id', label: '需求部門', kind: 'lookup', required: false, lookup: { rpc: 'liff_list_departments' } },
      {
        key: 'salary_type', label: '薪資類型', kind: 'select', required: false,
        options: [['時薪', '時薪'], ['月薪', '月薪'], ['年薪', '年薪'], ['面議', '面議']],
      },
      { key: 'salary_range', label: '薪資範圍', kind: 'text', required: false, hint: '例：220 / 35000~45000 / 面議' },
      { key: 'work_shift', label: '上班時段', kind: 'text', required: false },
      { key: 'new_reason', label: '需求原因', kind: 'text', required: false },
      { key: 'job_description', label: '職務說明', kind: 'text', required: false },
      { key: 'other_conditions', label: '其他條件', kind: 'text', required: false },
    ],
  },

  transfer: {
    id: 'transfer',
    title: '人事異動',
    rpc: 'liff_insert_personnel_transfer_request',
    accent: C.pink,
    note: '調店、調職、調薪都走這張單。只填會變動的欄位即可。',
    fields: [
      { key: 'transfer_type', label: '異動類型', kind: 'select', options: [['調店', '調店'], ['調職', '調職'], ['調薪', '調薪'], ['其他', '其他']] },
      { key: 'effective_date', label: '生效日', kind: 'date' },
      { key: 'new_store_id', label: '新門市', kind: 'lookup', required: false, lookup: { rpc: 'liff_list_stores' } },
      { key: 'new_position', label: '新職位', kind: 'lookup', required: false, lookup: { rpc: 'liff_list_positions', valueKey: 'name', labelKey: 'label' } },
      { key: 'new_department_id', label: '新部門', kind: 'lookup', required: false, lookup: { rpc: 'liff_list_departments' } },
      { key: 'new_base_salary', label: '新本薪', kind: 'number', required: false, suffix: '元' },
      { key: 'reason', label: '原因說明', kind: 'text' },
    ],
    args: (v) => ({
      p_payload: {
        transfer_type: v.transfer_type,
        effective_date: str(v.effective_date),
        new_position: str(v.new_position),
        new_store_id: int(v.new_store_id),
        new_department_id: int(v.new_department_id),
        new_base_salary: int(v.new_base_salary),
        reason: str(v.reason),
      },
    }),
  },
};

// ＋申請 列表的目錄（含還沒做的，標施工中）
export type FormSpec = { id: string; title: string; group: string; hint?: string; code?: string; ready: boolean; route?: string };

export const FORM_CATALOG: FormSpec[] = [
  { id: 'leave', title: '請假', group: '出勤', hint: '送出前先算額度，不夠會當場擋下', ready: true },
  { id: 'overtime', title: '加班申請', group: '出勤', hint: '接近每月 46 小時上限時會提醒', ready: true },
  { id: 'correction', title: '補打卡', group: '出勤', hint: '忘記打卡、打錯時間', ready: true },
  { id: 'early_leave', title: '提早下班登記', group: '出勤', hint: '店方安排提早下班，不計早退', ready: true },
  { id: 'business_trip', title: '出差申請', group: '出勤', hint: '目的地、起訖日、事由', ready: true, route: '/business-trip' },
  { id: 'expense', title: '報帳', group: '費用', hint: '已經花了，直接報銷（經常性費用）', ready: true, route: '/expense' },
  { id: 'expense_request', title: '費用申請', group: '費用', hint: '要先核准才花（非經常性，核准後核銷）', ready: true, route: '/expense-request' },
  { id: 'off_request', title: '排休申請', group: '排班', hint: '下個月希望休哪幾天', ready: true, route: '/off-request' },
  { id: 'shift_swap', title: '換班', group: '排班', hint: '從班表點要換的那天', ready: true, route: '/schedule' },
  { id: 'resignation', title: '離職申請', group: '人事', ready: true },
  { id: 'loa', title: '留職停薪', group: '人事', ready: true },
  { id: 'transfer', title: '人事異動', group: '人事', code: 'nav.hr', ready: true },
  { id: 'headcount', title: '人力需求單', group: '人事', code: 'nav.hr', ready: true },
];
