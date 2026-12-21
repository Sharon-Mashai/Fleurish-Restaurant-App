import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAppSelector } from "../../hooks/redux";
import LogoutButton from "../../components/LogoutButton";

export default function AdminProfileScreen() {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    if (user?.role !== "admin") {
      router.replace(user ? "/home" : "/login");
    }
  }, [router, user]);

  if (user?.role !== "admin") {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#171717" />
      </SafeAreaView>
    );
  }

  const initials =
    `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace("/admin")}
          style={styles.backButton}
        >
          <Text style={styles.backText}>BACK TO DASHBOARD</Text>
        </Pressable>

        <View style={styles.heading}>
          <Text style={styles.eyebrow}>FLEURISH MANAGEMENT</Text>
          <Text style={styles.title}>My Profile</Text>
          <Text style={styles.subtitle}>Your administrator account details.</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.name}>
            {user.first_name} {user.last_name}
          </Text>
          <Text style={styles.role}>ADMINISTRATOR</Text>
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <Text style={styles.value}>{user.email}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.label}>CONTACT NUMBER</Text>
            <Text style={styles.value}>
              {user.contact_number || "Not provided"}
            </Text>
          </View>
        </View>

        <LogoutButton />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FAF9F6",
  },
  content: {
    width: "100%",
    maxWidth: 650,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 48,
  },
  backButton: {
    alignSelf: "flex-start",
    minHeight: 40,
    justifyContent: "center",
    marginBottom: 24,
  },
  backText: {
    color: "#77766D",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  heading: {
    marginBottom: 28,
  },
  eyebrow: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 34,
  },
  subtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 13,
    marginTop: 7,
  },
  profileCard: {
    alignItems: "center",
    backgroundColor: "#E9E0D2",
    borderRadius: 16,
    paddingVertical: 28,
    marginBottom: 24,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#171717",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  avatarText: {
    color: "#FFFFFF",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 25,
  },
  name: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 21,
  },
  role: {
    color: "#666666",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.2,
    marginTop: 8,
  },
  detailsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
  },
  detailRow: {
    gap: 8,
    paddingVertical: 12,
  },
  label: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  value: {
    color: "#171717",
    fontFamily: "Montserrat-Regular",
    fontSize: 13,
  },
});
