import type { ReactNode } from "react";
import {
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface PopupFormModalProps {
  visible: boolean;
  title: string;
  closeDisabled?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export default function PopupFormModal({
  visible,
  title,
  closeDisabled = false,
  onClose,
  children,
}: PopupFormModalProps) {
  const closeIfEnabled = () => {
    if (!closeDisabled) onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeIfEnabled}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close form"
          disabled={closeDisabled}
          onPress={onClose}
          style={styles.backdrop}
        />
        <View style={styles.dialog}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close form"
              disabled={closeDisabled}
              onPress={onClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>X</Text>
            </Pressable>
          </View>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "rgba(23, 23, 23, 0.52)",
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
    maxWidth: 680,
    maxHeight: "92%",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  header: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 22,
    paddingRight: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#EEECE6",
  },
  title: {
    flex: 1,
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 21,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    color: "#77766D",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 14,
  },
  scrollView: {
    flexShrink: 1,
  },
  content: {
    padding: 22,
  },
});
