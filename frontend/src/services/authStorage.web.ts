
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AuthSession } from "./authStorage.types";

const SESSION_KEY = "fleurish_auth_session";

export const saveAuthSession = async (
  session: AuthSession,
): Promise<void> => {
  await AsyncStorage.setItem(
    SESSION_KEY,
    JSON.stringify(session),
  );
};

export const getAuthSession = async (): Promise<AuthSession | null> => {
  const session = await AsyncStorage.getItem(SESSION_KEY);

  return session ? (JSON.parse(session) as AuthSession) : null;
};

export const clearAuthSession = async (): Promise<void> => {
  await AsyncStorage.removeItem(SESSION_KEY);
};