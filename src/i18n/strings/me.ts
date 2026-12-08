// 從 Flutter 版 lib/core/i18n/strings/me.dart 轉過來 —— 譯文逐字沿用，兩邊改一邊時記得同步。
import type { StringTable } from '../types';

// 中文原文 → (English, Tiếng Việt, ไทย)。共用詞彙在 common.ts，這裡不要重複定義。
export const meStrings: StringTable = {
  // ── 假期額度 ──
  '假期額度': ['Leave balance', 'Số ngày phép', 'วันลาคงเหลือ'],
  '依到職日與年度週年期計算': [
    'Based on your start date and service year',
    'Tính theo ngày vào làm và năm thâm niên',
    'คำนวณตามวันเริ่มงานและรอบปีการทำงาน'
  ],
  '其他假別': ['Other leave types', 'Loại phép khác', 'ประเภทการลาอื่นๆ'],
  '剩 {left} 天　/　共 {total} 天': [
    '{left} of {total} days left',
    'Còn {left} / {total} ngày',
    'เหลือ {left} จาก {total} วัน'
  ],
  '還沒有額度資料': [
    'No leave balance yet',
    'Chưa có dữ liệu ngày phép',
    'ยังไม่มีข้อมูลวันลา'
  ],
  '到職滿半年後才會有特休': [
    'Annual leave starts after 6 months of work',
    'Phép năm có sau khi làm đủ 6 tháng',
    'จะมีวันลาพักร้อนเมื่อทำงานครบ 6 เดือน'
  ],
  '實際可請天數以人資核定為準。': [
    'HR confirms the final number of leave days.',
    'Số ngày nghỉ thực tế do bộ phận nhân sự xác nhận.',
    'จำนวนวันลาจริงยึดตามที่ฝ่ายบุคคลยืนยัน'
  ],
  '年資 {n} 年': ['{n} yrs of service', '{n} năm thâm niên', 'อายุงาน {n} ปี'],
  '可休': ['available', 'còn được nghỉ', 'ลาได้'],
  '共 {total}　·　已用 {used}': [
    'Total {total} · Used {used}',
    'Tổng {total} · Đã dùng {used}',
    'ทั้งหมด {total} · ใช้แล้ว {used}'
  ],
  '{date} 到期': ['Expires {date}', 'Hết hạn {date}', 'หมดอายุ {date}'],
  '已排定 {n} 小時': ['{n} h scheduled', 'Đã xếp {n} giờ', 'จัดไว้แล้ว {n} ชม.'],
  '有 {count} 筆 30 天內到期，共 {hours} 小時': [
    '{count} entries expire within 30 days ({hours} h in total)',
    'Có {count} khoản hết hạn trong 30 ngày, tổng {hours} giờ',
    'มี {count} รายการจะหมดอายุภายใน 30 วัน รวม {hours} ชม.'
  ],
  '{date} 加班': ['Overtime {date}', 'Tăng ca {date}', 'ทำงานล่วงเวลา {date}'],
  '剩 {n} 小時': ['{n} h left', 'Còn {n} giờ', 'เหลือ {n} ชม.'],

  // ── 出勤紀錄 ──
  '出勤紀錄': ['Attendance records', 'Lịch sử chuyên cần', 'ประวัติการเข้างาน'],
  '打卡與班表對照': [
    'Clock times compared with your shifts',
    'Đối chiếu giờ chấm công với ca làm',
    'เทียบเวลาลงเวลากับกะงาน'
  ],
  '這個月還沒有打卡紀錄': [
    'No clock records this month',
    'Tháng này chưa có dữ liệu chấm công',
    'เดือนนี้ยังไม่มีการลงเวลา'
  ],
  '打卡後會出現在這裡': [
    'Your clock-ins will show up here',
    'Sau khi chấm công sẽ hiện ở đây',
    'เมื่อลงเวลาแล้วจะแสดงที่นี่'
  ],
  '出勤天數': ['Days worked', 'Ngày đi làm', 'วันทำงาน'],
  '總工時': ['Total hours', 'Tổng giờ làm', 'ชั่วโมงรวม'],
  '次': ['times', 'lần', 'ครั้ง'],
  '未打卡': ['No punch', 'Chưa chấm công', 'ยังไม่ได้ลงเวลา'],
  '班表 {shift}': ['Shift {shift}', 'Ca {shift}', 'กะ {shift}'],

  // ── 我的申請進度 ──
  '我的申請進度': ['My request status', 'Tiến độ đơn của tôi', 'สถานะคำขอของฉัน'],
  '我送出的單': ['Requests I sent', 'Đơn tôi đã gửi', 'คำขอที่ฉันส่ง'],
  '還沒有送出任何單': [
    'You haven\'t sent any requests yet',
    'Bạn chưa gửi đơn nào',
    'คุณยังไม่ได้ส่งคำขอใดๆ'
  ],
  '從「＋申請」送出後會出現在這裡': [
    'Requests you send with the + button show up here',
    'Đơn gửi từ nút + sẽ hiện ở đây',
    'คำขอที่ส่งจากปุ่ม + จะแสดงที่นี่'
  ],
  '已結案': ['Closed', 'Đã kết thúc', 'ปิดแล้ว'],
  '收合': ['Hide', 'Thu gọn', 'ซ่อน'],
  '看簽核進度': ['View approval steps', 'Xem tiến độ duyệt', 'ดูขั้นตอนการอนุมัติ'],
  '簽核鏈讀取失敗': [
    'Couldn\'t load approval steps',
    'Không tải được tiến độ duyệt',
    'โหลดขั้นตอนการอนุมัติไม่สำเร็จ'
  ],
  '這張單沒有簽核鏈紀錄': [
    'No approval steps for this request',
    'Đơn này không có bước duyệt nào',
    'คำขอนี้ไม่มีขั้นตอนการอนุมัติ'
  ],

  // ── 「我的」功能總覽 ──
  '你有權限的功能': [
    'Features you can use',
    'Các chức năng bạn được dùng',
    'ฟังก์ชันที่คุณใช้ได้'
  ],
  '權限清單不完整，部分功能可能未顯示': [
    'Permission list incomplete, some features may be hidden',
    'Danh sách quyền chưa đầy đủ, có thể thiếu một số chức năng',
    'รายการสิทธิ์ไม่ครบ บางฟังก์ชันอาจไม่แสดง'
  ],
  '學習與文件': ['Learning & documents', 'Học tập & tài liệu', 'การเรียนรู้และเอกสาร'],
  '我的福利': ['My benefits', 'Phúc lợi của tôi', 'สวัสดิการของฉัน'],
  '我的班表': ['My schedule', 'Lịch làm của tôi', 'ตารางกะของฉัน'],
  '待認領代班': ['Open shifts to cover', 'Ca cần người làm thay', 'กะที่รอคนแทน'],
  '打卡異常': ['Clock exceptions', 'Chấm công bất thường', 'การลงเวลาผิดปกติ'],
  '公司文件': ['Company documents', 'Tài liệu công ty', 'เอกสารบริษัท'],
  '教育訓練': ['Training', 'Đào tạo', 'การฝึกอบรม'],
  '團隊出勤': ['Team attendance', 'Chuyên cần của nhóm', 'การเข้างานของทีม'],
  '排班管理': ['Schedule management', 'Quản lý xếp ca', 'จัดการกะงาน'],
  '人事管理': ['HR management', 'Quản lý nhân sự', 'จัดการงานบุคคล'],
  '員工資料': ['Employee records', 'Hồ sơ nhân viên', 'ข้อมูลพนักงาน'],
  '招募': ['Recruiting', 'Tuyển dụng', 'การสรรหาพนักงาน'],
  '「{label}」還沒搬進 App，目前請先用 LINE 的 LIFF 操作': [
    '"{label}" isn\'t in the app yet. Please use it in LINE (LIFF) for now',
    '"{label}" chưa có trong app, tạm thời vui lòng dùng trên LINE (LIFF)',
    '"{label}" ยังไม่มีในแอป ตอนนี้กรุณาใช้ผ่าน LINE (LIFF) ไปก่อน'
  ],
};
