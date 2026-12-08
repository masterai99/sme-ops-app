// 從 Flutter 版 lib/core/i18n/strings/salary_schedule.dart 轉過來 —— 譯文逐字沿用，兩邊改一邊時記得同步。
import type { StringTable } from '../types';

// 中文原文 → (English, Tiếng Việt, ไทย)。共用詞彙在 common.ts，這裡不要重複定義。
export const salaryScheduleStrings: StringTable = {
  // ── 薪資袋：解鎖 ──
  '重新上鎖': ['Lock again', 'Khóa lại', 'ล็อกอีกครั้ง'],
  '薪資資料需要驗證身分': [
    'Verify your identity to view your pay',
    'Cần xác minh danh tính để xem lương',
    'ต้องยืนยันตัวตนก่อนดูข้อมูลเงินเดือน'
  ],
  '用手機的指紋、臉部或螢幕鎖解鎖': [
    'Unlock with your phone\'s fingerprint, face or screen lock',
    'Mở khóa bằng vân tay, khuôn mặt hoặc khóa màn hình của điện thoại',
    'ปลดล็อกด้วยลายนิ้วมือ ใบหน้า หรือรหัสล็อกหน้าจอของโทรศัพท์'
  ],
  '驗證中…': ['Verifying…', 'Đang xác minh…', 'กำลังยืนยัน…'],
  '解鎖': ['Unlock', 'Mở khóa', 'ปลดล็อก'],
  '這支手機沒有螢幕鎖，仍要查看': [
    'No screen lock on this phone — view anyway',
    'Điện thoại này không có khóa màn hình, vẫn xem',
    'โทรศัพท์นี้ไม่มีล็อกหน้าจอ ดูต่อเลย'
  ],
  '建議先到系統設定加上螢幕鎖，手機遺失時才保護得了。': [
    'We recommend setting a screen lock in your phone settings so your pay stays protected if you lose your phone.',
    'Nên cài khóa màn hình trong phần cài đặt để bảo vệ thông tin lương khi bị mất điện thoại.',
    'แนะนำให้ตั้งล็อกหน้าจอในการตั้งค่าโทรศัพท์ เพื่อปกป้องข้อมูลหากโทรศัพท์หาย'
  ],
  // 系統解鎖視窗上的說明
  '驗證身分以查看薪資': [
    'Verify your identity to view your pay',
    'Xác minh danh tính để xem lương',
    'ยืนยันตัวตนเพื่อดูเงินเดือน'
  ],
  // UnlockResult.message（core/auth/biometric.dart）
  '這支手機還沒設定螢幕鎖或生物辨識。\n請先到系統設定建立，才能用它保護薪資資料。': [
    'This phone has no screen lock or biometrics set up.\nSet one up in your phone settings first to protect your pay.',
    'Điện thoại này chưa cài khóa màn hình hoặc sinh trắc học.\nHãy cài trong phần cài đặt trước để bảo vệ thông tin lương.',
    'โทรศัพท์นี้ยังไม่ได้ตั้งล็อกหน้าจอหรือการสแกนลายนิ้วมือ/ใบหน้า\nโปรดตั้งค่าในการตั้งค่าโทรศัพท์ก่อน เพื่อปกป้องข้อมูลเงินเดือน'
  ],
  '這支手機目前無法使用生物辨識。': [
    'Biometrics aren\'t available on this phone right now.',
    'Điện thoại này hiện không dùng được sinh trắc học.',
    'โทรศัพท์นี้ใช้การสแกนลายนิ้วมือ/ใบหน้าไม่ได้ในขณะนี้'
  ],
  '驗證失敗太多次被暫時鎖住，請稍後再試或改用螢幕鎖密碼。': [
    'Too many failed attempts, so it\'s temporarily locked. Try again later or use your screen lock passcode.',
    'Xác minh sai quá nhiều lần nên tạm bị khóa. Vui lòng thử lại sau hoặc dùng mật khẩu khóa màn hình.',
    'ยืนยันไม่สำเร็จหลายครั้งจึงถูกล็อกชั่วคราว โปรดลองใหม่ภายหลังหรือใช้รหัสล็อกหน้าจอ'
  ],
  '驗證沒有通過，請再試一次。': [
    'Verification failed. Please try again.',
    'Xác minh không thành công, vui lòng thử lại.',
    'ยืนยันไม่สำเร็จ โปรดลองอีกครั้ง'
  ],

  // ── 薪資袋：清單 ──
  '尚無薪資紀錄': ['No payslips yet', 'Chưa có phiếu lương', 'ยังไม่มีสลิปเงินเดือน'],
  '結算後會出現在這裡': [
    'They\'ll appear here after payroll is processed',
    'Sẽ hiển thị ở đây sau khi tính lương',
    'จะแสดงที่นี่หลังคำนวณเงินเดือนแล้ว'
  ],
  '離職結算': ['Final pay', 'Quyết toán nghỉ việc', 'เงินเดือนงวดสุดท้าย'],

  // ── 薪資袋：明細（項目名稱由頁面定義，鍵是後端欄位） ──
  '本薪': ['Base salary', 'Lương cơ bản', 'เงินเดือนพื้นฐาน'],
  // 加班費 已在 requests.dart
  '全勤獎金': ['Perfect attendance bonus', 'Thưởng chuyên cần', 'เบี้ยขยัน'],
  '職務加給': ['Position allowance', 'Phụ cấp chức vụ', 'ค่าตำแหน่ง'],
  '伙食津貼': ['Meal allowance', 'Phụ cấp ăn uống', 'ค่าอาหาร'],
  '交通津貼': ['Transport allowance', 'Phụ cấp đi lại', 'ค่าเดินทาง'],
  '其他加給': ['Other allowances', 'Phụ cấp khác', 'ค่าเบี้ยเลี้ยงอื่นๆ'],
  '特休未休折現': [
    'Unused annual leave payout',
    'Tiền phép năm chưa nghỉ',
    'เงินชดเชยวันลาพักร้อนที่ไม่ได้ใช้'
  ],
  '資遣費': ['Severance pay', 'Trợ cấp thôi việc', 'ค่าชดเชยเลิกจ้าง'],
  '預告工資': ['Pay in lieu of notice', 'Tiền lương báo trước', 'ค่าจ้างแทนการบอกกล่าวล่วงหน้า'],
  '其他項目': ['Other earnings', 'Khoản khác', 'รายได้อื่นๆ'],
  '應發合計': ['Gross pay', 'Tổng lương', 'รายได้รวม'],
  '請假扣款': ['Leave deduction', 'Khấu trừ nghỉ phép', 'หักวันลา'],
  '遲到扣款': ['Late deduction', 'Khấu trừ đi muộn', 'หักมาสาย'],
  '勞保自付': [
    'Labor insurance (employee share)',
    'Bảo hiểm lao động (phần người lao động)',
    'ประกันแรงงาน (ส่วนของลูกจ้าง)'
  ],
  '健保自付': [
    'Health insurance (NHI, employee share)',
    'Bảo hiểm y tế (phần người lao động)',
    'ประกันสุขภาพ (ส่วนของลูกจ้าง)'
  ],
  '法定扣款': ['Statutory deductions', 'Khấu trừ theo luật', 'หักตามกฎหมาย'],
  '其他扣款': ['Other deductions', 'Khấu trừ khác', 'รายการหักอื่นๆ'],
  '扣款合計': ['Total deductions', 'Tổng khấu trừ', 'รวมรายการหัก'],
  '實發薪資': ['Net pay', 'Thực lĩnh', 'รับสุทธิ'],

  // ── 班表 ──
  '已發布的排班': ['Published schedule', 'Lịch đã công bố', 'ตารางกะที่ประกาศแล้ว'],
  // 我的班表 已在 me.dart
  '班表讀取失敗': [
    'Couldn\'t load the schedule',
    'Không tải được lịch làm',
    'โหลดตารางกะไม่สำเร็จ'
  ],
  '這個月還沒有班表': [
    'No schedule for this month yet',
    'Tháng này chưa có lịch làm',
    'เดือนนี้ยังไม่มีตารางกะ'
  ],
  '排班發布後才看得到': [
    'It will show here once the schedule is published',
    'Sẽ hiển thị khi lịch được công bố',
    'จะแสดงเมื่อประกาศตารางกะแล้ว'
  ],
  '上班天數': ['Work days', 'Số ngày làm', 'วันทำงาน'],
  '排定時數': ['Scheduled hours', 'Số giờ theo lịch', 'ชั่วโมงตามตาราง'],
  '接下來': ['Coming up', 'Sắp tới', 'กะถัดไป'],
  '全部班別': ['All shifts', 'Tất cả ca', 'กะทั้งหมด'],
  // 班表清單的日期：12/8（一）。越南、泰國習慣日在前
  '{m}/{d}（{wd}）': ['{wd}, {m}/{d}', '{wd}, {d}/{m}', '{wd} {d}/{m}'],
};
