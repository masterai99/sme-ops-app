// 從 Flutter 版 lib/core/i18n/strings/clock.dart 轉過來 —— 譯文逐字沿用，兩邊改一邊時記得同步。
import type { StringTable } from '../types';

// 中文原文 → (English, Tiếng Việt, ไทย)。共用詞彙在 common.ts，這裡不要重複定義。
export const clockStrings: StringTable = {
  // ── 頁首與今日紀錄 ──
  '尚未上班': ['Not clocked in', 'Chưa vào ca', 'ยังไม่เข้างาน'],
  '上班中': ['On shift', 'Đang trong ca', 'กำลังทำงาน'],
  '今日完成': ['Done for today', 'Xong hôm nay', 'เสร็จสิ้นวันนี้'],
  '今日紀錄': ['Today\'s record', 'Chấm công hôm nay', 'บันทึกวันนี้'],
  '狀態': ['Status', 'Trạng thái', 'สถานะ'],
  '今天的卡都打完了': [
    'All punches done for today',
    'Hôm nay bạn đã chấm công đủ',
    'วันนี้ลงเวลาครบแล้ว',
  ],
  '辛苦了': ['Thanks for your hard work', 'Bạn vất vả rồi', 'ขอบคุณสำหรับวันนี้'],
  '下班打卡後無法再修改，確認真的要下班了再按': [
    'You can\'t change it after clocking out. Only tap when you\'re really leaving.',
    'Sau khi chấm công tan ca sẽ không sửa được. Chỉ bấm khi bạn thật sự tan ca.',
    'หลังลงเวลาออกงานแล้วจะแก้ไขไม่ได้ กรุณากดเมื่อพร้อมออกงานจริงเท่านั้น',
  ],

  // ── 主按鈕 ──
  '上班打卡': ['Clock in', 'Chấm công vào ca', 'ลงเวลาเข้างาน'],
  '下班打卡': ['Clock out', 'Chấm công tan ca', 'ลงเวลาออกงาน'],
  '今日已完成': ['Done for today', 'Hôm nay đã xong', 'วันนี้เสร็จแล้ว'],
  '送出中…': ['Submitting…', 'Đang gửi…', 'กำลังส่ง…'],

  // ── 打卡流程的對話框與提示 ──
  '請先用 LINE 登入後再打卡。': [
    'Please sign in with LINE before clocking in.',
    'Vui lòng đăng nhập bằng LINE trước khi chấm công.',
    'กรุณาเข้าสู่ระบบด้วย LINE ก่อนลงเวลา',
  ],
  '無法取得位置': [
    'Can\'t get your location',
    'Không lấy được vị trí',
    'ไม่สามารถระบุตำแหน่งได้',
  ],
  '仍可送出：若你在門市網路下，系統會改用網路位置判定。': [
    'You can still submit: if you\'re on the store\'s network, the system will check your location by network instead.',
    'Bạn vẫn có thể gửi: nếu bạn đang dùng mạng của cửa hàng, hệ thống sẽ xác định vị trí qua mạng.',
    'ยังส่งได้: หากคุณเชื่อมต่อเครือข่ายของสาขา ระบบจะใช้ตำแหน่งจากเครือข่ายแทน',
  ],
  '打卡時間一樣會被記錄。': [
    'Your clock time will still be recorded.',
    'Giờ chấm công vẫn được ghi lại.',
    'ระบบจะยังบันทึกเวลาของคุณไว้',
  ],
  '仍要打卡': ['Clock anyway', 'Vẫn chấm công', 'ลงเวลาต่อ'],
  'GPS 定位不穩定': [
    'GPS signal is unstable',
    'Tín hiệu GPS không ổn định',
    'สัญญาณ GPS ไม่เสถียร',
  ],
  '仍要打卡的話，位置僅供參考，打卡時間會照樣記錄。': [
    'If you clock anyway, the location is for reference only. Your clock time will still be recorded.',
    'Nếu vẫn chấm công, vị trí chỉ để tham khảo, giờ chấm công vẫn được ghi lại.',
    'หากลงเวลาต่อ ตำแหน่งจะใช้อ้างอิงเท่านั้น และระบบจะยังบันทึกเวลาไว้ตามปกติ',
  ],
  '上班打卡成功': ['Clocked in', 'Đã chấm công vào ca', 'ลงเวลาเข้างานสำเร็จ'],
  '下班打卡成功': ['Clocked out', 'Đã chấm công tan ca', 'ลงเวลาออกงานสำเร็จ'],
  '上班打卡成功 · {where}': [
    'Clocked in · {where}',
    'Đã chấm công vào ca · {where}',
    'ลงเวลาเข้างานสำเร็จ · {where}',
  ],
  '下班打卡成功 · {where}': [
    'Clocked out · {where}',
    'Đã chấm công tan ca · {where}',
    'ลงเวลาออกงานสำเร็จ · {where}',
  ],
  '提醒': ['Reminder', 'Nhắc nhở', 'ข้อความเตือน'],
  '打卡未完成': [
    'Punch not recorded',
    'Chấm công chưa thành công',
    'ลงเวลาไม่สำเร็จ',
  ],
  '不在門市範圍內': [
    'Not within store range',
    'Không ở trong phạm vi cửa hàng',
    'ไม่อยู่ในระยะของสาขา',
  ],
  '你被授權的門市：{stores}': [
    'Your authorized stores: {stores}',
    'Cửa hàng bạn được phép chấm công: {stores}',
    'สาขาที่คุณได้รับสิทธิ์: {stores}',
  ],
  // 列舉分隔符：中文用頓號，其他語言用逗號
  '、': [', ', ', ', ', '],
  '改用外出打卡': [
    'Clock in as off-site',
    'Chuyển sang chấm công ra ngoài',
    'เปลี่ยนเป็นลงเวลานอกสถานที่',
  ],

  // ── 位置卡 ──
  '定位中…': ['Locating…', 'Đang định vị…', 'กำลังระบุตำแหน่ง…'],
  '定位失敗': ['Location failed', 'Định vị thất bại', 'ระบุตำแหน่งไม่สำเร็จ'],
  '無法比對門市': ['No store match', 'Không khớp cửa hàng', 'ไม่พบสาขาที่ตรงกัน'],
  '在範圍內': ['In range', 'Trong phạm vi', 'อยู่ในระยะ'],
  '超出範圍': ['Out of range', 'Ngoài phạm vi', 'อยู่นอกระยะ'],
  '目前位置': ['Current location', 'Vị trí hiện tại', 'ตำแหน่งปัจจุบัน'],
  '重新定位': ['Locate again', 'Định vị lại', 'ระบุตำแหน่งใหม่'],
  '最近門市': ['Nearest store', 'Cửa hàng gần nhất', 'สาขาที่ใกล้ที่สุด'],
  '距離': ['Distance', 'Khoảng cách', 'ระยะทาง'],
  '{d} 公尺（允許 {r}m）': [
    '{d} m (allowed {r} m)',
    '{d} m (cho phép {r} m)',
    '{d} ม. (อนุญาต {r} ม.)',
  ],
  '門市未設定座標': [
    'Store location not set',
    'Cửa hàng chưa cài tọa độ',
    'สาขายังไม่ได้ตั้งค่าพิกัด',
  ],
  'GPS 精度': ['GPS accuracy', 'Độ chính xác GPS', 'ความแม่นยำ GPS'],
  '{n} 公尺': ['{n} m', '{n} m', '{n} ม.'],
  'GPS 訊號較弱，定位僅供參考。仍可打卡，時間照樣記錄。': [
    'Weak GPS signal. Location is for reference only. You can still clock in and the time will be recorded.',
    'Tín hiệu GPS yếu, vị trí chỉ để tham khảo. Bạn vẫn chấm công được, giờ vẫn được ghi lại.',
    'สัญญาณ GPS อ่อน ตำแหน่งใช้อ้างอิงเท่านั้น ยังลงเวลาได้และระบบจะบันทึกเวลาไว้ตามปกติ',
  ],

  // ── 打卡模式 ──
  '打卡模式': ['Clock-in mode', 'Chế độ chấm công', 'โหมดลงเวลา'],
  '須在門市 GPS 範圍或門市網路內': [
    'Must be within the store\'s GPS range or on the store network',
    'Phải ở trong phạm vi GPS hoặc dùng mạng của cửa hàng',
    'ต้องอยู่ในระยะ GPS ของสาขาหรือเชื่อมต่อเครือข่ายของสาขา',
  ],
  '免位置驗證，紀錄會標記為「外出」': [
    'No location check. The record will be marked "Off-site".',
    'Không cần xác minh vị trí, bản ghi sẽ được đánh dấu "Ra ngoài".',
    'ไม่ต้องยืนยันตำแหน่ง บันทึกจะถูกระบุว่า "นอกสถานที่"',
  ],

  // ── clock_api：打卡送出時產生的訊息 ──
  '後端回應格式不符，請聯絡管理員': [
    'Unexpected server response. Please contact your administrator.',
    'Phản hồi từ máy chủ không đúng định dạng, vui lòng liên hệ quản trị viên.',
    'การตอบกลับจากเซิร์ฟเวอร์ไม่ถูกต้อง กรุณาติดต่อผู้ดูแลระบบ',
  ],
  '打卡未完成，請再試一次': [
    'Punch not recorded. Please try again.',
    'Chấm công chưa thành công, vui lòng thử lại.',
    'ลงเวลาไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
  ],
  '連線中繼失敗（{status}），請稍後再試': [
    'Connection relay failed ({status}). Please try again later.',
    'Lỗi kết nối trung gian ({status}), vui lòng thử lại sau.',
    'การเชื่อมต่อผ่านตัวกลางล้มเหลว ({status}) กรุณาลองใหม่ภายหลัง',
  ],
  '目前沒有網路連線': [
    'No internet connection',
    'Hiện không có kết nối mạng',
    'ไม่มีการเชื่อมต่ออินเทอร์เน็ต',
  ],
  '連線中斷，請稍後再試': [
    'Connection lost. Please try again later.',
    'Mất kết nối, vui lòng thử lại sau.',
    'การเชื่อมต่อขาดหาย กรุณาลองใหม่ภายหลัง',
  ],
  '打卡失敗：{e}': [
    'Punch failed: {e}',
    'Chấm công thất bại: {e}',
    'ลงเวลาไม่สำเร็จ: {e}',
  ],
  '打卡失敗（{status}）': [
    'Punch failed ({status})',
    'Chấm công thất bại ({status})',
    'ลงเวลาไม่สำเร็จ ({status})',
  ],
  '伺服器暫時無法處理（{status}），請稍後再試': [
    'Server temporarily unavailable ({status}). Please try again later.',
    'Máy chủ tạm thời không xử lý được ({status}), vui lòng thử lại sau.',
    'เซิร์ฟเวอร์ไม่สามารถดำเนินการได้ชั่วคราว ({status}) กรุณาลองใหม่ภายหลัง',
  ],

  // ── location_service：定位錯誤 ──
  '手機的定位功能沒有開啟，請到設定中開啟': [
    'Location is turned off on your phone. Please turn it on in Settings.',
    'Định vị trên điện thoại đang tắt, vui lòng bật trong Cài đặt.',
    'ยังไม่ได้เปิดบริการตำแหน่งในโทรศัพท์ กรุณาเปิดในการตั้งค่า',
  ],
  '需要定位權限才能打卡，請允許存取位置': [
    'Location permission is required to clock in. Please allow location access.',
    'Cần quyền vị trí để chấm công, vui lòng cho phép truy cập vị trí.',
    'ต้องอนุญาตการเข้าถึงตำแหน่งจึงจะลงเวลาได้ กรุณากดอนุญาต',
  ],
  '定位權限已被永久拒絕，請到系統設定中開啟': [
    'Location permission was permanently denied. Please enable it in system settings.',
    'Quyền vị trí đã bị từ chối vĩnh viễn, vui lòng bật lại trong cài đặt hệ thống.',
    'สิทธิ์เข้าถึงตำแหน่งถูกปฏิเสธถาวร กรุณาเปิดในการตั้งค่าระบบ',
  ],
  '定位時間過長，請移動到收訊較好的地方再試': [
    'Locating is taking too long. Move to a spot with better signal and try again.',
    'Định vị quá lâu, vui lòng di chuyển đến nơi có sóng tốt hơn rồi thử lại.',
    'ใช้เวลาระบุตำแหน่งนานเกินไป กรุณาย้ายไปจุดที่สัญญาณดีกว่าแล้วลองใหม่',
  ],
  '無法取得位置，請稍後再試': [
    'Can\'t get your location. Please try again later.',
    'Không lấy được vị trí, vui lòng thử lại sau.',
    'ไม่สามารถระบุตำแหน่งได้ กรุณาลองใหม่ภายหลัง',
  ],
};
