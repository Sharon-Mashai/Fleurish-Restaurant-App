import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { store } from "./store";
import { setCredentials } from "./slices/authSlice";
import {
  getAuthSession,
  clearAuthSession,
} from "../services/authStorage";

interface ReduxProviderProps {
  children: React.ReactNode;
}

export default function ReduxProvider({ children }: ReduxProviderProps) {
  const [isRestoringSession, setIsRestoringSession] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const session = await getAuthSession();

        if (session) {
          store.dispatch(setCredentials(session));
        }
      } catch {
        await clearAuthSession();
      } finally {
        setIsRestoringSession(false);
      }
    };

    void restoreSession();
  }, []);

  if (isRestoringSession) {
    return null;
  }

  return <Provider store={store}>{children}</Provider>;
}