import type { StringTable } from '../types';

// Expo 版送單表單（附件、額度小卡）、表單定義、簽核中心的文字。
// 新譯文尚需母語人士審閱。
export const expoFormsStrings: StringTable = {
  // ── 表單定義（formDefs.ts）：請假的附件欄 ──
  '附件證明': ['Supporting documents', 'Giấy tờ chứng minh', 'เอกสารประกอบ'],
  '病假／喪假／婚假／產假等需附證明（診斷書等），以免被駁回': [
    "Sick, bereavement, marriage and maternity leave need proof (e.g. a doctor's note), or the request may be rejected",
    'Nghỉ ốm, nghỉ tang, nghỉ cưới, nghỉ thai sản… cần kèm giấy tờ chứng minh (như giấy khám bệnh) để không bị từ chối',
    'ลาป่วย ลาไว้ทุกข์ ลาแต่งงาน ลาคลอด ฯลฯ ต้องแนบหลักฐาน (เช่น ใบรับรองแพทย์) เพื่อไม่ให้ถูกปฏิเสธ',
  ],

  // ── 送單表單（form/[id].tsx） ──
  '「{type}」需附上證明（診斷書／相關文件），以免被駁回': [
    "{type} needs proof attached (a doctor's note or other documents), or the request may be rejected",
    '{type} cần kèm giấy tờ chứng minh (giấy khám bệnh / tài liệu liên quan) để không bị từ chối',
    '{type} ต้องแนบหลักฐาน (ใบรับรองแพทย์ / เอกสารที่เกี่ยวข้อง) เพื่อไม่ให้ถูกปฏิเสธ',
  ],
  '需要相機權限才能拍照': [
    'Camera access is needed to take photos',
    'Cần cho phép dùng máy ảnh để chụp ảnh',
    'ต้องอนุญาตให้ใช้กล้องก่อนจึงจะถ่ายรูปได้',
  ],
  '需要相簿權限才能附檔': [
    'Photo access is needed to attach files',
    'Cần cho phép truy cập thư viện ảnh để đính kèm',
    'ต้องอนุญาตให้เข้าถึงคลังรูปภาพก่อนจึงจะแนบไฟล์ได้',
  ],
  '拍照': ['Camera', 'Chụp ảnh', 'ถ่ายรูป'],
  '相簿': ['Photos', 'Thư viện', 'คลังรูป'],

  // 請假餘額小卡
  '讀取餘額中…': ['Loading balance…', 'Đang tải số dư…', 'กำลังโหลดยอดคงเหลือ…'],
  '補休 · 可用': ['Comp time · available', 'Nghỉ bù · có thể dùng', 'วันหยุดชดเชย · ใช้ได้'],
  '加班換得的補休時數': [
    'Comp hours earned from overtime',
    'Số giờ nghỉ bù có được từ tăng ca',
    'ชั่วโมงหยุดชดเชยที่ได้จากการทำโอที',
  ],
  '此假別': ['This leave type', 'Loại phép này', 'ประเภทการลานี้'],
  '不限額度': ['No limit', 'Không giới hạn', 'ไม่จำกัดจำนวน'],
  '{label} · 可申請': ['{label} · available', '{label} · có thể xin', '{label} · ขอได้'],
  '剩 {remain} / 共 {total} 小時': [
    '{remain} of {total} hours left',
    'Còn {remain} / tổng {total} giờ',
    'เหลือ {remain} จาก {total} ชั่วโมง',
  ],
  '剩 {remain} / 共 {total} 小時 · 簽核中 {pending}': [
    '{remain} of {total} hours left · {pending} in approval',
    'Còn {remain} / tổng {total} giờ · {pending} đang chờ duyệt',
    'เหลือ {remain} จาก {total} ชั่วโมง · รออนุมัติ {pending}',
  ],

  // ── 簽核中心（(tabs)/approve.tsx） ──
  // 分類列的短標籤（只顯示用；資料層仍是「換班（待我同意）」等原本的 label）
  '換班·同意': ['Swap · OK', 'Đổi ca · Đồng ý', 'แลกกะ · ยินยอม'],
  '換班·核准': ['Swap · Approve', 'Đổi ca · Duyệt', 'แลกกะ · อนุมัติ'],
  '簽核中心': ['Approvals', 'Trung tâm duyệt đơn', 'ศูนย์อนุมัติ'],
  '待我簽核、待確認的單都在這': [
    'Everything waiting for your approval or confirmation',
    'Mọi đơn chờ bạn duyệt hoặc xác nhận đều ở đây',
    'คำขอที่รอคุณอนุมัติหรือยืนยันอยู่ที่นี่ทั้งหมด',
  ],
  '目前沒有待簽核的單': ['Nothing waiting for approval', 'Hiện không có đơn nào chờ duyệt', 'ตอนนี้ไม่มีคำขอที่รออนุมัติ'],
  '有人送單上來時會出現在這裡': [
    'Requests sent to you will show up here',
    'Khi có người gửi đơn lên, đơn sẽ hiện ở đây',
    'เมื่อมีคนส่งคำขอมา จะแสดงที่นี่',
  ],
  '這個分類沒有待簽核的單': [
    'Nothing waiting in this category',
    'Mục này không có đơn chờ duyệt',
    'หมวดนี้ไม่มีคำขอที่รออนุมัติ',
  ],
  '申請人': ['Applicant', 'Người nộp đơn', 'ผู้ยื่นคำขอ'],
};
