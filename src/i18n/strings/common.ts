// 從 Flutter 版 lib/core/i18n/strings/common.ts 轉過來 —— 譯文逐字沿用，兩邊改一邊時記得同步。
import type { StringTable } from '../types';

// 共用詞彙表 —— 跨畫面重複出現的詞只在這裡定義一次。
//
// 每一筆：中文原文 → (English, Tiếng Việt, ไทย)。
// 同一個詞在不同畫面翻得不一樣，使用者會以為是兩件事；所以假別、
// 狀態、單據名稱這類詞一律從這裡來，各模組的檔案不要再定義一次。
export const commonStrings: StringTable = {
  // ── 假別（後端代碼經 leaveTypeName 轉成中文後再翻） ──
  '特休': ['Annual leave', 'Phép năm', 'ลาพักร้อน'],
  '病假': ['Sick leave', 'Nghỉ ốm', 'ลาป่วย'],
  '事假': ['Personal leave', 'Nghỉ việc riêng', 'ลากิจ'],
  '公假': ['Official leave', 'Nghỉ công vụ', 'ลาราชการ'],
  '天災': ['Disaster leave', 'Nghỉ do thiên tai', 'ลาเนื่องจากภัยพิบัติ'],
  '產假': ['Maternity leave', 'Nghỉ thai sản', 'ลาคลอด'],
  '陪產假': ['Paternity leave', 'Nghỉ chăm vợ sinh', 'ลาดูแลภรรยาคลอด'],
  '育嬰假': ['Parental leave', 'Nghỉ chăm con nhỏ', 'ลาเลี้ยงดูบุตร'],
  '生理假': ['Menstrual leave', 'Nghỉ kinh nguyệt', 'ลาช่วงมีประจำเดือน'],
  '婚假': ['Marriage leave', 'Nghỉ cưới', 'ลาแต่งงาน'],
  '喪假': ['Bereavement leave', 'Nghỉ tang', 'ลาไว้ทุกข์'],
  '家庭照顧假': ['Family care leave', 'Nghỉ chăm sóc gia đình', 'ลาดูแลครอบครัว'],
  '公傷病假': ['Work injury leave', 'Nghỉ tai nạn lao động', 'ลาบาดเจ็บจากการทำงาน'],
  '哺乳時間': ['Nursing break', 'Giờ cho con bú', 'เวลาให้นมบุตร'],
  '產檢假': ['Prenatal checkup leave', 'Nghỉ khám thai', 'ลาตรวจครรภ์'],
  '補休': ['Comp time', 'Nghỉ bù', 'วันหยุดชดเชย'],

  // ── 單據名稱 ──
  '請假': ['Leave', 'Nghỉ phép', 'ลางาน'],
  '加班': ['Overtime', 'Tăng ca', 'ทำงานล่วงเวลา'],
  '加班申請': ['Overtime request', 'Đăng ký tăng ca', 'ขอทำงานล่วงเวลา'],
  '補打卡': ['Missed punch', 'Bổ sung chấm công', 'แก้ไขการลงเวลา'],
  '提早下班登記': ['Early dismissal', 'Đăng ký về sớm', 'บันทึกเลิกงานก่อนเวลา'],
  '排休申請': ['Day-off request', 'Đăng ký ngày nghỉ', 'ขอวันหยุด'],
  '換班': ['Shift swap', 'Đổi ca', 'แลกกะ'],
  '離職': ['Resignation', 'Nghỉ việc', 'ลาออก'],
  '離職申請': ['Resignation', 'Đơn xin nghỉ việc', 'ใบลาออก'],
  '留職停薪': ['Unpaid leave of absence', 'Tạm nghỉ không lương', 'ลาพักงานไม่รับค่าจ้าง'],
  '人事異動': ['Personnel change', 'Điều chuyển nhân sự', 'โยกย้ายบุคลากร'],
  '人力需求': ['Staffing request', 'Yêu cầu nhân lực', 'ขอเพิ่มกำลังคน'],
  '人力需求單': ['Staffing request', 'Yêu cầu nhân lực', 'ขอเพิ่มกำลังคน'],
  '出差': ['Business trip', 'Công tác', 'เดินทางไปทำงาน'],
  '經常性費用': ['Recurring expense', 'Chi phí định kỳ', 'ค่าใช้จ่ายประจำ'],
  '費用申請': ['Expense request', 'Đề nghị chi phí', 'ขอเบิกค่าใช้จ่าย'],
  '自訂表單': ['Custom form', 'Biểu mẫu tùy chỉnh', 'แบบฟอร์มกำหนดเอง'],

  // ── 簽核狀態（後端回中文，顯示前過 tr） ──
  '待審核': ['Pending', 'Chờ duyệt', 'รออนุมัติ'],
  '審核中': ['In review', 'Đang duyệt', 'กำลังพิจารณา'],
  '簽核中': ['In approval', 'Đang phê duyệt', 'อยู่ระหว่างอนุมัติ'],
  '申請中': ['Submitted', 'Đã gửi', 'ยื่นแล้ว'],
  '處理中': ['Processing', 'Đang xử lý', 'กำลังดำเนินการ'],
  '已核准': ['Approved', 'Đã duyệt', 'อนุมัติแล้ว'],
  '核准': ['Approve', 'Duyệt', 'อนุมัติ'],
  '已通過': ['Approved', 'Đã duyệt', 'อนุมัติแล้ว'],
  '通過': ['Approved', 'Đã duyệt', 'อนุมัติแล้ว'],
  '退回': ['Return', 'Trả lại', 'ส่งกลับ'],
  '已退回': ['Returned', 'Đã trả lại', 'ส่งกลับแล้ว'],
  '駁回': ['Reject', 'Từ chối', 'ปฏิเสธ'],
  '已駁回': ['Rejected', 'Đã từ chối', 'ปฏิเสธแล้ว'],
  '已撤回': ['Withdrawn', 'Đã rút lại', 'ถอนคืนแล้ว'],
  '已取消': ['Cancelled', 'Đã hủy', 'ยกเลิกแล้ว'],

  // ── 出勤 ──
  '打卡': ['Clock in/out', 'Chấm công', 'ลงเวลา'],
  '上班': ['Clock in', 'Vào ca', 'เข้างาน'],
  '下班': ['Clock out', 'Tan ca', 'ออกงาน'],
  '一般': ['Normal', 'Bình thường', 'ปกติ'],
  '外出': ['Off-site', 'Ra ngoài', 'นอกสถานที่'],
  '正常': ['On time', 'Bình thường', 'ปกติ'],
  '遲到': ['Late', 'Đi muộn', 'มาสาย'],
  '早退': ['Left early', 'Về sớm', 'กลับก่อนเวลา'],
  '缺卡': ['Missing punch', 'Thiếu chấm công', 'ลงเวลาไม่ครบ'],
  '曠職': ['Absent', 'Vắng không phép', 'ขาดงาน'],
  '休': ['Off', 'Nghỉ', 'หยุด'],
  '出勤': ['Attendance', 'Chuyên cần', 'การเข้างาน'],
  '排班': ['Scheduling', 'Xếp ca', 'จัดกะ'],
  '人事': ['HR', 'Nhân sự', 'บุคคล'],
  '門市': ['Store', 'Cửa hàng', 'สาขา'],
  '主管': ['Manager', 'Quản lý', 'หัวหน้า'],

  // ── 共用動作與訊息 ──
  '我的': ['Me', 'Của tôi', 'ของฉัน'],
  // 泰文用短的 แจ้งเตือน —— 底部分頁一格放不下 การแจ้งเตือน，會被縮到看不清
  '通知': ['Notifications', 'Thông báo', 'แจ้งเตือน'],
  '申請': ['Requests', 'Đơn từ', 'คำขอ'],
  '取消': ['Cancel', 'Hủy', 'ยกเลิก'],
  '確定': ['OK', 'Đồng ý', 'ตกลง'],
  '知道了': ['Got it', 'Đã hiểu', 'รับทราบ'],
  '重試': ['Retry', 'Thử lại', 'ลองใหม่'],
  '讀取失敗': ['Couldn\'t load', 'Không tải được', 'โหลดไม่สำเร็จ'],
  '送出': ['Submit', 'Gửi', 'ส่ง'],
  '送出失敗': ['Submission failed', 'Gửi thất bại', 'ส่งไม่สำเร็จ'],
  '送出申請': ['Submit request', 'Gửi đơn', 'ส่งคำขอ'],
  '尚未登入': ['Not signed in', 'Chưa đăng nhập', 'ยังไม่ได้เข้าสู่ระบบ'],
  '登出': ['Sign out', 'Đăng xuất', 'ออกจากระบบ'],
  '其他': ['Other', 'Khác', 'อื่นๆ'],
  '事由': ['Reason', 'Lý do', 'เหตุผล'],
  '原因': ['Reason', 'Lý do', 'เหตุผล'],
  '補充說明': ['Additional details', 'Ghi chú thêm', 'รายละเอียดเพิ่มเติม'],
  '開始日期': ['Start date', 'Ngày bắt đầu', 'วันที่เริ่ม'],
  '結束日期': ['End date', 'Ngày kết thúc', 'วันที่สิ้นสุด'],
  '開始時間': ['Start time', 'Giờ bắt đầu', 'เวลาเริ่ม'],
  '結束時間': ['End time', 'Giờ kết thúc', 'เวลาสิ้นสุด'],
  '日期': ['Date', 'Ngày', 'วันที่'],
  '金額': ['Amount', 'Số tiền', 'จำนวนเงิน'],
  '小時': ['hours', 'giờ', 'ชั่วโมง'],
  '天': ['days', 'ngày', 'วัน'],
  '{n} 小時': ['{n} h', '{n} giờ', '{n} ชม.'],
  '{n} 天': ['{n} days', '{n} ngày', '{n} วัน'],
  // 新台幣：三種語言都寫 NT$ —— 在台工作的人看薪資單本來就是這個寫法
  '{n} 元': ['NT$ {n}', 'NT$ {n}', 'NT$ {n}'],
  '薪資袋': ['Payslip', 'Phiếu lương', 'สลิปเงินเดือน'],
  '補休餘額': ['Comp time balance', 'Số giờ nghỉ bù', 'วันหยุดชดเชยคงเหลือ'],
  '家庭因素': ['Family reasons', 'Lý do gia đình', 'เหตุผลทางครอบครัว'],

  // ── 語言選單 ──
  '語言': ['Language', 'Ngôn ngữ', 'ภาษา'],
  '選擇語言': ['Choose language', 'Chọn ngôn ngữ', 'เลือกภาษา'],
  '門市名稱、人名與同事填寫的內容會維持原文': [
    'Store names, people\'s names and notes written by staff stay in the original language',
    'Tên cửa hàng, tên người và nội dung do nhân viên nhập sẽ giữ nguyên ngôn ngữ gốc',
    'ชื่อสาขา ชื่อบุคคล และข้อความที่พนักงานกรอกจะแสดงเป็นภาษาต้นฉบับ'
  ],
};
