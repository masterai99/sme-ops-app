import type { StringTable } from '../types';

// Expo 版才有的文字（申請表單、送出的單、排休、資料層（api/formDefs）的訊息）。Flutter 版的表裡已有的詞不要再定義一次 ——
// 先在其他表找，查得到就直接用同一個中文鍵。
// 新譯文尚需母語人士審閱。
export const expoRequestsStrings: StringTable = {
  // ── 表單頁 ──
  '表單': ['Form', 'Biểu mẫu', 'แบบฟอร์ม'],
  '找不到這張表單': ['This form wasn\'t found', 'Không tìm thấy biểu mẫu này', 'ไม่พบแบบฟอร์มนี้'],
  '沒有可選門市': ['No stores available', 'Không có cửa hàng để chọn', 'ไม่มีสาขาให้เลือก'],

  // ── 人力需求單（formDefs.headcount） ──
  '核准後會自動開出招募職缺。只填必要欄位即可，細節可補在職務說明。': [
    'Once approved, a job opening is created automatically. Fill in only the required fields; add details in the job description.',
    'Sau khi duyệt, hệ thống sẽ tự động mở vị trí tuyển dụng. Chỉ cần điền các mục bắt buộc, chi tiết có thể ghi thêm ở phần mô tả công việc.',
    'เมื่ออนุมัติแล้ว ระบบจะเปิดตำแหน่งรับสมัครให้อัตโนมัติ กรอกเฉพาะช่องที่จำเป็นก็พอ รายละเอียดเพิ่มเติมใส่ในคำอธิบายงานได้',
  ],
  '職務名稱': ['Job title', 'Chức danh', 'ชื่อตำแหน่ง'],
  '例：門市 PT、業務助理': [
    'e.g. Store part-timer, Sales assistant',
    'VD: Nhân viên bán thời gian cửa hàng, Trợ lý kinh doanh',
    'เช่น พนักงานพาร์ทไทม์สาขา, ผู้ช่วยฝ่ายขาย',
  ],
  '需求人數': ['Number of people', 'Số người cần', 'จำนวนที่ต้องการ'],
  '人': ['people', 'người', 'คน'],
  '聘用類型': ['Employment type', 'Loại hình tuyển dụng', 'ประเภทการจ้าง'],
  '正職': ['Full-time', 'Toàn thời gian', 'พนักงานประจำ'],
  '兼職': ['Part-time', 'Bán thời gian', 'พาร์ทไทม์'],
  '約聘': ['Contract', 'Hợp đồng', 'สัญญาจ้าง'],
  '工讀': ['Student worker', 'Sinh viên làm thêm', 'นักศึกษาทำงานพิเศษ'],
  '需求門市': ['Store needing staff', 'Cửa hàng cần người', 'สาขาที่ต้องการคน'],
  '需求部門': ['Department needing staff', 'Bộ phận cần người', 'แผนกที่ต้องการคน'],
  '薪資類型': ['Pay type', 'Hình thức lương', 'ประเภทค่าจ้าง'],
  '時薪': ['Hourly', 'Lương theo giờ', 'รายชั่วโมง'],
  '月薪': ['Monthly', 'Lương tháng', 'รายเดือน'],
  '年薪': ['Annual', 'Lương năm', 'รายปี'],
  '面議': ['Negotiable', 'Thỏa thuận', 'ตามตกลง'],
  '薪資範圍': ['Pay range', 'Mức lương', 'ช่วงค่าจ้าง'],
  '例：220 / 35000~45000 / 面議': [
    'e.g. 220 / 35000~45000 / Negotiable',
    'VD: 220 / 35000~45000 / Thỏa thuận',
    'เช่น 220 / 35000~45000 / ตามตกลง',
  ],
  '上班時段': ['Working hours', 'Khung giờ làm', 'ช่วงเวลาทำงาน'],
  '需求原因': ['Reason for request', 'Lý do cần người', 'เหตุผลที่ต้องการ'],
  '職務說明': ['Job description', 'Mô tả công việc', 'รายละเอียดงาน'],
  '其他條件': ['Other requirements', 'Yêu cầu khác', 'คุณสมบัติอื่น ๆ'],

  // ── 申請目錄 ──
  '從班表點要換的那天': [
    'Tap the day you want to swap on your schedule',
    'Chọn ngày muốn đổi trên lịch làm',
    'แตะวันที่ต้องการแลกในตารางกะ',
  ],

  // ── 排休申請 ──
  '挑你希望休的日期，一天一筆。主管排班時會參考，但不保證一定排休。': [
    'Pick the dates you\'d like off, one per request. Your manager will consider them when scheduling, but they aren\'t guaranteed.',
    'Chọn ngày bạn muốn nghỉ, mỗi ngày một đơn. Quản lý sẽ tham khảo khi xếp ca nhưng không đảm bảo chắc chắn được nghỉ.',
    'เลือกวันที่อยากหยุด วันละหนึ่งรายการ หัวหน้าจะนำไปพิจารณาตอนจัดกะ แต่ไม่รับประกันว่าจะได้หยุด',
  ],
  '＋ 加入一天排休': ['+ Add a day off', '+ Thêm một ngày nghỉ', '+ เพิ่มวันหยุด'],
  '還沒有排休申請': ['No day-off requests yet', 'Chưa có đơn đăng ký nghỉ', 'ยังไม่มีคำขอวันหยุด'],
  '按上面加入你希望休的日期': [
    'Use the button above to add dates you\'d like off',
    'Bấm nút ở trên để thêm ngày bạn muốn nghỉ',
    'กดปุ่มด้านบนเพื่อเพิ่มวันที่อยากหยุด',
  ],
  '取消這天排休？': ['Cancel this day off?', 'Hủy ngày nghỉ này?', 'ยกเลิกวันหยุดนี้หรือไม่?'],
  '不要': ['No', 'Không', 'ไม่'],
  '取消排休': ['Cancel day off', 'Hủy ngày nghỉ', 'ยกเลิกวันหยุด'],

  // ── api.ts：送單、簽核、認領等失敗時回給畫面的訊息 ──
  // 畫面用 t(訊息) 顯示；後端原文（查不到）會原樣顯示。
  '尚未取得簽核人身分，請稍後再試': [
    'Your approver details haven\'t loaded yet. Please try again shortly.',
    'Chưa xác định được người duyệt, vui lòng thử lại sau.',
    'ยังไม่ได้รับข้อมูลผู้อนุมัติ กรุณาลองใหม่อีกครั้ง',
  ],
  '不支援的單別': ['Unsupported request type', 'Loại đơn không được hỗ trợ', 'ไม่รองรับคำขอประเภทนี้'],
  '處理失敗': ['Action failed', 'Xử lý thất bại', 'ดำเนินการไม่สำเร็จ'],
  '打卡失敗': ['Punch failed', 'Chấm công thất bại', 'ลงเวลาไม่สำเร็จ'],
  // 認領失敗：定義在 expo-team.ts
  '刪除失敗': ['Couldn\'t delete', 'Xóa thất bại', 'ลบไม่สำเร็จ'],
  '報名失敗': ['Sign-up failed', 'Đăng ký thất bại', 'สมัครไม่สำเร็จ'],
  '取消失敗': ['Couldn\'t cancel', 'Hủy thất bại', 'ยกเลิกไม่สำเร็จ'],
  '對方當天沒班': [
    'Your coworker has no shift that day',
    'Đồng nghiệp không có ca hôm đó',
    'เพื่อนร่วมงานไม่มีกะในวันนั้น',
  ],
  '不同門市，無法換班': [
    'Different store, can\'t swap shifts',
    'Khác cửa hàng, không thể đổi ca',
    'ต่างสาขากัน ไม่สามารถแลกกะได้',
  ],
  '已有未結案的換班申請': [
    'You already have an open shift swap request',
    'Bạn đã có một đơn đổi ca chưa xử lý xong',
    'มีคำขอแลกกะที่ยังไม่เสร็จสิ้นอยู่แล้ว',
  ],
};
