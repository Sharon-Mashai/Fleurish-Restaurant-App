
import * as SecureStore from "expo-secure-store";
import type { AuthSession } from "./authStorage.types";

const SESSION_KEY = "fleurish_auth_session";

export const saveAuthSession = async (
  session: AuthSession,
): Promise<void> => {
  await SecureStore.setItemAsync(
    SESSION_KEY,
    JSON.stringify(session),
  );
};

export const getAuthSession = async (): Promise<AuthSession | null> => {
  const session = await SecureStore.getItemAsync(SESSION_KEY);

  return session ? (JSON.parse(session) as AuthSession) : null;
};

export const clearAuthSession = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(SESSION_KEY);
};
