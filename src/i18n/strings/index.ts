import type { StringTable } from '../types';
import { appStrings } from './app';
import { approvalsStrings } from './approvals';
import { clockStrings } from './clock';
import { commonStrings } from './common';
import { expoAttendanceStrings } from './expo-attendance';
import { expoAuthStrings } from './expo-auth';
import { expoPayrollStrings } from './expo-payroll';
import { expoFormsStrings } from './expo-forms';
import { expoClockStrings } from './expo-clock';
import { expoDataStrings } from './expo-data';
import { expoMeStrings } from './expo-me';
import { expoRequestsStrings } from './expo-requests';
import { expoTeamStrings } from './expo-team';
import { meStrings } from './me';
import { requestsStrings } from './requests';
import { salaryScheduleStrings } from './salary-schedule';

/**
 * 全部譯文。中文原文 → [English, Tiếng Việt, ไทย]。
 *
 * 依模組分檔只是為了好維護；查詢時合成一張表。common 放最後，
 * 共用詞彙以它為準 —— 模組檔不小心重複定義也不會蓋掉共用的翻法
 * （scripts/check-i18n.ts 會抓出重複）。
 *
 * 前七張表從 Flutter 版搬來，譯文逐字相同；Expo 版才有的畫面
 * 另外放在 expo-*.ts。
 */
export const stringTables: Record<string, StringTable> = {
  app: appStrings,
  approvals: approvalsStrings,
  clock: clockStrings,
  me: meStrings,
  requests: requestsStrings,
  'salary-schedule': salaryScheduleStrings,
  'expo-clock': expoClockStrings,
  'expo-requests': expoRequestsStrings,
  'expo-team': expoTeamStrings,
  'expo-me': expoMeStrings,
  'expo-data': expoDataStrings,
  'expo-attendance': expoAttendanceStrings,
  'expo-auth': expoAuthStrings,
  'expo-payroll': expoPayrollStrings,
  'expo-forms': expoFormsStrings,
  common: commonStrings,
};

export const allStrings: StringTable = Object.assign({}, ...Object.values(stringTables));
