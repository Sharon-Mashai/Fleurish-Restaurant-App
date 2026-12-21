import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface ConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
  errorMessage?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmationModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "CANCEL",
  destructive = false,
  isLoading = false,
  errorMessage,
  onCancel,
  onConfirm,
}: ConfirmationModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isLoading) onCancel();
      }}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss confirmation"
          disabled={isLoading}
          onPress={onCancel}
          style={styles.backdrop}
        />
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          {errorMessage ? (
            <Text style={styles.errorMessage}>{errorMessage}</Text>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={isLoading}
              onPress={onCancel}
              style={[styles.actionButton, styles.cancelButton]}
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isLoading}
              onPress={onConfirm}
              style={[
                styles.actionButton,
                styles.confirmButton,
                destructive ? styles.destructiveButton : null,
                isLoading ? styles.disabledButton : null,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmText}>{confirmLabel}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "rgba(23, 23, 23, 0.48)",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  dialog: {
    width: "100%",
    maxWidth: 420,
    padding: 24,
    borderRadius: 12,
    backgroundColor: "#FAF9F6",
  },
  title: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 23,
  },
  message: {
    marginTop: 10,
    color: "#77766D",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    lineHeight: 19,
  },
  errorMessage: {
    marginTop: 12,
    color: "#9C4038",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    lineHeight: 17,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 24,
  },
  actionButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#D8D4CC",
    backgroundColor: "#FFFFFF",
  },
  confirmButton: {
    minWidth: 120,
    backgroundColor: "#343A31",
  },
  destructiveButton: {
    backgroundColor: "#9C4038",
  },
  disabledButton: {
    opacity: 0.6,
  },
  cancelText: {
    color: "#666666",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 0.8,
  },
  confirmText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 0.8,
  },
});
