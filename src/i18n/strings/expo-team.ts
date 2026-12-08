import type { StringTable } from '../types';

// Expo 版才有的文字（通知、換班、代班、員工資料、申請進度）。Flutter 版的表裡已有的詞不要再定義一次 ——
// 先在其他表找，查得到就直接用同一個中文鍵。
// 新譯文尚需母語人士審閱。
export const expoTeamStrings: StringTable = {
  // ── 通知（待我處理） ──
  '待簽核、待確認都在這': [
    'Approvals and confirmations, all in one place',
    'Đơn chờ duyệt và chờ xác nhận đều ở đây',
    'รายการรออนุมัติและรอยืนยันอยู่ที่นี่ทั้งหมด',
  ],
  '沒有待你處理的事': ['Nothing waiting for you', 'Không có việc chờ bạn xử lý', 'ไม่มีงานที่รอคุณ'],
  '有人送單給你簽核時會出現在這裡': [
    'Requests sent to you for approval will show up here',
    'Khi có người gửi đơn cho bạn duyệt, đơn sẽ hiện ở đây',
    'เมื่อมีคนส่งคำขอให้คุณอนุมัติ จะแสดงที่นี่',
  ],
  '看我送出的單': ['View my requests', 'Xem đơn tôi đã gửi', 'ดูคำขอที่ฉันส่ง'],
  '{who} 的{kind}': ['{kind} from {who}', '{kind} của {who}', '{kind}ของ{who}'],
  '核准失敗': ['Approval failed', 'Duyệt thất bại', 'อนุมัติไม่สำเร็จ'],
  '退回失敗': ['Couldn\'t return it', 'Trả lại thất bại', 'ส่งกลับไม่สำเร็จ'],
  '退回原因（必填，申請人會看到）': [
    'Reason for return (required, the applicant will see it)',
    'Lý do trả lại (bắt buộc, người nộp đơn sẽ thấy)',
    'เหตุผลที่ส่งกลับ (จำเป็น ผู้ยื่นคำขอจะเห็นข้อความนี้)',
  ],

  // ── 換班 ──
  '申請換班': ['Request a shift swap', 'Đăng ký đổi ca', 'ขอแลกกะ'],
  '要換出去的是 {date} 這天的班。': [
    'You\'re swapping out your shift on {date}.',
    'Ca bạn muốn đổi là ca ngày {date}.',
    'กะที่คุณจะแลกออกคือกะวันที่ {date}',
  ],
  '挑一位同門市、當天也有班的同事，對方同意後再送主管核准。': [
    'Pick a coworker from your store who also works that day. Once they agree, it goes to your manager for approval.',
    'Chọn một đồng nghiệp cùng cửa hàng cũng có ca hôm đó. Sau khi họ đồng ý, đơn sẽ được gửi quản lý duyệt.',
    'เลือกเพื่อนร่วมงานสาขาเดียวกันที่มีกะในวันนั้น เมื่ออีกฝ่ายยินยอมแล้วจะส่งให้หัวหน้าอนุมัติ',
  ],
  '換給誰': ['Swap with', 'Đổi với ai', 'แลกกับใคร'],
  '這天沒有可換的同事': [
    'No one available to swap with that day',
    'Hôm đó không có đồng nghiệp nào để đổi',
    'วันนั้นไม่มีเพื่อนร่วมงานที่แลกได้',
  ],
  '同門市且當天也有班的人才能互換': [
    'You can only swap with someone from your store who also works that day',
    'Chỉ đổi được với người cùng cửa hàng và cũng có ca hôm đó',
    'แลกได้เฉพาะคนสาขาเดียวกันที่มีกะในวันนั้น',
  ],
  '當天班別：{shift}': ['Shift that day: {shift}', 'Ca hôm đó: {shift}', 'กะวันนั้น: {shift}'],
  '原因（選填）': ['Reason (optional)', 'Lý do (không bắt buộc)', 'เหตุผล (ไม่บังคับ)'],
  '例：家裡臨時有事': ['e.g. Family emergency', 'VD: Nhà có việc đột xuất', 'เช่น มีธุระด่วนที่บ้าน'],
  '送出換班申請': ['Send swap request', 'Gửi đơn đổi ca', 'ส่งคำขอแลกกะ'],
  '換班申請已送出': ['Swap request sent', 'Đã gửi đơn đổi ca', 'ส่งคำขอแลกกะแล้ว'],
  '對方': ['the other person', 'người kia', 'อีกฝ่าย'],
  '等 {name} 回覆，同意後再送主管核准': [
    'Waiting for {name} to reply. Once they agree, it goes to your manager for approval.',
    'Chờ {name} trả lời, sau khi đồng ý sẽ gửi quản lý duyệt',
    'รอ {name} ตอบกลับ เมื่อยินยอมแล้วจะส่งให้หัวหน้าอนุมัติ',
  ],

  // ── 待認領代班 ──
  '代班': ['Cover', 'Làm thay', 'แทนกะ'],
  '目前沒有待認領的班': [
    'No open shifts right now',
    'Hiện không có ca nào cần người làm thay',
    'ตอนนี้ไม่มีกะที่รอคนแทน',
  ],
  '有人需要人代班時會出現在這裡': [
    'Shifts that need someone to cover will show up here',
    'Khi có ca cần người làm thay, ca sẽ hiện ở đây',
    'เมื่อมีกะที่ต้องการคนแทน จะแสดงที่นี่',
  ],
  '{date} 前': ['By {date}', 'Trước {date}', 'ภายใน {date}'],
  '原班人員': ['Originally assigned', 'Người làm ca gốc', 'ผู้มีกะเดิม'],
  '時段': ['Time', 'Khung giờ', 'ช่วงเวลา'],
  '我要代這個班': ['I\'ll cover this shift', 'Tôi sẽ làm thay ca này', 'ฉันจะแทนกะนี้'],
  '認領這個班？': ['Take this shift?', 'Nhận ca này?', 'รับกะนี้ไหม?'],
  '認領': ['Take it', 'Nhận ca', 'รับกะ'],
  '認領失敗': ['Couldn\'t take the shift', 'Nhận ca thất bại', 'รับกะไม่สำเร็จ'],
  '已認領': ['Shift taken', 'Đã nhận ca', 'รับกะแล้ว'],
  '這個班現在是你的了': ['This shift is now yours', 'Ca này giờ là của bạn', 'กะนี้เป็นของคุณแล้ว'],

  // ── 員工資料（主管查看） ──
  '搜尋 {n} 位員工（姓名／職位／門市）': [
    'Search {n} employees (name / position / store)',
    'Tìm trong {n} nhân viên (tên / chức vụ / cửa hàng)',
    'ค้นหาพนักงาน {n} คน (ชื่อ / ตำแหน่ง / สาขา)',
  ],
  '未分配門市': ['No store assigned', 'Chưa phân cửa hàng', 'ยังไม่ได้ระบุสาขา'],
  '{n} 人': ['{n} people', '{n} người', '{n} คน'],
  '沒有員工資料': ['No employee records', 'Không có hồ sơ nhân viên', 'ไม่มีข้อมูลพนักงาน'],
  '需要主管權限': ['Manager access required', 'Cần quyền quản lý', 'ต้องมีสิทธิ์หัวหน้า'],
  '找不到符合的員工': ['No matching employees', 'Không tìm thấy nhân viên phù hợp', 'ไม่พบพนักงานที่ตรงกัน'],

  // ── 我的申請進度 ──
  '退回原因': ['Reason for return', 'Lý do trả lại', 'เหตุผลที่ส่งกลับ'],
  '退回原因（{who}）': ['Reason for return ({who})', 'Lý do trả lại ({who})', 'เหตุผลที่ส่งกลับ ({who})'],
  '核准人': ['Approved by', 'Người duyệt', 'ผู้อนุมัติ'],
  '處理人': ['Handled by', 'Người xử lý', 'ผู้ดำเนินการ'],
};
