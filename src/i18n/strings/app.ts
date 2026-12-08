// 從 Flutter 版 lib/core/i18n/strings/app.dart 轉過來 —— 譯文逐字沿用，兩邊改一邊時記得同步。
import type { StringTable } from '../types';

// 中文原文 → (English, Tiếng Việt, ไทย)。共用詞彙在 common.ts，這裡不要重複定義。
export const appStrings: StringTable = {
  // ── 首頁 ──
  '早安': ['Good morning', 'Chào buổi sáng', 'สวัสดีตอนเช้า'],
  '午安': ['Good afternoon', 'Chào buổi chiều', 'สวัสดีตอนบ่าย'],
  '晚安': ['Good evening', 'Chào buổi tối', 'สวัสดีตอนเย็น'],
  '早安，{name}': ['Good morning, {name}', 'Chào buổi sáng, {name}', 'สวัสดีตอนเช้า คุณ{name}'],
  '午安，{name}': ['Good afternoon, {name}', 'Chào buổi chiều, {name}', 'สวัสดีตอนบ่าย คุณ{name}'],
  '晚安，{name}': ['Good evening, {name}', 'Chào buổi tối, {name}', 'สวัสดีตอนเย็น คุณ{name}'],
  '班表': ['Schedule', 'Lịch làm', 'ตารางกะ'],
  '薪資': ['Pay', 'Lương', 'เงินเดือน'],
  '今日打卡': ['Today\'s punches', 'Chấm công hôm nay', 'การลงเวลาวันนี้'],
  '今天還沒打卡': ['You haven\'t clocked in today', 'Hôm nay bạn chưa chấm công', 'วันนี้ยังไม่ได้ลงเวลา'],
  '下班 {time}　·　今日完成': [
    'Out {time}  ·  Done for today',
    'Tan ca {time}  ·  Xong hôm nay',
    'ออกงาน {time}  ·  เสร็จสิ้นวันนี้'
  ],
  '已上班　·　尚未打下班卡': [
    'Clocked in  ·  Not clocked out yet',
    'Đã vào ca  ·  Chưa chấm công tan ca',
    'เข้างานแล้ว  ·  ยังไม่ได้ลงเวลาออก'
  ],
  '有人': ['Someone', 'Ai đó', 'ใครบางคน'],
  // {kind} 是單據名稱（請假、加班…，已翻好）
  '{who}的{kind}單等你 {n} 天了': [
    '{kind} from {who} has waited {n} day(s) for you',
    '{kind} của {who} đã chờ bạn {n} ngày',
    '{kind}จาก{who} รอคุณมา {n} วันแล้ว'
  ],
  '{who}送了一張{kind}單': [
    'New request from {who}: {kind}',
    'Đơn mới từ {who}: {kind}',
    'คำขอใหม่จาก{who}: {kind}'
  ],
  '待我處理': ['Waiting for me', 'Chờ tôi xử lý', 'รอฉันดำเนินการ'],
  '{n} 件逾期': ['{n} overdue', '{n} quá hạn', 'เกินกำหนด {n}'],
  '去簽核': ['Review', 'Đi duyệt', 'ไปอนุมัติ'],
  '看全部 {n} 件': ['View all {n}', 'Xem cả {n} mục', 'ดูทั้งหมด {n} รายการ'],
  '今天班表': ['Today\'s shift', 'Ca hôm nay', 'กะวันนี้'],
  '沒有排班': ['No shift', 'Không có ca', 'ไม่มีกะ'],
  '至 {time}': ['until {time}', 'đến {time}', 'ถึง {time}'],
  '特休剩餘': ['Annual leave left', 'Phép năm còn lại', 'ลาพักร้อนคงเหลือ'],
  '尚無資料': ['No data yet', 'Chưa có dữ liệu', 'ยังไม่มีข้อมูล'],

  // ── 底部導覽 ──
  '首頁': ['Home', 'Trang chủ', 'หน้าแรก'],

  // ── 啟動與登入 ──
  '讀取登入狀態比預期久': [
    'Checking your sign-in is taking longer than expected',
    'Kiểm tra đăng nhập đang lâu hơn dự kiến',
    'การตรวจสอบการเข้าสู่ระบบใช้เวลานานกว่าปกติ'
  ],
  '可以改用 LINE 重新登入': [
    'You can sign in again with LINE',
    'Bạn có thể đăng nhập lại bằng LINE',
    'คุณสามารถเข้าสู่ระบบใหม่ด้วย LINE'
  ],
  '前往登入': ['Go to sign in', 'Đến trang đăng nhập', 'ไปหน้าเข้าสู่ระบบ'],
  '員工行動工作站': ['Staff mobile workspace', 'Ứng dụng làm việc cho nhân viên', 'แอปทำงานสำหรับพนักงาน'],
  '登入中…': ['Signing in…', 'Đang đăng nhập…', 'กำลังเข้าสู่ระบบ…'],
  '使用 LINE 登入': ['Sign in with LINE', 'Đăng nhập bằng LINE', 'เข้าสู่ระบบด้วย LINE'],
  '用你平常收公司通知的那個 LINE 帳號登入即可，不需要另外註冊。': [
    'Sign in with the LINE account you use for company notices. No separate sign-up needed.',
    'Đăng nhập bằng tài khoản LINE bạn vẫn dùng để nhận thông báo của công ty. Không cần đăng ký thêm.',
    'เข้าสู่ระบบด้วยบัญชี LINE ที่คุณใช้รับข่าวสารจากบริษัท ไม่ต้องสมัครใหม่'
  ],
  '這個 LINE 帳號尚未綁定員工資料。\n請先在 LINE 官方帳號完成綁定，或聯絡人資協助。': [
    'This LINE account isn\'t linked to an employee yet.\nLink it in the company\'s LINE Official Account first, or ask HR for help.',
    'Tài khoản LINE này chưa được liên kết với hồ sơ nhân viên.\nHãy liên kết trong LINE Official Account của công ty trước, hoặc nhờ phòng nhân sự hỗ trợ.',
    'บัญชี LINE นี้ยังไม่ได้ผูกกับข้อมูลพนักงาน\nกรุณาผูกบัญชีใน LINE Official Account ของบริษัทก่อน หรือติดต่อฝ่ายบุคคล'
  ],
  '無法確認員工資料，請確認網路連線後再試': [
    'Couldn\'t verify your employee record. Check your internet connection and try again.',
    'Không xác minh được hồ sơ nhân viên. Hãy kiểm tra kết nối mạng rồi thử lại.',
    'ไม่สามารถตรวจสอบข้อมูลพนักงานได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่'
  ],
  '收合技術細節': ['Hide technical details', 'Ẩn chi tiết kỹ thuật', 'ซ่อนรายละเอียดทางเทคนิค'],
  '顯示技術細節': ['Show technical details', 'Hiện chi tiết kỹ thuật', 'แสดงรายละเอียดทางเทคนิค'],
  // line_login.dart 的錯誤訊息（顯示時才翻）
  'LINE 沒有回傳個人資料，請再試一次': [
    'LINE didn\'t return your profile. Please try again.',
    'LINE không trả về thông tin cá nhân. Vui lòng thử lại.',
    'LINE ไม่ได้ส่งข้อมูลโปรไฟล์กลับมา กรุณาลองใหม่'
  ],
  'LINE 登入失敗，請再試一次': [
    'LINE sign-in failed. Please try again.',
    'Đăng nhập LINE thất bại. Vui lòng thử lại.',
    'เข้าสู่ระบบ LINE ไม่สำเร็จ กรุณาลองใหม่'
  ],
  '無法開啟 LINE 授權畫面。\n請確認手機已安裝 LINE，並告知管理員檢查 LINE Login 的 App 設定。': [
    'Couldn\'t open the LINE sign-in screen.\nMake sure LINE is installed on your phone, and ask an admin to check the app\'s LINE Login settings.',
    'Không mở được màn hình xác thực của LINE.\nHãy kiểm tra điện thoại đã cài LINE, và báo quản trị viên kiểm tra cài đặt LINE Login của ứng dụng.',
    'ไม่สามารถเปิดหน้ายืนยันตัวตนของ LINE ได้\nกรุณาตรวจสอบว่าติดตั้ง LINE ในโทรศัพท์แล้ว และแจ้งผู้ดูแลระบบให้ตรวจสอบการตั้งค่า LINE Login ของแอป'
  ],
  '網路連線有問題，請確認連線後再試': [
    'There\'s a network problem. Check your connection and try again.',
    'Có sự cố kết nối mạng. Hãy kiểm tra kết nối rồi thử lại.',
    'การเชื่อมต่อเครือข่ายมีปัญหา กรุณาตรวจสอบแล้วลองใหม่'
  ],

  // ── 共用元件（kit.dart） ──
  '等待中': ['Waiting', 'Đang chờ', 'รอดำเนินการ'],
  '此單沒有簽核鏈設定': [
    'No approval chain is set for this request',
    'Đơn này chưa thiết lập quy trình duyệt',
    'คำขอนี้ไม่มีการตั้งค่าลำดับการอนุมัติ'
  ],
  '未指定': ['Not assigned', 'Chưa chỉ định', 'ยังไม่ระบุ'],
  '第 {n} 關': ['Step {n}', 'Bước {n}', 'ขั้นที่ {n}'],
  '退回原因：{reason}': ['Reason for return: {reason}', 'Lý do trả lại: {reason}', 'เหตุผลที่ส่งกลับ: {reason}'],
  '退回原因（必填）': ['Reason for return (required)', 'Lý do trả lại (bắt buộc)', 'เหตุผลที่ส่งกลับ (จำเป็น)'],
  '申請人會看到，並可修改後重送': [
    'The applicant will see this and can edit and resubmit',
    'Người nộp đơn sẽ thấy và có thể sửa rồi gửi lại',
    'ผู้ยื่นคำขอจะเห็นข้อความนี้ และแก้ไขแล้วส่งใหม่ได้'
  ],
  '送出退回': ['Return request', 'Trả lại đơn', 'ส่งกลับคำขอ'],
};
