import { Tabs } from "expo-router";
import { PaperProvider } from "react-native-paper";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider>
        <Tabs>
          <Tabs.Screen name="(tabs)" options={{ title: "Home" }} />
          <Tabs.Screen name="history" options={{ title: "History" }} />
        </Tabs>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}
