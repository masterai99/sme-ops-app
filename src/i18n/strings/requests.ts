// 從 Flutter 版 lib/core/i18n/strings/requests.dart 轉過來 —— 譯文逐字沿用，兩邊改一邊時記得同步。
import type { StringTable } from '../types';

// 中文原文 → (English, Tiếng Việt, ไทย)。共用詞彙在 common.ts，這裡不要重複定義。
export const requestsStrings: StringTable = {
  // ── 單據目錄（form_catalog.dart）的一行說明 ──
  '送出前先算額度，不夠會當場擋下': [
    'Checks your balance first and stops you right away if it\'s not enough',
    'Kiểm tra số phép còn lại trước, không đủ sẽ bị chặn ngay',
    'ตรวจสิทธิ์การลาก่อนส่ง ถ้าไม่พอจะส่งไม่ได้ทันที'
  ],
  '接近每月 46 小時上限時會提醒': [
    'Reminds you when you near the 46-hour monthly limit',
    'Nhắc bạn khi gần đến giới hạn 46 giờ mỗi tháng',
    'แจ้งเตือนเมื่อใกล้ถึงเพดาน 46 ชั่วโมงต่อเดือน'
  ],
  '忘記打卡、打錯時間': [
    'Forgot to clock in/out, or punched the wrong time',
    'Quên chấm công hoặc chấm sai giờ',
    'ลืมลงเวลา หรือลงเวลาผิด'
  ],
  '店方安排提早下班，不計早退': [
    'Store-arranged early finish, not counted as leaving early',
    'Cửa hàng cho về sớm, không tính là về sớm',
    'สาขาให้เลิกงานก่อนเวลา ไม่นับเป็นกลับก่อนเวลา'
  ],
  '下個月希望休哪幾天': [
    'Which days you\'d like off next month',
    'Tháng sau bạn muốn nghỉ những ngày nào',
    'เดือนหน้าอยากหยุดวันไหนบ้าง'
  ],
  '找同店同事互換': [
    'Swap with a coworker at the same store',
    'Đổi ca với đồng nghiệp cùng cửa hàng',
    'แลกกะกับเพื่อนร่วมงานสาขาเดียวกัน'
  ],

  // ── 表單頂端的提醒（form_engine.dart 的 note） ──
  '送出後主管會收到通知。特休、病假等額度不足時會被擋下。': [
    'Your manager is notified when you submit. If your annual leave, sick leave or other balance isn\'t enough, the request is blocked.',
    'Sau khi gửi, quản lý sẽ nhận được thông báo. Nếu không đủ số ngày phép năm, nghỉ ốm…, đơn sẽ bị chặn.',
    'เมื่อส่งแล้ว หัวหน้าจะได้รับการแจ้งเตือน หากสิทธิ์ลาพักร้อน ลาป่วย ฯลฯ ไม่พอ จะส่งคำขอไม่ได้'
  ],
  '每月加班上限 46 小時。接近上限時主管會特別留意。': [
    'Overtime is capped at 46 hours a month. Your manager keeps a close eye as you near the limit.',
    'Tăng ca tối đa 46 giờ mỗi tháng. Khi gần đến giới hạn, quản lý sẽ đặc biệt lưu ý.',
    'ทำงานล่วงเวลาได้ไม่เกิน 46 ชั่วโมงต่อเดือน เมื่อใกล้ถึงเพดาน หัวหน้าจะดูแลเป็นพิเศษ'
  ],
  '一次補一個時段。上班和下班都要補的話，請分兩筆送出。': [
    'One punch per request. If you missed both clock-in and clock-out, submit two requests.',
    'Mỗi đơn chỉ bổ sung một lần chấm công. Nếu thiếu cả vào ca và tan ca, hãy gửi hai đơn riêng.',
    'แก้ไขได้ครั้งละหนึ่งรายการ หากต้องแก้ทั้งเข้างานและออกงาน กรุณาส่งแยกเป็นสองรายการ'
  ],
  '店方安排的提早下班才登記，登記後該時段不計早退。': [
    'Only register early finishes arranged by the store. That time then won\'t count as leaving early.',
    'Chỉ đăng ký khi cửa hàng sắp xếp cho về sớm. Sau khi đăng ký, khoảng thời gian đó không tính là về sớm.',
    'บันทึกเฉพาะกรณีที่สาขาให้เลิกงานก่อนเวลา เมื่อบันทึกแล้ว ช่วงเวลานั้นจะไม่นับเป็นกลับก่อนเวลา'
  ],
  '送出後會依簽核鏈往上送，核准前都還可以撤回。': [
    'After you submit, it goes up the approval chain. You can withdraw it any time before it\'s approved.',
    'Sau khi gửi, đơn sẽ được chuyển lần lượt lên các cấp duyệt. Trước khi được duyệt, bạn vẫn có thể rút lại.',
    'เมื่อส่งแล้ว คำขอจะถูกส่งต่อตามลำดับผู้อนุมัติ และยังถอนคืนได้ก่อนได้รับอนุมัติ'
  ],
  '育嬰留停等依法有最短／最長期間，核准後以人資確認為準。': [
    'Parental leave and similar cases have legal minimum/maximum periods. After approval, HR confirms the final dates.',
    'Tạm nghỉ chăm con nhỏ và các trường hợp tương tự có thời gian tối thiểu/tối đa theo luật. Sau khi duyệt, bộ phận nhân sự sẽ xác nhận lần cuối.',
    'การลาเลี้ยงดูบุตรและกรณีอื่นๆ มีระยะเวลาขั้นต่ำ/สูงสุดตามกฎหมาย หลังอนุมัติแล้ว ให้ยึดตามที่ฝ่ายบุคคลยืนยัน'
  ],
  '調店、調職、調薪都走這張單。只填會變動的欄位即可。': [
    'Use this form for store transfers, position changes and pay changes. Only fill in the fields that change.',
    'Dùng đơn này để chuyển cửa hàng, đổi chức vụ hoặc điều chỉnh lương. Chỉ cần điền các mục có thay đổi.',
    'ใช้แบบฟอร์มนี้สำหรับย้ายสาขา เปลี่ยนตำแหน่ง และปรับเงินเดือน กรอกเฉพาะช่องที่มีการเปลี่ยนแปลง'
  ],

  // ── 欄位名稱 ──
  '假別': ['Leave type', 'Loại phép', 'ประเภทการลา'],
  '加班日期': ['Overtime date', 'Ngày tăng ca', 'วันที่ทำงานล่วงเวลา'],
  '時數': ['Hours', 'Số giờ', 'จำนวนชั่วโมง'],
  '結算方式': ['Paid as', 'Hình thức nhận', 'รูปแบบการชดเชย'],
  '加班門市': ['Overtime store', 'Cửa hàng tăng ca', 'สาขาที่ทำงานล่วงเวลา'],
  '加班原因': ['Overtime reason', 'Lý do tăng ca', 'เหตุผลที่ทำงานล่วงเวลา'],
  '補打卡日期': ['Date of missed punch', 'Ngày cần bổ sung', 'วันที่ต้องแก้ไขการลงเวลา'],
  '補哪一筆': ['Which punch', 'Bổ sung lần nào', 'แก้ไขรายการไหน'],
  '正確時間': ['Correct time', 'Giờ đúng', 'เวลาที่ถูกต้อง'],
  // '打卡模式' 由 clock.dart 定義（補打卡表單同一個詞，共用那邊的翻法）
  '員工': ['Employee', 'Nhân viên', 'พนักงาน'],
  '提早起': ['Early finish from', 'Về sớm từ', 'เลิกก่อนเวลาตั้งแต่'],
  '提早迄': ['Early finish until', 'Về sớm đến', 'เลิกก่อนเวลาถึง'],
  '預計離職日': ['Planned last day', 'Ngày dự kiến nghỉ việc', 'วันที่คาดว่าจะลาออก'],
  '離職原因': ['Reason for leaving', 'Lý do nghỉ việc', 'เหตุผลที่ลาออก'],
  '交接事項': ['Handover notes', 'Nội dung bàn giao', 'งานที่ต้องส่งมอบ'],
  '預計復職日': ['Planned return date', 'Ngày dự kiến đi làm lại', 'วันที่คาดว่าจะกลับมาทำงาน'],
  '異動類型': ['Change type', 'Loại điều chuyển', 'ประเภทการโยกย้าย'],
  '生效日': ['Effective date', 'Ngày hiệu lực', 'วันที่มีผล'],
  '新門市': ['New store', 'Cửa hàng mới', 'สาขาใหม่'],
  '新職位': ['New position', 'Chức vụ mới', 'ตำแหน่งใหม่'],
  '新部門': ['New department', 'Bộ phận mới', 'แผนกใหม่'],
  '新本薪': ['New base pay', 'Lương cơ bản mới', 'เงินเดือนพื้นฐานใหม่'],
  '原因說明': ['Reason details', 'Giải thích lý do', 'คำอธิบายเหตุผล'],

  // ── 欄位提示 ──
  '同一天就填一樣': [
    'For a single day, use the start date',
    'Nghỉ một ngày thì điền giống ngày bắt đầu',
    'ถ้าลาวันเดียว ให้กรอกวันเดียวกับวันที่เริ่ม'
  ],
  '請整天可留空': [
    'Leave blank for a full day',
    'Để trống nếu nghỉ cả ngày',
    'เว้นว่างได้ถ้าลาทั้งวัน'
  ],
  '補休送出後不能改成加班費': [
    'Once submitted as comp time, it can\'t be changed to overtime pay',
    'Đã gửi dạng nghỉ bù thì không đổi sang tiền tăng ca được',
    'ถ้าส่งเป็นวันหยุดชดเชยแล้ว จะเปลี่ยนเป็นค่าล่วงเวลาไม่ได้'
  ],
  '例 15:00': ['e.g. 15:00', 'VD: 15:00', 'เช่น 15:00'],
  '手上的工作、帳號、鑰匙…': [
    'Current tasks, accounts, keys…',
    'Công việc đang làm, tài khoản, chìa khóa…',
    'งานที่ทำอยู่ บัญชี กุญแจ…'
  ],
  // 新本薪欄位的單位，單獨顯示在輸入框右側；與 common 的 '{n} 元' 同一寫法
  '元': ['NT$', 'NT$', 'NT$'],

  // ── 選項 ──
  '加班費': ['Overtime pay', 'Tiền tăng ca', 'ค่าล่วงเวลา'],
  '個人因素': ['Personal reasons', 'Lý do cá nhân', 'เหตุผลส่วนตัว'],
  '生涯規劃': ['Career plans', 'Định hướng nghề nghiệp', 'วางแผนเส้นทางอาชีพ'],
  '薪資待遇': ['Pay and benefits', 'Lương và đãi ngộ', 'ค่าตอบแทนและสวัสดิการ'],
  '工作環境': ['Work environment', 'Môi trường làm việc', 'สภาพแวดล้อมการทำงาน'],
  '健康因素': ['Health reasons', 'Lý do sức khỏe', 'เหตุผลด้านสุขภาพ'],
  '育嬰留停': [
    'Parental leave (unpaid)',
    'Tạm nghỉ không lương chăm con',
    'ลาพักงานเพื่อเลี้ยงดูบุตร'
  ],
  '兵役': ['Military service', 'Nghĩa vụ quân sự', 'รับราชการทหาร'],
  '進修': ['Further study', 'Học thêm', 'ศึกษาต่อ'],
  '調店': ['Store transfer', 'Chuyển cửa hàng', 'ย้ายสาขา'],
  '調職': ['Position change', 'Đổi chức vụ', 'เปลี่ยนตำแหน่ง'],
  '調薪': ['Pay change', 'Điều chỉnh lương', 'ปรับเงินเดือน'],

  // ── 表單畫面（form_page.dart） ──
  '選填': ['Optional', 'Không bắt buộc', 'ไม่บังคับ'],
  '請填寫「{label}」': [
    'Please fill in "{label}"',
    'Vui lòng điền "{label}"',
    'กรุณากรอก "{label}"'
  ],
  '{title}已送出，等待簽核': [
    '{title} submitted, awaiting approval',
    'Đã gửi: {title}, đang chờ duyệt',
    'ส่งแล้ว: {title} รอการอนุมัติ'
  ],
  '選擇日期': ['Select date', 'Chọn ngày', 'เลือกวันที่'],
  '選擇時間': ['Select time', 'Chọn giờ', 'เลือกเวลา'],
  '請選擇': ['Please select', 'Vui lòng chọn', 'กรุณาเลือก'],
  '載入門市中…': ['Loading stores…', 'Đang tải cửa hàng…', 'กำลังโหลดสาขา…'],
  '載入中…': ['Loading…', 'Đang tải…', 'กำลังโหลด…'],
  '選項讀取失敗': [
    'Couldn\'t load options',
    'Không tải được danh sách',
    'โหลดตัวเลือกไม่สำเร็จ'
  ],
  '沒有可選項目': ['No options available', 'Không có mục nào để chọn', 'ไม่มีตัวเลือก'],

  // ── 申請入口（requests_page.dart） ──
  '只顯示你有權限送的單': [
    'Only forms you\'re allowed to submit are shown',
    'Chỉ hiện các đơn bạn được phép gửi',
    'แสดงเฉพาะคำขอที่คุณมีสิทธิ์ส่ง'
  ],
  '施工中': ['Coming soon', 'Sắp có', 'เร็วๆ นี้'],
  '「{title}」還沒搬進 App，目前請先用 LINE 操作': [
    '"{title}" isn\'t in the app yet. Please use LINE for now.',
    '"{title}" chưa có trong ứng dụng. Hiện tại vui lòng dùng LINE.',
    '"{title}" ยังไม่มีในแอป ตอนนี้กรุณาทำผ่าน LINE ไปก่อน'
  ],

  // ── 送出錯誤（core/data/api.dart） ──
  '送出失敗：{e}': ['Submission failed: {e}', 'Gửi thất bại: {e}', 'ส่งไม่สำเร็จ: {e}'],
};
