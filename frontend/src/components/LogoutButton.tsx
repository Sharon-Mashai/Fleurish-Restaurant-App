import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Logout01Icon } from "@hugeicons/core-free-icons";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import { clearCredentials } from "../redux/slices/authSlice";
import { clearCart as clearCartState } from "../redux/slices/cartSlice";
import { logoutUser } from "../services/auth";
import { clearAuthSession } from "../services/authStorage";
import { useNotification } from "../notifications/NotificationProvider";
import ConfirmationModal from "./ConfirmationModal";

interface LogoutButtonProps {
  iconOnly?: boolean;
}

export default function LogoutButton({ iconOnly = false }: LogoutButtonProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const refreshToken = useAppSelector((state) => state.auth.refreshToken);
  const { notifySuccess, notifyError } = useNotification();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    let logoutFailed = false;

    try {
      if (refreshToken) {
        await logoutUser(refreshToken);
      }
    } catch {
      logoutFailed = true;
    }

    try {
      await clearAuthSession();
    } catch {
      setIsLoggingOut(false);
      notifyError(
        "We couldn't clear the saved session on this device. Please try again.",
      );
      return;
    }

    dispatch(clearCredentials());
    dispatch(clearCartState());
    setIsConfirmationVisible(false);
    router.replace("/login");

    if (logoutFailed) {
      notifyError(
        "Signed out on this device, but we couldn't revoke your server session. Please reconnect and sign in again.",
      );
    } else {
      notifySuccess("You have signed out successfully.");
    }

    setIsLoggingOut(false);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Log out"
        disabled={isLoggingOut}
        onPress={() => setIsConfirmationVisible(true)}
        style={({ pressed }) => [
          iconOnly ? styles.iconButton : styles.logoutButton,
          pressed && styles.pressed,
          isLoggingOut && styles.disabled,
        ]}
      >
        {iconOnly ? (
          <HugeiconsIcon
            icon={Logout01Icon}
            size={20}
            color="#9C4038"
            strokeWidth={2}
          />
        ) : (
          <Text style={styles.logoutButtonText}>LOG OUT</Text>
        )}
      </Pressable>

      <ConfirmationModal
        visible={isConfirmationVisible}
        title="Log out?"
        message="Are you sure you want to log out of your FLEURISH account?"
        confirmLabel="LOG OUT"
        destructive
        isLoading={isLoggingOut}
        onCancel={() => setIsConfirmationVisible(false)}
        onConfirm={() => void handleLogout()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#E8D6D2",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButton: {
    minHeight: 50,
    marginTop: 28,
    borderWidth: 1,
    borderColor: "#E8D6D2",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButtonText: {
    color: "#9C4038",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  pressed: {
    opacity: 0.65,
  },
  disabled: {
    opacity: 0.6,
  },
});
