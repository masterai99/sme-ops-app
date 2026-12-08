import type { StringTable } from '../types';

// 後端資料裡的固定詞彙 —— 文件分類、職稱、部門。
//
// 這些是資料庫裡的值（不是程式碼裡的字串），所以 check-i18n 掃不到；
// 清單是 2026-12-08 從 liff_list_documents / liff_list_employees 實際撈出來的
// 全部值。後台新增分類、職稱或部門時要回來補，沒補到的會原樣顯示中文。
//
// 門市名、人名不翻 —— 那是專有名詞。
export const expoDataStrings: StringTable = {
  // ── 文件分類（「表單」在 expo-requests.ts） ──
  '制度規章': ['Policies & regulations', 'Quy chế & nội quy', 'ระเบียบและข้อบังคับ'],
  '合約範本': ['Contract templates', 'Mẫu hợp đồng', 'แม่แบบสัญญา'],
  '報告': ['Reports', 'Báo cáo', 'รายงาน'],

  // ── 職稱 ──
  '董事長': ['Chairman', 'Chủ tịch HĐQT', 'ประธานกรรมการ'],
  '執行長': ['CEO', 'Giám đốc điều hành', 'ประธานเจ้าหน้าที่บริหาร'],
  '總監': ['Director', 'Giám đốc bộ phận', 'ผู้อำนวยการฝ่าย'],
  '經理': ['Manager', 'Quản lý', 'ผู้จัดการ'],
  '企劃經理': ['Planning manager', 'Quản lý kế hoạch', 'ผู้จัดการฝ่ายวางแผน'],
  '主任': ['Section chief', 'Chủ nhiệm', 'หัวหน้าแผนก'],
  '督導': ['Area supervisor', 'Giám sát khu vực', 'ผู้ดูแลเขต'],
  '店長': ['Store manager', 'Cửa hàng trưởng', 'ผู้จัดการร้าน'],
  '儲備幹部': ['Management trainee', 'Quản lý dự bị', 'ผู้บริหารฝึกหัด'],
  '門市人員': ['Store staff', 'Nhân viên cửa hàng', 'พนักงานร้าน'],
  '兼職人員': ['Part-time staff', 'Nhân viên bán thời gian', 'พนักงานพาร์ทไทม์'],
  '專員': ['Specialist', 'Chuyên viên', 'เจ้าหน้าที่'],
  '工程師': ['Engineer', 'Kỹ sư', 'วิศวกร'],
  '顧問': ['Consultant', 'Cố vấn', 'ที่ปรึกษา'],
  '系統管理員': ['System administrator', 'Quản trị hệ thống', 'ผู้ดูแลระบบ'],
  '系統管理員(測試)': ['System administrator (test)', 'Quản trị hệ thống (thử nghiệm)', 'ผู้ดูแลระบบ (ทดสอบ)'],

  // ── 部門 ──
  '營運部': ['Operations', 'Phòng Vận hành', 'ฝ่ายปฏิบัติการ'],
  '人力資源管理部': ['Human Resources', 'Phòng Nhân sự', 'ฝ่ายทรัพยากรบุคคล'],
  '品牌行銷部': ['Brand Marketing', 'Phòng Marketing thương hiệu', 'ฝ่ายการตลาดแบรนด์'],
  '財務部': ['Finance', 'Phòng Tài chính', 'ฝ่ายการเงิน'],
  '採購部': ['Purchasing', 'Phòng Thu mua', 'ฝ่ายจัดซื้อ'],
  '倉儲物流部': ['Warehousing & Logistics', 'Phòng Kho vận', 'ฝ่ายคลังสินค้าและโลจิสติกส์'],
  '工務部': ['Facilities', 'Phòng Kỹ thuật công trình', 'ฝ่ายวิศวกรรมอาคาร'],
  '稽核室': ['Internal Audit', 'Phòng Kiểm toán nội bộ', 'สำนักตรวจสอบภายใน'],
  '執行長室': ["CEO's Office", 'Văn phòng Giám đốc điều hành', 'สำนักงานประธานเจ้าหน้าที่บริหาร'],
  '餐飲新事業部': ['New F&B Business', 'Phòng Kinh doanh F&B mới', 'ฝ่ายธุรกิจอาหารและเครื่องดื่มใหม่'],
  '加盟展店事業部': ['Franchise & Expansion', 'Phòng Nhượng quyền & Mở rộng', 'ฝ่ายแฟรนไชส์และขยายสาขา'],
  '外部接案': ['External contractor', 'Cộng tác viên bên ngoài', 'ผู้รับจ้างภายนอก'],
};
