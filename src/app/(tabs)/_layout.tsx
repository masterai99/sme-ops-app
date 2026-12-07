import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/tab-bar';

// 分頁：首頁(index)／出勤(clock)／簽核中心(approve,主管)／通知(inbox)／我的(more)。
// requests(送單目錄)仍登記著、可從出勤進，但不在底部列。導覽長相全交給 FloatingTabBar。
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="clock" />
      <Tabs.Screen name="approve" />
      <Tabs.Screen name="inbox" />
      <Tabs.Screen name="more" />
      <Tabs.Screen name="requests" />
    </Tabs>
  );
}
