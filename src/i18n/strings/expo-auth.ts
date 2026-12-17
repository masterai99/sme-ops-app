import type { StringTable } from '../types';

// Expo 版登入／綁定、登出、通知列表、分頁列、簽核鏈時間軸的文字。
// 新譯文尚需母語人士審閱。
export const expoAuthStrings: StringTable = {
  // ── 登入／自助綁定（login.tsx）──
  // 「公司統編」= 台灣 8 碼營利事業統一編號；移工未必聽過，譯文寫明是公司的 8 碼稅籍編號
  'LINE 登入需要正式版 App（dev build）才能使用；\nExpo Go 收不到 LINE 原生登入。開發中請用下方手動登入。': [
    'LINE sign-in only works in a dev build of the app.\nExpo Go can\'t receive native LINE sign-in. Use the manual sign-in below while developing.',
    'Đăng nhập LINE chỉ dùng được trên bản dev build của ứng dụng.\nExpo Go không nhận được đăng nhập LINE gốc. Khi phát triển, hãy dùng đăng nhập thủ công bên dưới.',
    'การเข้าสู่ระบบด้วย LINE ใช้ได้เฉพาะแอปเวอร์ชัน dev build\nExpo Go รับการเข้าสู่ระบบ LINE แบบเนทีฟไม่ได้ ระหว่างพัฒนาให้ใช้การเข้าสู่ระบบแบบกรอกเองด้านล่าง'
  ],
  '請輸入 8 碼公司統編': [
    'Enter your company\'s 8-digit tax ID',
    'Vui lòng nhập mã số thuế công ty (8 số)',
    'กรุณากรอกเลขประจำตัวผู้เสียภาษีของบริษัท (8 หลัก)'
  ],
  '找到多位同名員工，請點選你本人：': [
    'Several employees have this name. Tap the one that\'s you:',
    'Có nhiều nhân viên trùng tên. Hãy chọn đúng bạn:',
    'พบพนักงานชื่อเดียวกันหลายคน กรุณาแตะเลือกชื่อที่เป็นคุณ:'
  ],
  '查不到這個統編的公司，請確認公司統編是否正確。': [
    'No company found with this tax ID. Please check the number.',
    'Không tìm thấy công ty với mã số thuế này. Vui lòng kiểm tra lại.',
    'ไม่พบบริษัทที่ใช้เลขประจำตัวผู้เสียภาษีนี้ กรุณาตรวจสอบเลขอีกครั้ง'
  ],
  '這家公司查不到在職員工「{name}」。\n請確認姓名是否正確，或聯絡人資協助。': [
    'No current employee named "{name}" was found at this company.\nPlease check the name, or ask HR for help.',
    'Không tìm thấy nhân viên đang làm việc tên "{name}" ở công ty này.\nVui lòng kiểm tra lại tên, hoặc nhờ phòng nhân sự hỗ trợ.',
    'ไม่พบพนักงานชื่อ "{name}" ในบริษัทนี้\nกรุณาตรวจสอบชื่อ หรือติดต่อฝ่ายบุคคล'
  ],
  '請輸入你的姓名': ['Please enter your name', 'Vui lòng nhập họ tên của bạn', 'กรุณากรอกชื่อของคุณ'],
  '綁定失敗，請稍後再試': [
    'Linking failed. Please try again later.',
    'Liên kết thất bại. Vui lòng thử lại sau.',
    'ผูกบัญชีไม่สำเร็จ กรุณาลองใหม่ภายหลัง'
  ],
  '綁定員工資料': ['Link your employee profile', 'Liên kết hồ sơ nhân viên', 'ผูกข้อมูลพนักงาน'],
  '第一次使用 —— 輸入公司統編 + 你的姓名完成綁定，之後用這個 LINE 就能直接登入。': [
    'First time here? Enter your company\'s tax ID and your name to link your account. After that, just sign in with this LINE account.',
    'Lần đầu sử dụng? Nhập mã số thuế công ty và họ tên của bạn để liên kết. Sau đó chỉ cần đăng nhập bằng LINE này.',
    'ใช้งานครั้งแรก? กรอกเลขประจำตัวผู้เสียภาษีของบริษัทและชื่อของคุณเพื่อผูกบัญชี ครั้งต่อไปเข้าสู่ระบบด้วย LINE นี้ได้เลย'
  ],
  '公司統編（8 碼）': [
    'Company tax ID (8 digits)',
    'Mã số thuế công ty (8 số)',
    'เลขประจำตัวผู้เสียภาษีของบริษัท (8 หลัก)'
  ],
  '查詢公司中…': ['Looking up company…', 'Đang tìm công ty…', 'กำลังค้นหาบริษัท…'],
  '公司：{name}': ['Company: {name}', 'Công ty: {name}', 'บริษัท: {name}'],
  '查不到這個統編的公司': [
    'No company found with this tax ID',
    'Không tìm thấy công ty với mã số thuế này',
    'ไม่พบบริษัทที่ใช้เลขนี้'
  ],
  '你的姓名（與公司名冊相同）': [
    'Your name (as on the company roster)',
    'Họ tên của bạn (giống trong danh sách công ty)',
    'ชื่อของคุณ (ตามที่อยู่ในรายชื่อของบริษัท)'
  ],
  '綁定並登入': ['Link and sign in', 'Liên kết và đăng nhập', 'ผูกบัญชีและเข้าสู่ระบบ'],
  '換一個帳號登入': ['Sign in with another account', 'Đăng nhập bằng tài khoản khác', 'เข้าสู่ระบบด้วยบัญชีอื่น'],
  '開發模式 · 手動輸入身分': [
    'Dev mode · enter identity manually',
    'Chế độ phát triển · nhập danh tính thủ công',
    'โหมดนักพัฒนา · กรอกตัวตนเอง'
  ],
  'LINE User ID（U 開頭 33 碼）': [
    'LINE User ID (33 characters, starts with U)',
    'LINE User ID (33 ký tự, bắt đầu bằng U)',
    'LINE User ID (33 ตัวอักษร ขึ้นต้นด้วย U)'
  ],
  '以此身分登入': ['Sign in as this user', 'Đăng nhập bằng danh tính này', 'เข้าสู่ระบบด้วยตัวตนนี้'],

  // ── 登出（more.tsx）──
  '登出後要重新用 LINE 登入才能使用。': [
    'After signing out, you\'ll need to sign in with LINE again.',
    'Sau khi đăng xuất, bạn cần đăng nhập lại bằng LINE để sử dụng.',
    'หลังออกจากระบบ ต้องเข้าสู่ระบบด้วย LINE ใหม่จึงจะใช้งานได้'
  ],

  // ── 分頁列（tab-bar.tsx）──
  '簽核': ['Approvals', 'Duyệt', 'อนุมัติ'],

  // ── 簽核鏈時間軸（kit.tsx）──
  '{n} 分': ['{n} min', '{n} phút', '{n} นาที'],
  '停留 {d}': ['Waited {d}', 'Chờ {d}', 'รอ {d}'],

  // ── 通知（inbox.tsx）──
  '{n} 則未讀': ['{n} unread', '{n} chưa đọc', 'ยังไม่อ่าน {n} รายการ'],
  'LINE 收到的通知都會落在這': [
    'Notifications you get on LINE also show up here',
    'Thông báo nhận qua LINE cũng sẽ hiện ở đây',
    'การแจ้งเตือนที่ได้รับทาง LINE จะแสดงที่นี่ด้วย'
  ],
  '處理中…': ['Working…', 'Đang xử lý…', 'กำลังดำเนินการ…'],
  '全部標已讀': ['Mark all as read', 'Đánh dấu đã đọc tất cả', 'ทำเป็นอ่านแล้วทั้งหมด'],
  '最新通知': ['Latest', 'Mới nhất', 'ล่าสุด'],
  '審核結果、被指派的工作、到期提醒等會出現在這裡': [
    'Approval results, tasks assigned to you and due-date reminders will show here',
    'Kết quả duyệt, việc được giao và nhắc hạn sẽ hiện ở đây',
    'ผลการอนุมัติ งานที่ได้รับมอบหมาย และการเตือนครบกำหนดจะแสดงที่นี่'
  ],
  '剛剛': ['Just now', 'Vừa xong', 'เมื่อสักครู่'],
  '{n} 分鐘前': ['{n}m ago', '{n} phút trước', '{n} นาทีที่แล้ว'],
  '{n} 天前': ['{n}d ago', '{n} ngày trước', '{n} วันที่แล้ว'],
  // ── 刪除帳號（封存 LINE 綁定） ──
  '刪除帳號': ['Delete account', 'Xóa tài khoản', 'ลบบัญชี'],
  '刪除帳號？': ['Delete your account?', 'Xóa tài khoản?', 'ลบบัญชีของคุณใช่ไหม'],
  '刪除後，這個 LINE 帳號將無法再登入 App，也不能自行重新綁定。依勞動法規，公司仍會保留你的人事、出勤與薪資紀錄。如需恢復，請聯絡人資。': [
    'After deleting, this LINE account can no longer sign in to the app or be linked again by yourself. Under labor law, your company still keeps your HR, attendance and payroll records. To restore access, contact HR.',
    'Sau khi xóa, tài khoản LINE này sẽ không thể đăng nhập ứng dụng và bạn cũng không thể tự liên kết lại. Theo luật lao động, công ty vẫn lưu hồ sơ nhân sự, chấm công và lương của bạn. Muốn khôi phục, hãy liên hệ phòng nhân sự.',
    'เมื่อลบแล้ว บัญชี LINE นี้จะเข้าสู่ระบบแอปไม่ได้อีก และคุณจะผูกบัญชีใหม่เองไม่ได้ ตามกฎหมายแรงงาน บริษัทยังคงเก็บข้อมูลบุคคล การลงเวลา และเงินเดือนของคุณไว้ หากต้องการกู้คืน โปรดติดต่อฝ่ายบุคคล',
  ],
  '刪除中…': ['Deleting…', 'Đang xóa…', 'กำลังลบ…'],
  '帳號已刪除': ['Account deleted', 'Đã xóa tài khoản', 'ลบบัญชีแล้ว'],
  '這個 LINE 帳號已無法再登入。如需恢復，請聯絡人資。': [
    'This LINE account can no longer sign in. To restore access, contact HR.',
    'Tài khoản LINE này không thể đăng nhập nữa. Muốn khôi phục, hãy liên hệ phòng nhân sự.',
    'บัญชี LINE นี้เข้าสู่ระบบไม่ได้อีกแล้ว หากต้องการกู้คืน โปรดติดต่อฝ่ายบุคคล',
  ],
  '刪除失敗，請稍後再試': ["Couldn't delete the account. Please try again later.", 'Xóa thất bại, vui lòng thử lại sau', 'ลบไม่สำเร็จ โปรดลองอีกครั้งภายหลัง'],
  '這個 LINE 帳號已刪除，無法再綁定。如需恢復，請聯絡人資。': [
    "This LINE account was deleted and can't be linked again. To restore access, contact HR.",
    'Tài khoản LINE này đã bị xóa và không thể liên kết lại. Muốn khôi phục, hãy liên hệ phòng nhân sự.',
    'บัญชี LINE นี้ถูกลบแล้วและผูกใหม่ไม่ได้ หากต้องการกู้คืน โปรดติดต่อฝ่ายบุคคล',
  ],
  '隱私權政策': ['Privacy Policy', 'Chính sách quyền riêng tư', 'นโยบายความเป็นส่วนตัว'],
  '使用條款': ['Terms of Use', 'Điều khoản sử dụng', 'ข้อกำหนดการใช้งาน'],
  // ── Email 登入（商店審核用示範帳號） ──
  '使用 Email 登入': ['Sign in with email', 'Đăng nhập bằng email', 'เข้าสู่ระบบด้วยอีเมล'],
  '密碼': ['Password', 'Mật khẩu', 'รหัสผ่าน'],
  '登入': ['Sign in', 'Đăng nhập', 'เข้าสู่ระบบ'],
  'Email 或密碼不正確': ['Incorrect email or password', 'Email hoặc mật khẩu không đúng', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'],
  '密碼錯誤次數太多，請 15 分鐘後再試': ['Too many failed attempts. Try again in 15 minutes.', 'Sai mật khẩu quá nhiều lần, vui lòng thử lại sau 15 phút', 'ใส่รหัสผ่านผิดหลายครั้งเกินไป โปรดลองอีกครั้งใน 15 นาที'],
  '無法登入，請確認網路連線後再試': ["Couldn't sign in. Check your connection and try again.", 'Không thể đăng nhập, vui lòng kiểm tra kết nối mạng và thử lại', 'เข้าสู่ระบบไม่ได้ โปรดตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง'],
};
