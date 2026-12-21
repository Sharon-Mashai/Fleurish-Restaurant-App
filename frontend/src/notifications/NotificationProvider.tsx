import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

type NotificationType = "success" | "error";

interface Notification {
  type: NotificationType;
  message: string;
}

interface NotificationContextValue {
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
}

interface NotificationProviderProps {
  children: ReactNode;
}

const NotificationContext = createContext<NotificationContextValue | null>(
  null,
);

export function NotificationProvider({
  children,
}: NotificationProviderProps) {
  const [notification, setNotification] = useState<Notification | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissNotification = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setNotification(null);
  }, []);

  const showNotification = useCallback(
    (type: NotificationType, message: string) => {
      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current);
      }

      setNotification({ type, message });
      timeoutRef.current = setTimeout(() => {
        setNotification(null);
        timeoutRef.current = null;
      }, 3000);
    },
    [],
  );

  const notifySuccess = useCallback(
    (message: string) => showNotification("success", message),
    [showNotification],
  );
  const notifyError = useCallback(
    (message: string) => showNotification("error", message),
    [showNotification],
  );

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  const contextValue = useMemo(
    () => ({ notifySuccess, notifyError }),
    [notifySuccess, notifyError],
  );

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      {notification ? (
        <View pointerEvents="box-none" style={styles.host}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${notification.type}: ${notification.message}. Dismiss notification.`}
            accessibilityLiveRegion="polite"
            onPress={dismissNotification}
            style={[
              styles.banner,
              notification.type === "success"
                ? styles.successBanner
                : styles.errorBanner,
            ]}
          >
            <View style={styles.messageContent}>
              <Text style={styles.title}>
                {notification.type === "success" ? "SUCCESS" : "ERROR"}
              </Text>
              <Text style={styles.message}>{notification.message}</Text>
            </View>
            <Text style={styles.dismiss}>X</Text>
          </Pressable>
        </View>
      ) : null}
    </NotificationContext.Provider>
  );
}

export function useNotification(): NotificationContextValue {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotification must be used within a NotificationProvider.",
    );
  }

  return context;
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    top: 52,
    left: 0,
    right: 0,
    zIndex: 1000,
    alignItems: "flex-start",
    paddingHorizontal: 16,
  },
  banner: {
    width: "100%",
    maxWidth: 480,
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 10,
    elevation: 8,
    shadowColor: "#171717",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  successBanner: {
    backgroundColor: "#287A45",
  },
  errorBanner: {
    backgroundColor: "#B3261E",
  },
  messageContent: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    marginBottom: 3,
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.2,
  },
  message: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-Medium",
    fontSize: 11,
    lineHeight: 16,
    textAlign: "left",
  },
  dismiss: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
    paddingHorizontal: 4,
  },
});
