import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/tab-bar';

// 五個分頁。導覽列整個自訂（浮動黑膠囊 + 中央＋），
// 所以這裡只登記畫面，長相交給 FloatingTabBar。
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="clock" />
      <Tabs.Screen name="index" />
      <Tabs.Screen name="requests" />
      <Tabs.Screen name="inbox" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
