import type { StringTable } from '../types';

// Expo 版才有的文字（教育訓練、薪資、福利、公司文件、假期額度）。Flutter 版的表裡已有的詞不要再定義一次 ——
// 先在其他表找，查得到就直接用同一個中文鍵。
// 新譯文尚需母語人士審閱。
export const expoMeStrings: StringTable = {
  // ── 薪資袋 ──
  // Flutter 版只說「生物辨識」；Expo 版會檢查螢幕鎖，所以多了「或螢幕鎖」
  '這支手機目前無法使用生物辨識或螢幕鎖。': [
    'Biometrics and screen lock aren\'t available on this phone right now.',
    'Điện thoại này hiện không dùng được sinh trắc học hoặc khóa màn hình.',
    'โทรศัพท์นี้ใช้การสแกนลายนิ้วมือ/ใบหน้าหรือล็อกหน้าจอไม่ได้ในขณะนี้'
  ],

  // ── 假期額度 ──
  // 兼職的特休以小時計，所以比 Flutter 版多了「／時數」
  '實際可請天數／時數以人資核定為準。': [
    'HR confirms the final number of leave days or hours.',
    'Số ngày/giờ nghỉ thực tế do bộ phận nhân sự xác nhận.',
    'จำนวนวัน/ชั่วโมงลาจริงยึดตามที่ฝ่ายบุคคลยืนยัน'
  ],

  // ── 教育訓練 ──
  '可報名課程': ['Open courses', 'Khóa học đang mở', 'หลักสูตรที่เปิดรับ'],
  '我的課程': ['My courses', 'Khóa học của tôi', 'หลักสูตรของฉัน'],
  '目前沒有開放的課程': [
    'No courses open right now',
    'Hiện chưa có khóa học nào mở',
    'ขณะนี้ยังไม่มีหลักสูตรที่เปิดรับ'
  ],
  '有新課程時會出現在這裡': [
    'New courses will show up here',
    'Khóa học mới sẽ hiện ở đây',
    'หลักสูตรใหม่จะแสดงที่นี่'
  ],
  '報名這門課？': ['Sign up for this course?', 'Đăng ký khóa học này?', 'สมัครหลักสูตรนี้ไหม?'],
  '報名': ['Sign up', 'Đăng ký', 'สมัคร'],
  '已報名': ['Signed up', 'Đã đăng ký', 'สมัครแล้ว'],
  // 課程卡上的報名人數，{count} 是「12」或「12/30」
  '已報名 {count}': ['{count} signed up', 'Đã đăng ký {count}', 'สมัครแล้ว {count}'],
  // 報名失敗 在 expo-requests.ts（api.ts 也會回這句）
  '必修': ['Required', 'Bắt buộc', 'บังคับ'],
  '進行中': ['In progress', 'Đang thực hiện', 'กำลังดำเนินการ'],
  '未通過': ['Not passed', 'Chưa đạt', 'ไม่ผ่าน'],
  '總時數': ['Total hours', 'Tổng số giờ', 'ชั่วโมงรวม'],
  '成績 {score}': ['Score {score}', 'Điểm {score}', 'คะแนน {score}'],
  '完成 {date}': ['Completed {date}', 'Hoàn thành {date}', 'เรียนจบ {date}'],
  '還沒有報名任何課程': [
    'You haven\'t signed up for any courses yet',
    'Bạn chưa đăng ký khóa học nào',
    'คุณยังไม่ได้สมัครหลักสูตรใดๆ'
  ],
  '到「可報名課程」選一門開始': [
    'Pick one from "Open courses" to get started',
    'Chọn một khóa trong "Khóa học đang mở" để bắt đầu',
    'เลือกหลักสูตรจาก "หลักสูตรที่เปิดรับ" เพื่อเริ่มต้น'
  ],

  // ── 我的福利 ──
  '福利': ['Benefit', 'Phúc lợi', 'สวัสดิการ'],
  '假期福利': ['Leave benefits', 'Phúc lợi ngày nghỉ', 'สวัสดิการวันลา'],
  '獎金與補助': ['Bonuses & subsidies', 'Thưởng & trợ cấp', 'โบนัสและเงินช่วยเหลือ'],
  '還沒有額外福利': [
    'No extra benefits yet',
    'Chưa có phúc lợi thêm',
    'ยังไม่มีสวัสดิการเพิ่มเติม'
  ],
  '公司核定的福利會出現在這裡': [
    'Benefits approved by the company will show up here',
    'Phúc lợi được công ty duyệt sẽ hiện ở đây',
    'สวัสดิการที่บริษัทอนุมัติจะแสดงที่นี่'
  ],

  // ── 公司文件 ──
  '全部': ['All', 'Tất cả', 'ทั้งหมด'],
  '還沒有文件': ['No documents yet', 'Chưa có tài liệu', 'ยังไม่มีเอกสาร'],
  '公司上傳後會出現在這裡': [
    'They\'ll show up here once the company uploads them',
    'Sẽ hiện ở đây sau khi công ty tải lên',
    'จะแสดงที่นี่เมื่อบริษัทอัปโหลดแล้ว'
  ],
};
