import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { HugeiconsIcon } from "@hugeicons/react-native";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
} from "@hugeicons/core-free-icons";
import {
  getCustomerProfile,
  updateCustomerProfile,
  type CustomerProfile,
} from "../services/profile";
import { logoutUser } from "../services/auth";
import { clearAuthSession } from "../services/authStorage";
import { clearCredentials } from "../redux/slices/authSlice";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import AddressSection from "../components/AddressSection";
import ConfirmationModal from "../components/ConfirmationModal";
import { useNotification } from "../notifications/NotificationProvider";

export default function ProfileScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const refreshToken = useAppSelector((state) => state.auth.refreshToken);
  const { notifySuccess, notifyError } = useNotification();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);

  const loadProfile = async () => {
    try {
      const response = await getCustomerProfile();
      const data = response.data;

      setProfile(data);
      setFirstName(data.first_name);
      setLastName(data.last_name);
      setEmail(data.email);
      setContactNumber(data.contact_number ?? "");
    } catch (error: unknown) {
      const message =
        isAxiosError(error) && typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "We couldn't load your profile. Please try again.";

      notifyError(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    const fetchProfile = async () => {
      try {
        const response = await getCustomerProfile();

        if (!isActive) return;

        const data = response.data;

        setProfile(data);
        setFirstName(data.first_name);
        setLastName(data.last_name);
        setEmail(data.email);
        setContactNumber(data.contact_number ?? "");
      } catch (error: unknown) {
        if (!isActive) return;

        const message =
          isAxiosError(error) &&
          typeof error.response?.data?.message === "string"
            ? error.response.data.message
            : "We couldn't load your profile. Please try again.";

        notifyError(message);
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void fetchProfile();

    return () => {
      isActive = false;
    };
  }, [notifyError]);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      notifyError("Complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      notifyError("Enter a valid email address.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await updateCustomerProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        contactNumber: contactNumber.trim() || null,
      });

      const updatedProfile = response.data;

      setProfile(updatedProfile);
      setFirstName(updatedProfile.first_name);
      setLastName(updatedProfile.last_name);
      setEmail(updatedProfile.email);
      setContactNumber(updatedProfile.contact_number ?? "");
      setIsEditing(false);

      notifySuccess("Your profile changes have been saved.");
    } catch (error: unknown) {
      const message =
        isAxiosError(error) && typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "We couldn't update your profile. Please try again.";

      notifyError(message);
    } finally {
      setIsSaving(false);
    }
  };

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
    setShowLogoutConfirmation(false);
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

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  };

  const backButton = (
    <Pressable
      accessibilityRole="button"
      onPress={handleBack}
      style={styles.backButton}
    >
      <HugeiconsIcon
        icon={ArrowLeft01Icon}
        size={16}
        color="#343A31"
        strokeWidth={2}
      />
      <Text style={styles.backButtonText}>BACK</Text>
    </Pressable>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        {backButton}
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#171717" />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.safeArea}>
        {backButton}
        <View style={styles.centered}>
          <Text style={styles.errorTitle}>Profile unavailable</Text>
          <Pressable
            style={styles.primaryButton}
            onPress={() => {
              setIsLoading(true);
              void loadProfile();
            }}
          >
            <Text style={styles.primaryButtonText}>Try again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const initials =
    `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {backButton}

        <View style={styles.brandHeader}>
          <Text style={styles.brand}>FLEURISH</Text>
          <Text style={styles.brandCaption}>YOUR PERSONAL SPACE</Text>
        </View>

        <View style={styles.headingSection}>
          <Text style={styles.eyebrow}>ACCOUNT</Text>
          <Text style={styles.heading}>My Profile</Text>
          <Text style={styles.subtitle}>Manage your personal information.</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.profileName}>
            {profile.first_name} {profile.last_name}
          </Text>
          <Text style={styles.profileEmail}>{profile.email}</Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          {!isEditing && (
            <Pressable onPress={() => setIsEditing(true)}>
              <Text style={styles.editText}>EDIT</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>FIRST NAME</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.readOnlyInput]}
              value={firstName}
              onChangeText={setFirstName}
              editable={isEditing}
              placeholder="First name"
              placeholderTextColor="#929292"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>LAST NAME</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.readOnlyInput]}
              value={lastName}
              onChangeText={setLastName}
              editable={isEditing}
              placeholder="Last name"
              placeholderTextColor="#929292"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.readOnlyInput]}
              value={email}
              onChangeText={setEmail}
              editable={isEditing}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Email address"
              placeholderTextColor="#929292"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>CONTACT NUMBER</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.readOnlyInput]}
              value={contactNumber}
              onChangeText={setContactNumber}
              editable={isEditing}
              keyboardType="phone-pad"
              placeholder="Add your contact number"
              placeholderTextColor="#929292"
            />
          </View>
        </View>

        {isEditing && (
          <View style={styles.actions}>
            <Pressable
              style={styles.secondaryButton}
              disabled={isSaving}
              onPress={() => {
                setFirstName(profile.first_name);
                setLastName(profile.last_name);
                setEmail(profile.email);
                setContactNumber(profile.contact_number ?? "");
                setIsEditing(false);
              }}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>

            <Pressable
              style={[styles.primaryButton, isSaving && styles.disabledButton]}
              disabled={isSaving}
              onPress={() => void handleSave()}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Save Changes</Text>
              )}
            </Pressable>
          </View>
        )}

        <Pressable
          style={styles.ordersLink}
          onPress={() => router.push("/orders")}
        >
          <View style={styles.ordersLinkContent}>
            <Text style={styles.ordersLinkTitle}>My Orders</Text>
            <Text style={styles.ordersLinkSubtitle}>
              View your order history and payment details.
            </Text>
          </View>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={18}
            color="#343A31"
            strokeWidth={2}
          />
        </Pressable>

        <AddressSection />

        <Pressable
          accessibilityRole="button"
          disabled={isLoggingOut}
          style={[styles.logoutButton, isLoggingOut && styles.disabledButton]}
          onPress={() => setShowLogoutConfirmation(true)}
        >
          <Text style={styles.logoutButtonText}>LOG OUT</Text>
        </Pressable>
      </ScrollView>

      <ConfirmationModal
        visible={showLogoutConfirmation}
        title="Log out?"
        message="Are you sure you want to log out of your FLEURISH account?"
        confirmLabel="LOG OUT"
        destructive
        isLoading={isLoggingOut}
        onCancel={() => setShowLogoutConfirmation(false)}
        onConfirm={() => void handleLogout()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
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
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 7,
    minHeight: 40,
    marginBottom: 8,
  },
  backButtonText: {
    color: "#77766D",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 14,
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 13,
  },
  errorTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 24,
    marginBottom: 20,
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: 48,
  },
  brand: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 25,
    letterSpacing: 4,
  },
  brandCaption: {
    color: "#929292",
    fontFamily: "Montserrat-Medium",
    fontSize: 9,
    letterSpacing: 2,
    marginTop: 5,
  },
  headingSection: {
    marginBottom: 28,
  },
  eyebrow: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 8,
  },
  heading: {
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
    marginBottom: 36,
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
  profileName: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 21,
  },
  profileEmail: {
    color: "#666666",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    marginTop: 5,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 20,
  },
  editText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    letterSpacing: 1,
  },
  form: {
    gap: 18,
  },
  field: {
    gap: 8,
  },
  label: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: "#DDD8D0",
    borderRadius: 8,
    paddingHorizontal: 14,
    color: "#171717",
    fontFamily: "Montserrat-Regular",
    fontSize: 13,
    backgroundColor: "#FFFFFF",
  },
  readOnlyInput: {
    backgroundColor: "#F1EFEA",
    color: "#666666",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 28,
  },
  primaryButton: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 20,
    backgroundColor: "#171717",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1,
    borderColor: "#171717",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  ordersLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    padding: 18,
    marginTop: 32,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: "#E9E0D2",
  },
  ordersLinkContent: {
    flex: 1,
  },
  ordersLinkTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 19,
  },
  ordersLinkSubtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginTop: 5,
  },
  ordersLinkArrow: {
    color: "#171717",
    fontSize: 26,
    marginLeft: 12,
  },
  memberSince: {
    color: "#929292",
    fontFamily: "Montserrat-Medium",
    fontSize: 9,
    letterSpacing: 1.2,
    textAlign: "center",
    marginTop: 42,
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
});
