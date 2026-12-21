
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View,} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { verifyCheckoutPayment } from "../../services/checkout";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { CancelCircleIcon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { useNotification } from "../../notifications/NotificationProvider";

type VerificationStatus = "verifying" | "success" | "failed" | "error";

export default function CheckoutCallbackScreen() {
  const router = useRouter();
  const { notifySuccess, notifyError } = useNotification();
  const params = useLocalSearchParams<{ reference?: string | string[] }>();

  const reference = Array.isArray(params.reference)
    ? params.reference[0]
    : params.reference;

  const [status, setStatus] = useState<VerificationStatus>("verifying");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const verifyPayment = async () => {
      if (!reference) {
        setStatus("failed");
        const errorMessage = "We could not find your payment reference.";
        setMessage(errorMessage);
        notifyError(errorMessage);
        return;
      }

      setStatus("verifying");
      setMessage("");

      try {
        const response = await verifyCheckoutPayment(reference);

        if (!isMounted) return;

        if (response.data.paymentStatus === "paid") {
          setOrderId(response.data.orderId);
          setStatus("success");
          notifySuccess("Your payment was successful. Your order has been received.");
        } else {
          setStatus("failed");
          const errorMessage = "Your payment could not be confirmed.";
          setMessage(errorMessage);
          notifyError(errorMessage);
        }
      } catch {
        if (!isMounted) return;

        setStatus("error");
        const errorMessage =
          "We could not verify your payment. Please try again.";
        setMessage(errorMessage);
        notifyError(errorMessage);
      }
    };

    void verifyPayment();

    return () => {
      isMounted = false;
    };
  }, [notifyError, notifySuccess, reference, retryCount]);

  const handleRetry = () => {
    setRetryCount((current) => current + 1);
  };

  const handleHome = () => {
    router.replace("/home");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.brandName}>FLEURISH</Text>

        {status === "verifying" ? (
          <View style={styles.content}>
            <ActivityIndicator size="large" color="#343A31" />
            <Text style={styles.title}>Verifying Payment</Text>
            <Text style={styles.description}>
              Please wait while we confirm your payment. Do not close the app.
            </Text>
          </View>
        ) : status === "success" ? (
          <View style={styles.content}>
           <View style={styles.successIcon}>
  <HugeiconsIcon
    icon={CheckmarkCircle02Icon}
    size={36}
    color="#343A31"
    strokeWidth={2}
  />
</View>
            <Text style={styles.eyebrow}>PAYMENT CONFIRMED</Text>
            <Text style={styles.title}>Thank You!</Text>
            <Text style={styles.description}>
              Your payment was successful. Your order has been received.
            </Text>

            {orderId !== null ? (
              <View style={styles.orderReference}>
                <Text style={styles.referenceLabel}>ORDER NUMBER</Text>
                <Text style={styles.referenceValue}>#{orderId}</Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={handleHome}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>
                CONTINUE TO HOME
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.content}>
            <View style={styles.failureIcon}>
              <HugeiconsIcon
                icon={CancelCircleIcon}
                size={36}
                color="#A33A32"
                strokeWidth={2}
              />
            </View>
            <Text style={styles.eyebrow}>PAYMENT NOT CONFIRMED</Text>
            <Text style={styles.title}>
              {status === "error" ? "Verification Issue" : "Payment Unsuccessful"}
            </Text>
            <Text style={styles.description}>{message}</Text>

            {reference ? (
              <Pressable
                accessibilityRole="button"
                onPress={handleRetry}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>
                  TRY VERIFICATION AGAIN
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={handleHome}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>
                RETURN TO HOME
              </Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.footer}>GOOD FOOD. GOOD MOMENTS.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 30,
  },
  brandName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 18,
    letterSpacing: 3,
    color: "#171717",
    textAlign: "center",
  },
  content: {
    alignItems: "center",
    paddingHorizontal: 12,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#E4E9DF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 25,
  },

  failureIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F3E5E1",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 25,
  },
  eyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.8,
    color: "#929292",
    marginBottom: 10,
  },
  title: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 30,
    color: "#171717",
    textAlign: "center",
  },
  description: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 19,
    color: "#77766D",
    textAlign: "center",
    marginTop: 12,
    maxWidth: 340,
  },
  orderReference: {
    backgroundColor: "#E9E0D2",
    width: "100%",
    padding: 18,
    alignItems: "center",
    marginTop: 25,
    borderRadius: 5,
  },
  referenceLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1.3,
    color: "#77766D",
  },
  referenceValue: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 18,
    color: "#171717",
    marginTop: 7,
  },
  primaryButton: {
    backgroundColor: "#343A31",
    width: "100%",
    paddingVertical: 17,
    alignItems: "center",
    borderRadius: 4,
    marginTop: 28,
  },
  primaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.1,
    color: "#FFFFFF",
  },
  secondaryButton: {
    width: "100%",
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 10,
  },
  secondaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
    color: "#77766D",
  },
  footer: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1.5,
    color: "#929292",
    textAlign: "center",
  },
});
