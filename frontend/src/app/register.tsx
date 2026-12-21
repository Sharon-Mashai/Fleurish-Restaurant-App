import { useState } from "react";
import { isAxiosError } from "axios";
import { registerUser } from "../services/auth";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View,} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppDispatch } from "../hooks/redux";
import { setCredentials } from "../redux/slices/authSlice";
import { saveAuthSession } from "../services/authStorage";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { useNotification } from "../notifications/NotificationProvider";

type RegistrationField =
  | "firstName"
  | "lastName"
  | "email"
  | "password"
  | "confirmPassword";
type RegistrationErrors = Partial<Record<RegistrationField, string>>;

export default function RegisterScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { notifySuccess, notifyError } = useNotification();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegistrationErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: RegistrationField) => {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleRegister = async () => {
    if (isSubmitting) {
      return;
    }

    const errors: RegistrationErrors = {};

    if (!firstName.trim()) {
      errors.firstName = "First name is required.";
    }

    if (!lastName.trim()) {
      errors.lastName = "Last name is required.";
    }

    if (!email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 6) {
      errors.password = "Password must contain at least 6 characters.";
    } else if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      errors.password =
        "Include an uppercase letter, lowercase letter, number and special character.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password && password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await registerUser({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        ...(contactNumber.trim()
          ? { contactNumber: contactNumber.trim() }
          : {}),
      });

      const session = response.data;

      await saveAuthSession(session);
      dispatch(setCredentials(session));
      notifySuccess("Your account has been created successfully.");
      router.replace("/home");
    } catch (error: unknown) {
      const message =
        isAxiosError(error) && typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "We couldn't create your account. Please check your connection and try again.";

      notifyError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.content}>
          <View style={styles.container}>
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.replace("/")}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.backButtonContent}>
                  <HugeiconsIcon
                    icon={ArrowLeft01Icon}
                    size={16}
                    color="#343A31"
                    strokeWidth={2}
                  />
                  <Text style={styles.backText}>Back</Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.intro}>
              <Text style={styles.eyebrow}>JOIN US AT FLEURISH</Text>
              <Text style={styles.heading}>Create your account.</Text>
              <Text style={styles.description}>
                Join us and make every dining experience a little more special.
              </Text>
            </View>

            <View style={styles.form}>
              <View style={styles.nameRow}>
                <View style={styles.halfField}>
                  <Text style={styles.label}>FIRST NAME *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      fieldErrors.firstName ? styles.inputError : null,
                    ]}
                    placeholder="First name"
                    placeholderTextColor="#A4A198"
                    value={firstName}
                    onChangeText={(value) => {
                      setFirstName(value);
                      clearFieldError("firstName");
                    }}
                    autoCapitalize="words"
                    autoCorrect={false}
                    maxLength={100}
                  />
                  {fieldErrors.firstName ? (
                    <Text style={styles.fieldErrorText}>
                      {fieldErrors.firstName}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.halfField}>
                  <Text style={styles.label}>LAST NAME *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      fieldErrors.lastName ? styles.inputError : null,
                    ]}
                    placeholder="Last name"
                    placeholderTextColor="#A4A198"
                    value={lastName}
                    onChangeText={(value) => {
                      setLastName(value);
                      clearFieldError("lastName");
                    }}
                    autoCapitalize="words"
                    autoCorrect={false}
                    maxLength={100}
                  />
                  {fieldErrors.lastName ? (
                    <Text style={styles.fieldErrorText}>
                      {fieldErrors.lastName}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>EMAIL ADDRESS *</Text>
                <TextInput
                  style={[
                    styles.input,
                    fieldErrors.email ? styles.inputError : null,
                  ]}
                  placeholder="you@example.com"
                  placeholderTextColor="#A4A198"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    clearFieldError("email");
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={255}
                />
                {fieldErrors.email ? (
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.email}
                  </Text>
                ) : null}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>CONTACT NUMBER</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your contact number"
                  placeholderTextColor="#A4A198"
                  value={contactNumber}
                  onChangeText={setContactNumber}
                  keyboardType="phone-pad"
                  maxLength={30}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>PASSWORD *</Text>
                <View
                  style={[
                    styles.passwordContainer,
                    fieldErrors.password
                      ? styles.passwordContainerError
                      : null,
                  ]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Create a password"
                    placeholderTextColor="#A4A198"
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      clearFieldError("password");
                      clearFieldError("confirmPassword");
                    }}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.visibilityButton}
                  >
                    <Text style={styles.visibilityText}>
                      {showPassword ? "HIDE" : "SHOW"}
                    </Text>
                  </Pressable>
                </View>
                {fieldErrors.password ? (
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.password}
                  </Text>
                ) : null}
                <Text style={styles.helperText}>
                  At least 6 characters, including uppercase, lowercase, a
                  number and a special character.
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>CONFIRM PASSWORD *</Text>
                <View
                  style={[
                    styles.passwordContainer,
                    fieldErrors.confirmPassword
                      ? styles.passwordContainerError
                      : null,
                  ]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Confirm your password"
                    placeholderTextColor="#A4A198"
                    value={confirmPassword}
                    onChangeText={(value) => {
                      setConfirmPassword(value);
                      clearFieldError("confirmPassword");
                    }}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.visibilityButton}
                  >
                    <Text style={styles.visibilityText}>
                      {showConfirmPassword ? "HIDE" : "SHOW"}
                    </Text>
                  </Pressable>
                </View>
                {fieldErrors.confirmPassword ? (
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.confirmPassword}
                  </Text>
                ) : null}
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={handleRegister}
                disabled={isSubmitting}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && styles.submitPressed,
                  isSubmitting && styles.disabledButton,
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {isSubmitting ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
                </Text>
              </Pressable>

              <Text style={styles.formNote}>
                By creating an account, you agree to provide accurate
                information when using FLEURISH.
              </Text>
            </View>

            <Text style={styles.footer}>
              A dining experience, made for you.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: "center",
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingTop: 10,
    paddingBottom: 12,
    justifyContent: "center",
  },
  header: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  backButton: {
    paddingVertical: 10,
    minWidth: 65,
  },
  backButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backText: {
    fontFamily: "Montserrat-Medium",
    fontSize: 11,
    color: "#77766D",
  },
  brandContainer: {
    alignItems: "center",
  },
  brandName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 25,
    letterSpacing: 4,
    color: "#171717",
  },
  brandCaption: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 2,
    color: "#929292",
    marginTop: 3,
  },
  headerSpacer: {
    width: 65,
  },
  intro: {
    alignItems: "center",
    marginBottom: 18,
  },
  eyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 2,
    color: "#929292",
    marginBottom: 8,
  },
  heading: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 30,
    lineHeight: 38,
    textAlign: "center",
    color: "#171717",
  },
  description: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 16,
    color: "#77766D",
    textAlign: "center",
    marginTop: 7,
    maxWidth: 310,
  },
  form: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  nameRow: {
    flexDirection: "row",
    gap: 14,
  },
  halfField: {
    flex: 1,
    minWidth: 0,
    marginBottom: 12,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.2,
    color: "#55544D",
    marginBottom: 6,
  },
  input: {
    height: 43,
    borderWidth: 1,
    borderColor: "#E4E0D8",
    backgroundColor: "#FFFFFF",
    borderRadius: 3,
    paddingHorizontal: 14,
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#171717",
  },
  inputError: {
    borderColor: "#B3261E",
  },
  fieldErrorText: {
    marginTop: 5,
    color: "#B3261E",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 14,
  },
  passwordContainer: {
    height: 43,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E4E0D8",
    backgroundColor: "#FFFFFF",
    borderRadius: 3,
  },
  passwordContainerError: {
    borderColor: "#B3261E",
  },
  passwordInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 14,
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#171717",
  },
  visibilityButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  visibilityText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
    color: "#77766D",
  },
  helperText: {
    fontFamily: "Montserrat-Regular",
    fontSize: 8,
    lineHeight: 12,
    color: "#929292",
    marginTop: 5,
  },
  submitButton: {
    height: 46,
    backgroundColor: "#171717",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
    borderRadius: 3,
  },
  submitButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1.5,
    color: "#FFFFFF",
  },
  submitPressed: {
    opacity: 0.75,
  },
  disabledButton: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.5,
  },
  formNote: {
    fontFamily: "Montserrat-Regular",
    fontSize: 8,
    lineHeight: 13,
    color: "#929292",
    textAlign: "center",
    marginTop: 9,
  },
  footer: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#929292",
    textAlign: "center",
    marginTop: 14,
  },
});

