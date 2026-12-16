import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import ReduxProvider from "../redux/ReduxProvider";

export default function RootLayout() {
  return (
    <ReduxProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#FAF9F6",
          },
        }}
      />
    </ReduxProvider>
  );
}
