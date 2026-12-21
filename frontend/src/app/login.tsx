
import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { isAxiosError } from "axios";
import { loginUser } from "../services/auth";
import { saveAuthSession } from "../services/authStorage";
import { setCredentials } from "../redux/slices/authSlice";
import { useAppDispatch } from "../hooks/redux";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { useNotification } from "../notifications/NotificationProvider";

type LoginField = "email" | "password";
type LoginErrors = Partial<Record<LoginField, string>>;

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { notifySuccess, notifyError } = useNotification();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: LoginField) => {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleLogin = async () => {
    if (isSubmitting) return;

    const errors: LoginErrors = {};

    if (!email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await loginUser({
        email: email.trim(),
        password,
      });

      const session = response.data;

      await saveAuthSession(session);
      dispatch(setCredentials(session));

      notifySuccess("You have signed in successfully.");
      router.replace(session.user.role === "admin" ? "/admin" : "/home");
    } catch (error) {
      let message = "Unable to sign in. Please try again.";

      if (isAxiosError<{ message?: string }>(error)) {
        message =
          error.response?.data?.message ??
          "Unable to connect to the server. Please try again.";
      }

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
          <ScrollView
            style={styles.container}
            contentContainerStyle={styles.containerContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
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
                  <Text style={styles.backText}>BACK</Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.brandContainer}>
              <Image
                source={require("../../assets/Fleurish Luxury Restaurant Logo.png")}
                style={styles.brandLogo}
                resizeMode="cover"
                accessibilityLabel="Fleurish restaurant logo"
              />
              <Text style={styles.brandName}>FLEURISH</Text>
              <Text style={styles.brandCaption}>RESTAURANT & DINING</Text>
            </View>

            <View style={styles.main}>
              <View style={styles.intro}>
                <Text style={styles.eyebrow}>WELCOME BACK</Text>

                {/* eslint-disable-next-line react/no-unescaped-entities */}
                <Text style={styles.heading}>It's lovely to see you.</Text>

                <Text style={styles.description}>
                  Sign in to continue your dining experience with FLEURISH.
                </Text>
              </View>

              <View style={styles.form}>
                <View style={styles.field}>
                  <Text style={styles.label}>EMAIL ADDRESS *</Text>

                  <TextInput
                    style={[
                      styles.input,
                      fieldErrors.email ? styles.inputError : null,
                    ]}
                    placeholder="Enter your email address"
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
                      placeholder="Enter your password"
                      placeholderTextColor="#A4A198"
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        clearFieldError("password");
                      }}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        showPassword ? "Hide password" : "Show password"
                      }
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
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSubmitting }}
                  disabled={isSubmitting}
                  onPress={handleLogin}
                  style={({ pressed }) => [
                    styles.submitButton,
                    pressed && styles.submitPressed,
                    isSubmitting && { opacity: 0.6 },
                  ]}
                >
                  <Text style={styles.submitButtonText}>
                    {isSubmitting ? "SIGNING IN..." : "SIGN IN"}
                  </Text>
                </Pressable>

                <View style={styles.registerPrompt}>
                  {/* eslint-disable-next-line react/no-unescaped-entities */}
                  <Text style={styles.promptText}>Don't have an account?</Text>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push("/register")}
                    style={({ pressed }) => [
                      styles.registerLink,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.registerLinkText}>CREATE ACCOUNT</Text>
                  </Pressable>
                </View>

                <Text style={styles.footer}>
                  A dining experience, made for you.
                </Text>
              </View>
            </View>
          </ScrollView>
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
  },
  containerContent: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingTop: 10,
    paddingBottom: 12,
    justifyContent: "flex-start",
  },
  header: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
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
    marginTop: 18,
    marginBottom: 24,
  },
  brandLogo: {
    width: 58,
    height: 58,
    borderRadius: 29,
    marginBottom: -18,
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
  main: {
    width: "100%",
    alignItems: "center",
  },
  intro: {
    alignItems: "center",
    marginBottom: 28,
  },
  eyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 2,
    color: "#929292",
    marginBottom: 10,
  },
  heading: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 30,
    lineHeight: 39,
    textAlign: "center",
    color: "#171717",
  },
  description: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 17,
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
  field: {
    marginBottom: 17,
  },
  label: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.2,
    color: "#55544D",
    marginBottom: 7,
  },
  input: {
    height: 46,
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
    height: 46,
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
  pressed: {
    opacity: 0.5,
  },
  registerPrompt: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    marginTop: 22,
    gap: 6,
  },
  promptText: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#77766D",
  },
  registerLink: {
    paddingVertical: 5,
  },
  registerLinkText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 0.7,
    color: "#171717",
  },
  footer: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#929292",
    textAlign: "center",
    marginTop: 8,
  },
});

