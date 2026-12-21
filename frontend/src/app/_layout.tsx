import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { PlayfairDisplay_400Regular, PlayfairDisplay_600SemiBold,} from "@expo-google-fonts/playfair-display";
import { Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold,} from "@expo-google-fonts/montserrat";
import ReduxProvider from "../redux/ReduxProvider";
import { NotificationProvider } from "../notifications/NotificationProvider";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "PlayfairDisplay-Regular": PlayfairDisplay_400Regular,
    "PlayfairDisplay-SemiBold": PlayfairDisplay_600SemiBold,
    "Montserrat-Regular": Montserrat_400Regular,
    "Montserrat-Medium": Montserrat_500Medium,
    "Montserrat-SemiBold": Montserrat_600SemiBold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ReduxProvider>
      <NotificationProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: "#FAF9F6",
            },
          }}
        />
      </NotificationProvider>
    </ReduxProvider>
  );
}
