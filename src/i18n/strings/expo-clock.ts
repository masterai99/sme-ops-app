import type { StringTable } from '../types';

// Expo 版才有的文字（打卡、首頁、出勤、打卡異常、班表）。Flutter 版的表裡已有的詞不要再定義一次 ——
// 先在其他表找，查得到就直接用同一個中文鍵。
// 新譯文尚需母語人士審閱。
export const expoClockStrings: StringTable = {
  // ── 打卡頁 ──
  '今天班表 {shift}': ['Today\'s shift {shift}', 'Ca hôm nay {shift}', 'กะวันนี้ {shift}'],
  '下班 {time}': ['Out {time}', 'Tan ca {time}', 'ออกงาน {time}'],
  '外出上班': ['Clock in off-site', 'Vào ca ra ngoài', 'เข้างานนอกสถานที่'],
  '外出下班': ['Clock out off-site', 'Tan ca ra ngoài', 'ออกงานนอกสถานที่'],
  '工時': ['Hours worked', 'Giờ làm', 'ชั่วโมงทำงาน'],
  '今天還沒有打卡紀錄。': [
    'No punches today yet.',
    'Hôm nay chưa có lượt chấm công nào.',
    'วันนี้ยังไม่มีบันทึกการลงเวลา',
  ],
  '今天還沒有打卡紀錄。班表 {shift}。': [
    'No punches today yet. Shift {shift}.',
    'Hôm nay chưa có lượt chấm công nào. Ca {shift}.',
    'วันนี้ยังไม่มีบันทึกการลงเวลา กะ {shift}',
  ],
  '地點：{name}': ['Location: {name}', 'Địa điểm: {name}', 'สถานที่: {name}'],

  // ── 打卡頁：定位卡 ──
  '定位權限': ['Location permission', 'Quyền vị trí', 'สิทธิ์เข้าถึงตำแหน่ง'],
  '未允許，請到系統設定開啟': [
    'Not allowed. Turn it on in Settings',
    'Chưa cho phép, hãy bật trong Cài đặt',
    'ยังไม่อนุญาต กรุณาเปิดในการตั้งค่า',
  ],
  '定位': ['Location', 'Vị trí', 'ตำแหน่ง'],
  '取得失敗，請重試': [
    'Couldn\'t get it. Please retry',
    'Không lấy được, vui lòng thử lại',
    'ระบุไม่สำเร็จ กรุณาลองใหม่',
  ],
  '門市座標': ['Store location', 'Tọa độ cửa hàng', 'พิกัดสาขา'],
  '未設定，改用門市網路判定': [
    'Not set. The store network will be used',
    'Chưa cài, sẽ xác định qua mạng cửa hàng',
    'ยังไม่ได้ตั้งค่า จะใช้เครือข่ายของสาขาแทน',
  ],
  '須在門市 GPS 範圍或門市網路內才打得成功；在門市 Wi-Fi 下，GPS 不過系統會改用網路位置判定。': [
    'You must be within the store\'s GPS range or on the store network. On the store Wi-Fi, if GPS fails, the system checks your location by network instead.',
    'Phải ở trong phạm vi GPS hoặc dùng mạng của cửa hàng mới chấm công được. Khi dùng Wi-Fi cửa hàng, nếu GPS không đạt, hệ thống sẽ xác định vị trí qua mạng.',
    'ต้องอยู่ในระยะ GPS ของสาขาหรือเชื่อมต่อเครือข่ายของสาขาจึงจะลงเวลาได้ หากใช้ Wi-Fi ของสาขาแล้ว GPS ไม่ผ่าน ระบบจะใช้ตำแหน่งจากเครือข่ายแทน',
  ],
  '打卡方式': ['How to clock in', 'Cách chấm công', 'วิธีลงเวลา'],
  '你目前沒有綁定打卡門市（總部／職務多半如此）。若店方請你支援門市，可用上方「外出」模式打卡，不驗門市範圍。': [
    'You\'re not assigned to a clock-in store (common for HQ roles). If you\'re asked to help at a store, use "Off-site" mode above. Store range won\'t be checked.',
    'Bạn chưa được gán cửa hàng chấm công (thường gặp ở văn phòng trụ sở). Nếu được nhờ hỗ trợ cửa hàng, hãy dùng chế độ "Ra ngoài" ở trên, không cần xác minh phạm vi cửa hàng.',
    'คุณยังไม่ได้ผูกกับสาขาสำหรับลงเวลา (มักเป็นกรณีของสำนักงานใหญ่) หากได้รับมอบหมายให้ไปช่วยที่สาขา ให้ใช้โหมด "นอกสถานที่" ด้านบน ระบบจะไม่ตรวจระยะของสาขา',
  ],

  // ── 首頁 ──
  '已下班': ['Clocked out', 'Đã tan ca', 'ออกงานแล้ว'],

  // ── 打卡異常 ──
  '異常': ['Exception', 'Bất thường', 'ผิดปกติ'],
  '這個月沒有打卡異常': [
    'No clock exceptions this month',
    'Tháng này không có chấm công bất thường',
    'เดือนนี้ไม่มีการลงเวลาผิดปกติ',
  ],
  '缺卡或工時對不上的日子會列在這裡': [
    'Days with missing punches or mismatched hours will appear here',
    'Những ngày thiếu chấm công hoặc giờ làm không khớp sẽ hiện ở đây',
    'วันที่ลงเวลาไม่ครบหรือชั่วโมงไม่ตรงจะแสดงที่นี่',
  ],
  '應上班表': ['Scheduled shift', 'Ca theo lịch', 'กะตามตาราง'],
  '實際打卡': ['Actual punches', 'Chấm công thực tế', 'ลงเวลาจริง'],

  // ── 我的班表 ──
  '點未來有班的日期可申請換班': [
    'Tap an upcoming shift day to request a swap',
    'Chạm vào ngày có ca sắp tới để xin đổi ca',
    'แตะวันที่มีกะที่จะถึงเพื่อขอแลกกะ',
  ],
};
