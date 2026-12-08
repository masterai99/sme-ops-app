// 從 Flutter 版 lib/core/i18n/strings/approvals.dart 轉過來 —— 譯文逐字沿用，兩邊改一邊時記得同步。
import type { StringTable } from '../types';

// 中文原文 → (English, Tiếng Việt, ไทย)。共用詞彙在 common.ts，這裡不要重複定義。
export const approvalsStrings: StringTable = {
  // ── 單別（ApprovalKind.label，common 沒有的） ──
  '費用驗收': ['Expense acceptance', 'Nghiệm thu chi phí', 'ตรวจรับค่าใช้จ่าย'],
  '希望休': ['Preferred days off', 'Ngày nghỉ mong muốn', 'วันหยุดที่ต้องการ'],
  '調撥申請': ['Stock transfer', 'Điều chuyển hàng', 'โอนย้ายสินค้า'],
  '調撥驗收': ['Transfer receipt', 'Nhận hàng điều chuyển', 'ตรวจรับสินค้าโอนย้าย'],
  '換班（待我同意）': ['Shift swap (your OK)', 'Đổi ca (chờ bạn đồng ý)', 'แลกกะ (รอคุณยินยอม)'],
  '換班（待我核准）': ['Shift swap (to approve)', 'Đổi ca (chờ bạn duyệt)', 'แลกกะ (รอคุณอนุมัติ)'],
  '任務確認': ['Task confirmation', 'Xác nhận nhiệm vụ', 'ยืนยันงาน'],

  // ── 簽核錯誤（ApprovalApi._errMsg 等，顯示前過 tr） ──
  '找不到員工資料，請重新登入': [
    'Employee record not found. Please sign in again.',
    'Không tìm thấy hồ sơ nhân viên, vui lòng đăng nhập lại',
    'ไม่พบข้อมูลพนักงาน กรุณาเข้าสู่ระบบอีกครั้ง'
  ],
  '找不到申請人': ['Applicant not found', 'Không tìm thấy người nộp đơn', 'ไม่พบผู้ยื่นคำขอ'],
  '不在同一組織': ['Not in the same organization', 'Không cùng tổ chức', 'ไม่ได้อยู่ในองค์กรเดียวกัน'],
  '目前不是輪到你簽': [
    'It\'s not your turn to approve yet',
    'Chưa đến lượt bạn duyệt',
    'ยังไม่ถึงคิวของคุณในการอนุมัติ'
  ],
  '此申請沒掛簽核鏈，請通知管理員設定': [
    'This request has no approval chain. Please ask an admin to set one up.',
    'Đơn này chưa có quy trình duyệt, vui lòng báo quản trị viên thiết lập',
    'คำขอนี้ยังไม่มีสายการอนุมัติ กรุณาแจ้งผู้ดูแลระบบให้ตั้งค่า'
  ],
  '簽核鏈步驟不存在': ['Approval step not found', 'Không tìm thấy bước duyệt', 'ไม่พบขั้นตอนการอนุมัติ'],
  '單據類型錯誤': ['Invalid request type', 'Loại đơn không hợp lệ', 'ประเภทคำขอไม่ถูกต้อง'],
  '動作無效': ['Invalid action', 'Thao tác không hợp lệ', 'การดำเนินการไม่ถูกต้อง'],
  '請填寫退回原因': [
    'Please enter a reason for returning it',
    'Vui lòng nhập lý do trả lại',
    'กรุณากรอกเหตุผลที่ส่งกลับ'
  ],
  '單據不存在或已被審過': [
    'Request not found or already handled',
    'Đơn không tồn tại hoặc đã được duyệt',
    'ไม่พบคำขอ หรือมีการพิจารณาไปแล้ว'
  ],
  '後端回應格式不符': [
    'Unexpected server response',
    'Phản hồi từ máy chủ không hợp lệ',
    'การตอบกลับจากเซิร์ฟเวอร์ไม่ถูกต้อง'
  ],
  '系統錯誤：{e}': ['System error: {e}', 'Lỗi hệ thống: {e}', 'ระบบขัดข้อง: {e}'],
  '簽核失敗：{e}': ['Approval failed: {e}', 'Duyệt thất bại: {e}', 'ดำเนินการอนุมัติไม่สำเร็จ: {e}'],

  // ── 通知頁（待我處理 + 我送出的單） ──
  '你送出的單會顯示在這裡': [
    'Requests you send show up here',
    'Đơn bạn gửi sẽ hiện ở đây',
    'คำขอที่คุณส่งจะแสดงที่นี่'
  ],
  '最久的排在最前面': ['Oldest first', 'Cũ nhất xếp trước', 'เก่าสุดอยู่บนสุด'],
  '待簽 {n}': ['{n} to approve', '{n} chờ duyệt', 'รออนุมัติ {n}'],
  '待我處理　{group}': ['Waiting for you · {group}', 'Chờ bạn xử lý · {group}', 'รอคุณดำเนินการ · {group}'],
  '{n} 件': ['{n} items', '{n} mục', '{n} รายการ'],
  '目前沒有通知': ['No notifications', 'Chưa có thông báo', 'ยังไม่มีการแจ้งเตือน'],
  '你送出的單、待你處理的事都會顯示在這裡': [
    'Requests you send and items waiting for you will show here',
    'Đơn bạn gửi và việc chờ bạn xử lý sẽ hiện ở đây',
    'คำขอที่คุณส่งและงานที่รอคุณดำเนินการจะแสดงที่นี่'
  ],
  '確認核准': ['Confirm approval', 'Xác nhận duyệt', 'ยืนยันการอนุมัติ'],
  '已等 {n} 天': ['Waiting {n}d', 'Đã chờ {n} ngày', 'รอมา {n} วันแล้ว'],
  '{n} 小時前': ['{n}h ago', '{n} giờ trước', '{n} ชม. ที่แล้ว'],
  '剛送出': ['Just sent', 'Vừa gửi', 'เพิ่งส่ง'],
  '你這關：{step}': ['Your step: {step}', 'Bước của bạn: {step}', 'ขั้นของคุณ: {step}'],
  '這是你自己送的單，需要由其他人簽核': [
    'This is your own request. Someone else needs to approve it.',
    'Đây là đơn của chính bạn, cần người khác duyệt',
    'นี่คือคำขอของคุณเอง ต้องให้ผู้อื่นเป็นผู้อนุมัติ'
  ],
  '重新載入': ['Reload', 'Tải lại', 'โหลดใหม่'],
  '第 {step} 關／共 {total} 關': ['Step {step} of {total}', 'Bước {step}/{total}', 'ขั้นที่ {step} จาก {total}'],
  // 後端狀態（common 沒有的）
  '已完成': ['Completed', 'Đã hoàn tất', 'เสร็จสิ้น'],
  '已核銷': ['Settled', 'Đã quyết toán', 'ปิดยอดแล้ว'],
  '已拒絕': ['Declined', 'Đã bị từ chối', 'ถูกปฏิเสธ'],

  // ── 簽核詳情 ──
  '{kind}單 #{id}': ['{kind} #{id}', '{kind} #{id}', '{kind} #{id}'],
  '未知申請人': ['Unknown applicant', 'Không rõ người nộp', 'ไม่ทราบผู้ยื่นคำขอ'],
  '申請內容': ['Request details', 'Nội dung đơn', 'รายละเอียดคำขอ'],
  '簽核進度': ['Approval progress', 'Tiến độ duyệt', 'ความคืบหน้าการอนุมัติ'],
  '（無其他欄位）': ['(No other details)', '(Không có thông tin khác)', '(ไม่มีข้อมูลอื่น)'],
  '送出時間未知': ['Sent time unknown', 'Không rõ thời gian gửi', 'ไม่ทราบเวลาที่ส่ง'],
  // 單據欄位名（FieldRow 標籤欄寬 86，會自動換行）
  '類別': ['Type', 'Loại', 'ประเภท'],
  '開始': ['Start', 'Bắt đầu', 'เริ่ม'],
  '結束': ['End', 'Kết thúc', 'สิ้นสุด'],
  '起': ['From', 'Từ', 'จาก'],
  '迄': ['To', 'Đến', 'ถึง'],
  '天數': ['Days', 'Số ngày', 'จำนวนวัน'],
  '備註': ['Note', 'Ghi chú', 'หมายเหตุ'],
  '補正時間': ['Corrected time', 'Giờ bổ sung', 'เวลาที่แก้ไข'],
  '預計離職': ['Planned last day', 'Ngày nghỉ việc dự kiến', 'วันลาออกที่กำหนด'],
};
