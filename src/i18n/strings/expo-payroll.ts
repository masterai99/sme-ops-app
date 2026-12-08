import type { StringTable } from '../types';

// Expo 版薪資袋（密碼解鎖、確認薪資）、假期與額度、員工明細的文字。
// 新譯文尚需母語人士審閱。
export const expoPayrollStrings: StringTable = {
  // ── 薪資袋：密碼解鎖 ──
  '或用密碼解鎖': ['Or unlock with a PIN', 'Hoặc mở khóa bằng mã PIN', 'หรือปลดล็อกด้วยรหัส PIN'],
  '預設為身分證末四碼（如有自設 PIN 則用 PIN）': [
    'By default it\'s the last 4 digits of your national ID / ARC (or your own PIN if you\'ve set one)',
    'Mặc định là 4 số cuối CCCD / thẻ cư trú (nếu đã tự đặt PIN thì dùng PIN)',
    'ค่าเริ่มต้นคือเลข 4 หลักท้ายของบัตรประชาชน / บัตร ARC (ถ้าตั้ง PIN เองไว้ ให้ใช้ PIN นั้น)'
  ],
  '輸入密碼': ['Enter PIN', 'Nhập mã PIN', 'ใส่รหัส PIN'],
  '密碼解鎖': ['Unlock with PIN', 'Mở khóa bằng PIN', 'ปลดล็อกด้วย PIN'],
  '密碼錯誤，請再試一次。': [
    'Wrong PIN. Please try again.',
    'Sai mã PIN, vui lòng thử lại.',
    'รหัส PIN ไม่ถูกต้อง โปรดลองอีกครั้ง'
  ],
  '尚未設定密碼、也查無身分證資料，請聯絡人資。': [
    'No PIN has been set and we couldn\'t find your ID details. Please contact HR.',
    'Chưa đặt mã PIN và không tìm thấy thông tin giấy tờ tùy thân, vui lòng liên hệ nhân sự.',
    'ยังไม่ได้ตั้ง PIN และไม่พบข้อมูลบัตรประชาชน โปรดติดต่อฝ่ายบุคคล'
  ],
  '驗證失敗，請再試一次。': [
    'Couldn\'t verify. Please try again.',
    'Xác minh thất bại, vui lòng thử lại.',
    'ยืนยันไม่สำเร็จ โปรดลองอีกครั้ง'
  ],

  // ── 薪資袋：明細 ──
  '獎金': ['Bonus', 'Tiền thưởng', 'โบนัส'],
  '所得稅': ['Income tax', 'Thuế thu nhập', 'ภาษีเงินได้'],
  '勞退自提': [
    'Voluntary pension contribution',
    'Tự đóng quỹ hưu trí',
    'เงินสมทบบำนาญโดยสมัครใจ'
  ],
  '缺勤扣款': ['Absence deduction', 'Khấu trừ vắng mặt', 'หักขาดงาน'],
  '其他獎金／調整': ['Other bonuses / adjustments', 'Thưởng / điều chỉnh khác', 'โบนัส / ปรับปรุงอื่นๆ'],
  '其他調整': ['Other adjustments', 'Điều chỉnh khác', 'รายการปรับปรุงอื่นๆ'],
  '未定版': ['Draft', 'Chưa chốt', 'ยังไม่สรุป'],
  '薪資發布後會出現在這裡': [
    'Your payslips will show up here once they\'re released',
    'Phiếu lương sẽ hiện ở đây sau khi được phát hành',
    'สลิปเงินเดือนจะแสดงที่นี่หลังประกาศแล้ว'
  ],

  // ── 薪資袋：確認薪資 ──
  '確認薪資無誤': ['Confirm my pay is correct', 'Xác nhận lương chính xác', 'ยืนยันว่าเงินเดือนถูกต้อง'],
  '確認中…': ['Confirming…', 'Đang xác nhận…', 'กำลังยืนยัน…'],
  '已確認': ['Confirmed', 'Đã xác nhận', 'ยืนยันแล้ว'],
  // {date} 是確認的日期（YYYY-MM-DD）
  '已確認　{date}': ['Confirmed　{date}', 'Đã xác nhận　{date}', 'ยืนยันแล้ว　{date}'],
  '確認後代表你已核對這個月的薪資內容。': [
    'By confirming, you agree you\'ve checked this month\'s pay.',
    'Xác nhận nghĩa là bạn đã kiểm tra lương tháng này.',
    'การยืนยันหมายความว่าคุณได้ตรวจสอบเงินเดือนเดือนนี้แล้ว'
  ],

  // ── 假期與額度 ──
  '假期與額度': ['Leave & balances', 'Ngày phép & số dư', 'วันลาและยอดคงเหลือ'],
  '特休依到職週年期、其餘依曆年計算 · 單位：小時': [
    'Annual leave follows your service year; other types follow the calendar year · in hours',
    'Phép năm tính theo năm thâm niên, các loại khác theo năm dương lịch · đơn vị: giờ',
    'ลาพักร้อนนับตามรอบปีการทำงาน ประเภทอื่นนับตามปีปฏิทิน · หน่วย: ชั่วโมง'
  ],
  '假期總覽': ['Leave overview', 'Tổng quan ngày phép', 'ภาพรวมวันลา'],
  '總額度': ['Total', 'Tổng', 'ทั้งหมด'],
  '已用': ['Used', 'Đã dùng', 'ใช้แล้ว'],
  '剩餘': ['Left', 'Còn lại', 'คงเหลือ'],
  '各假別': ['By leave type', 'Theo loại phép', 'แยกตามประเภทการลา'],
  // 額度列右側的剩餘數，後面接「 / 總數 單位」
  '剩 {n}': ['{n} left', 'Còn {n}', 'เหลือ {n}'],
  '期間尚未生效': ['Not in effect yet', 'Chưa có hiệu lực', 'ยังไม่มีผล'],
  '期間尚未生效（{date} 起）': [
    'Not in effect yet (starts {date})',
    'Chưa có hiệu lực (từ {date})',
    'ยังไม่มีผล (เริ่ม {date})'
  ],
  // {unit} 是「小時」或「天」
  '簽核中 {pending} {unit} · 可申請 {canApply} {unit}': [
    '{pending} {unit} in approval · {canApply} {unit} available',
    'Đang duyệt {pending} {unit} · Còn xin được {canApply} {unit}',
    'รออนุมัติ {pending} {unit} · ขอได้อีก {canApply} {unit}'
  ],
  '簽核中 {n} 小時': ['{n} h in approval', 'Đang duyệt {n} giờ', 'รออนุมัติ {n} ชม.'],
  '可休時數 = 總額度 − 已用 − 簽核中;實際以人資核定為準。': [
    'Hours available = total − used − in approval. HR confirms the final numbers.',
    'Số giờ còn nghỉ = tổng − đã dùng − đang duyệt; số thực tế do nhân sự xác nhận.',
    'ชั่วโมงที่ลาได้ = ทั้งหมด − ใช้แล้ว − รออนุมัติ ตัวเลขจริงยึดตามที่ฝ่ายบุคคลยืนยัน'
  ],

  // ── 員工明細 ──
  '基本資料': ['Basic info', 'Thông tin cơ bản', 'ข้อมูลพื้นฐาน'],
  '員工編號': ['Employee ID', 'Mã nhân viên', 'รหัสพนักงาน'],
  '職位': ['Position', 'Chức vụ', 'ตำแหน่ง'],
  '部門': ['Department', 'Bộ phận', 'แผนก'],
  '到職日': ['Start date', 'Ngày vào làm', 'วันเริ่มงาน'],
  '性別': ['Gender', 'Giới tính', 'เพศ'],
  '國籍': ['Nationality', 'Quốc tịch', 'สัญชาติ'],
  '直屬主管': ['Direct manager', 'Quản lý trực tiếp', 'หัวหน้างานโดยตรง'],
  '聯絡方式': ['Contact', 'Liên hệ', 'ช่องทางติดต่อ'],
  '電話': ['Phone', 'Điện thoại', 'โทรศัพท์'],
  '緊急聯絡人': ['Emergency contact', 'Người liên hệ khẩn cấp', 'ผู้ติดต่อกรณีฉุกเฉิน'],
  '姓名': ['Name', 'Họ tên', 'ชื่อ'],
  '讀不到完整人事資料（需要員工資料權限，或此員不在你的組織）。': [
    'Couldn\'t load the full employee record (you need employee data access, or this person isn\'t in your organization).',
    'Không tải được đầy đủ hồ sơ nhân sự (cần quyền xem dữ liệu nhân viên, hoặc người này không thuộc tổ chức của bạn).',
    'โหลดข้อมูลพนักงานทั้งหมดไม่ได้ (ต้องมีสิทธิ์ดูข้อมูลพนักงาน หรือพนักงานคนนี้ไม่ได้อยู่ในองค์กรของคุณ)'
  ],
};
