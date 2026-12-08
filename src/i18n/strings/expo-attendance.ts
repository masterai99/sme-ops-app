import type { StringTable } from '../types';

// Expo 版打卡頁（useClock 改版）、首頁快速打卡、首頁功能選單的文字。
// 新譯文尚需母語人士審閱。
export const expoAttendanceStrings: StringTable = {
  // ── 打卡頁：GPS 定位卡 ──
  'GPS 定位狀態': ['GPS location', 'Trạng thái định vị GPS', 'สถานะตำแหน่ง GPS'],
  '外出模式 — 免位置驗證': [
    'Off-site mode — no location check',
    'Chế độ ra ngoài — không cần xác minh vị trí',
    'โหมดนอกสถานที่ — ไม่ต้องยืนยันตำแหน่ง',
  ],
  '位置僅背景記錄，不影響打卡': [
    'Location is only logged in the background and won\'t affect your punch',
    'Vị trí chỉ được ghi lại ở nền, không ảnh hưởng chấm công',
    'บันทึกตำแหน่งไว้เบื้องหลังเท่านั้น ไม่มีผลต่อการลงเวลา',
  ],
  '讀不到打卡門市設定；若店方請你支援，可切「外出」模式打卡，或聯絡管理員確認門市指派。': [
    'Can\'t load your clock-in store. If you\'re helping out at a store, switch to "Off-site" mode, or ask your admin to check your store assignment.',
    'Không đọc được cửa hàng chấm công của bạn. Nếu được nhờ hỗ trợ cửa hàng, hãy chuyển sang chế độ "Ra ngoài", hoặc liên hệ quản trị viên để kiểm tra cửa hàng được gán.',
    'ไม่พบสาขาสำหรับลงเวลาของคุณ หากได้รับมอบหมายให้ไปช่วยที่สาขา ให้เปลี่ยนเป็นโหมด "นอกสถานที่" หรือติดต่อผู้ดูแลระบบเพื่อตรวจสอบสาขาที่ผูกไว้',
  ],
  '定位權限未開啟': ['Location permission is off', 'Chưa bật quyền vị trí', 'ยังไม่ได้เปิดสิทธิ์ตำแหน่ง'],
  '請到系統設定允許定位後重試': [
    'Allow location in Settings, then try again',
    'Hãy cho phép định vị trong Cài đặt rồi thử lại',
    'กรุณาอนุญาตตำแหน่งในการตั้งค่าแล้วลองใหม่',
  ],
  '定位取得失敗': ['Couldn\'t get your location', 'Không lấy được vị trí', 'ระบุตำแหน่งไม่สำเร็จ'],
  '請按「重新定位」再試一次': [
    'Tap "Locate again" to retry',
    'Hãy bấm "Định vị lại" để thử lại',
    'กด "ระบุตำแหน่งใหม่" เพื่อลองอีกครั้ง',
  ],
  '門市：{name}': ['Store: {name}', 'Cửa hàng: {name}', 'สาขา: {name}'],
  '範圍：{r}m': ['Range: {r} m', 'Phạm vi: {r} m', 'ระยะ: {r} ม.'],
  '在打卡範圍內': ['Within clock-in range', 'Trong phạm vi chấm công', 'อยู่ในระยะลงเวลา'],
  '不在打卡範圍內': ['Outside clock-in range', 'Ngoài phạm vi chấm công', 'อยู่นอกระยะลงเวลา'],
  '距離門市 {d}': ['{d} from the store', 'Cách cửa hàng {d}', 'ห่างจากสาขา {d}'],
  '距離門市 {d}（需在 {r}m 以內，超出 {over}m）': [
    '{d} from the store (must be within {r} m, {over} m too far)',
    'Cách cửa hàng {d} (cần trong vòng {r} m, đang vượt {over} m)',
    'ห่างจากสาขา {d} (ต้องอยู่ภายใน {r} ม. เกินมา {over} ม.)',
  ],
  'GPS 已取得（門市未設座標，不限制範圍）': [
    'GPS found (the store has no location set, so range isn\'t checked)',
    'Đã có GPS (cửa hàng chưa cài tọa độ, không giới hạn phạm vi)',
    'ได้ตำแหน่ง GPS แล้ว (สาขายังไม่ได้ตั้งพิกัด จึงไม่จำกัดระยะ)',
  ],

  // ── 打卡頁：打卡模式與大圓鈕 ──
  '外出打卡：免位置驗證，紀錄標籤為「外出」。': [
    'Off-site punch: no location check. The record is tagged "Off-site".',
    'Chấm công ra ngoài: không cần xác minh vị trí, bản ghi được gắn nhãn "Ra ngoài".',
    'ลงเวลานอกสถานที่: ไม่ต้องยืนยันตำแหน่ง บันทึกจะติดป้าย "นอกสถานที่"',
  ],
  '一般打卡：須在店內網路或 GPS 範圍內。': [
    'Normal punch: you must be on the store network or within GPS range.',
    'Chấm công thường: phải dùng mạng cửa hàng hoặc ở trong phạm vi GPS.',
    'ลงเวลาปกติ: ต้องเชื่อมต่อเครือข่ายของสาขาหรืออยู่ในระยะ GPS',
  ],
  '範圍外': ['Out of range', 'Ngoài phạm vi', 'นอกระยะ'],

  // ── 打卡結果對話框（useClock） ──
  '打卡成功': ['Punch recorded', 'Chấm công thành công', 'ลงเวลาสำเร็จ'],
  '上班已記錄': ['Clock-in recorded', 'Đã ghi nhận vào ca', 'บันทึกเวลาเข้างานแล้ว'],
  '下班已記錄': ['Clock-out recorded', 'Đã ghi nhận tan ca', 'บันทึกเวลาออกงานแล้ว'],
  'GPS 精度不足': ['GPS accuracy too low', 'Độ chính xác GPS chưa đủ', 'ความแม่นยำ GPS ไม่พอ'],
  '確認要用目前位置補送嗎？時間照樣算數。': [
    'Submit with your current location anyway? Your time still counts.',
    'Vẫn gửi với vị trí hiện tại? Giờ chấm công vẫn được tính.',
    'ส่งด้วยตำแหน่งปัจจุบันเลยไหม เวลาจะยังนับตามปกติ',
  ],
  '請稍後再試': ['Please try again later', 'Vui lòng thử lại sau', 'กรุณาลองใหม่ภายหลัง'],

  // ── 首頁：快速打卡卡 ──
  '快速打卡': ['Quick clock-in', 'Chấm công nhanh', 'ลงเวลาด่วน'],
  '外出模式 · 免位置驗證': [
    'Off-site mode · no location check',
    'Chế độ ra ngoài · không cần xác minh vị trí',
    'โหมดนอกสถานที่ · ไม่ต้องยืนยันตำแหน่ง',
  ],
  '未綁門市，可用外出打卡': [
    'No store assigned. You can clock in off-site',
    'Chưa gán cửa hàng, có thể chấm công ra ngoài',
    'ยังไม่ได้ผูกสาขา ลงเวลานอกสถานที่ได้',
  ],
  '定位未取得，請進打卡頁重試': [
    'No location yet. Open the clock page to retry',
    'Chưa có vị trí, hãy vào trang chấm công để thử lại',
    'ยังไม่ได้ตำแหน่ง กรุณาเข้าหน้าลงเวลาเพื่อลองใหม่',
  ],
  '已定位': ['Located', 'Đã định vị', 'ระบุตำแหน่งแล้ว'],
  '今日打卡已完成': ['Today\'s punches are done', 'Đã chấm công xong hôm nay', 'ลงเวลาวันนี้ครบแล้ว'],
  '範圍外 · 進打卡頁': ['Out of range · open clock page', 'Ngoài phạm vi · vào trang chấm công', 'นอกระยะ · ไปหน้าลงเวลา'],

  // ── 首頁：狀態列與功能選單 ──
  '已上班': ['Clocked in', 'Đã vào ca', 'เข้างานแล้ว'],
  '尚未打卡': ['Not clocked in', 'Chưa chấm công', 'ยังไม่ได้ลงเวลา'],
  '我的單': ['My requests', 'Đơn của tôi', 'คำขอของฉัน'],
  '{n} 件處理中': ['{n} in progress', '{n} đơn đang xử lý', 'กำลังดำเนินการ {n} รายการ'],
  '都處理好了': ['All done', 'Đã xử lý xong hết', 'เรียบร้อยหมดแล้ว'],
  '功能選單': ['Menu', 'Chức năng', 'เมนู'],
  '{n} 項功能': ['{n} features', '{n} chức năng', '{n} รายการ'],
  '查薪水': ['My pay', 'Xem lương', 'ดูเงินเดือน'],
  '假期餘額': ['Leave balance', 'Phép còn lại', 'วันลาคงเหลือ'],
  '簽核狀態': ['Approval status', 'Trạng thái duyệt', 'สถานะการอนุมัติ'],
  '報帳': ['Expenses', 'Thanh toán chi phí', 'เบิกค่าใช้จ่าย'],
};
