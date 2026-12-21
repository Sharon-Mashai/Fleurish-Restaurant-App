import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { getCart, CartData } from "../services/cart";
import { getCustomerAddresses, CustomerAddress } from "../services/address";
import { initializeCheckout } from "../services/checkout";
import ConfirmationModal from "../components/ConfirmationModal";
import { useNotification } from "../notifications/NotificationProvider";

const DELIVERY_FEE = 12;

const formatPrice = (price: string | number): string => {
  const amount = Number(price);
  return Number.isFinite(amount)
    ? `R ${amount.toFixed(2)}`
    : "Price unavailable";
};

export default function CheckoutScreen() {
  const router = useRouter();
  const { notifyError } = useNotification();
  const isActiveRef = useRef(false);

  const [cart, setCart] = useState<CartData | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null,
  );
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isPaying, setIsPaying] = useState(false);
  const [showPaymentConfirmation, setShowPaymentConfirmation] =
    useState(false);
  const [error, setError] = useState<string | null>(null);

  const reportError = useCallback(
    (message: string) => {
      setError(message);
      notifyError(message);
    },
    [notifyError],
  );

  const loadCheckoutData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [cartResponse, addressResponse] = await Promise.all([
        getCart(),
        getCustomerAddresses(),
      ]);

      if (!isActiveRef.current) return;

      setCart(cartResponse.data);
      setAddresses(addressResponse.data);

      setSelectedAddressId((currentId) => {
        if (
          currentId !== null &&
          addressResponse.data.some((address) => address.id === currentId)
        ) {
          return currentId;
        }

        return (
          addressResponse.data.find((address) => address.is_default)?.id ??
          addressResponse.data[0]?.id ??
          null
        );
      });
    } catch {
      if (isActiveRef.current) {
        reportError("We couldn't load your checkout details. Please try again.");
      }
    } finally {
      if (isActiveRef.current) {
        setIsLoading(false);
      }
    }
  }, [reportError]);

  useFocusEffect(
    useCallback(() => {
      isActiveRef.current = true;
      void loadCheckoutData();

      return () => {
        isActiveRef.current = false;
      };
    }, [loadCheckoutData]),
  );

  const selectedAddress = addresses.find(
    (address) => address.id === selectedAddressId,
  );

  const subtotal = Number(cart?.subtotal ?? 0);
  const total = subtotal + DELIVERY_FEE;
  const hasItems = (cart?.items.length ?? 0) > 0;

  const handlePayment = () => {
    if (!selectedAddressId) {
      reportError("Please select a delivery address before continuing.");
      return;
    }

    if (!hasItems) {
      reportError("Your cart is empty. Add items before checking out.");
      return;
    }

    setError(null);
    setShowPaymentConfirmation(true);
  };

  const startPayment = async (addressId: number) => {
    try {
      setIsPaying(true);
      setError(null);

      const response = await initializeCheckout({
        addressId,
        specialInstructions: specialInstructions.trim() || undefined,
      });

      if (Platform.OS === "web") {
        window.location.assign(response.data.authorizationUrl);
        return;
      }

      const callbackUrl = Linking.createURL("checkout/callback");

      const result = await WebBrowser.openAuthSessionAsync(
        response.data.authorizationUrl,
        callbackUrl,
      );

      if (result.type === "cancel" || result.type === "dismiss") {
        reportError(
          "Payment was not completed. You can try again when you're ready.",
        );
      } else if (result.type === "success" && result.url) {
        const callback = Linking.parse(result.url);
        const reference = callback.queryParams?.reference;

        if (typeof reference === "string") {
          router.push({
            pathname: "/checkout/callback",
            params: { reference },
          });
        } else {
          reportError(
            "We couldn't retrieve your payment reference. Please contact support.",
          );
        }
      }
    } catch (paymentError) {
      const message =
        paymentError instanceof Error
          ? paymentError.message
          : "We couldn't start your payment. Please try again.";

      reportError(message);
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={18}
                color="#343A31"
                strokeWidth={2}
              />
              <Text style={styles.backText}>BACK TO CART</Text>
            </Pressable>
            <Text style={styles.brandName}>FLEURISH</Text>
          </View>

          <View style={styles.heading}>
            <Text style={styles.eyebrow}>ALMOST THERE</Text>
            <Text style={styles.title}>Checkout</Text>
            <Text style={styles.subtitle}>
              Review your delivery details and complete your order.
            </Text>
          </View>

          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color="#343A31" />
              <Text style={styles.stateMessage}>
                Preparing your checkout...
              </Text>
            </View>
          ) : error && !cart ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateTitle}>Something went wrong</Text>
              <Text style={styles.stateMessage}>{error}</Text>
              <Pressable
                onPress={() => void loadCheckoutData()}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
              </Pressable>
            </View>
          ) : !hasItems ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateTitle}>Your cart is empty.</Text>
              <Text style={styles.stateMessage}>
                Add something delicious before proceeding to checkout.
              </Text>
              <Pressable
                onPress={() => router.replace("/home")}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>EXPLORE THE MENU</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionNumber}>01</Text>
                  <Text style={styles.sectionTitle}>Delivery Address</Text>
                </View>

                {addresses.length === 0 ? (
                  <View style={styles.addressEmpty}>
                    <Text style={styles.addressEmptyText}>
                      {/* eslint-disable-next-line react/no-unescaped-entities */}
                      You haven't saved a delivery address yet.
                    </Text>
                    <Pressable onPress={() => router.push("/profile")}>
                      <Text style={styles.textLink}>
                        ADD ADDRESS IN PROFILE
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.addressList}>
                    {addresses.map((address) => {
                      const isSelected = selectedAddressId === address.id;

                      return (
                        <Pressable
                          key={address.id}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: isSelected }}
                          onPress={() => setSelectedAddressId(address.id)}
                          style={[
                            styles.addressCard,
                            isSelected && styles.addressCardSelected,
                          ]}
                        >
                          <View
                            style={[
                              styles.radioOuter,
                              isSelected && styles.radioOuterSelected,
                            ]}
                          >
                            {isSelected ? (
                              <View style={styles.radioInner} />
                            ) : null}
                          </View>

                          <View style={styles.addressDetails}>
                            <View style={styles.addressTitleRow}>
                              <Text style={styles.addressLabel}>
                                {address.label}
                              </Text>
                              {address.is_default ? (
                                <Text style={styles.defaultLabel}>DEFAULT</Text>
                              ) : null}
                            </View>
                            <Text style={styles.addressRecipient}>
                              {address.recipient_name}
                            </Text>
                            <Text style={styles.addressText}>
                              {address.street_address}, {address.suburb},{" "}
                              {address.city}, {address.province}
                              {address.postal_code
                                ? `, ${address.postal_code}`
                                : ""}
                            </Text>
                            <Text style={styles.addressPhone}>
                              {address.contact_number}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {addresses.length > 0 ? (
                  <Pressable
                    onPress={() => router.push("/profile")}
                    style={styles.manageAddressButton}
                  >
                    <Text style={styles.textLink}>MANAGE SAVED ADDRESSES</Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionNumber}>02</Text>
                  <Text style={styles.sectionTitle}>Special Instructions</Text>
                </View>
                <TextInput
                  value={specialInstructions}
                  onChangeText={setSpecialInstructions}
                  placeholder="Anything we should know about your delivery?"
                  placeholderTextColor="#A7A49D"
                  multiline
                  maxLength={500}
                  style={styles.instructionsInput}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionNumber}>03</Text>
                  <Text style={styles.sectionTitle}>Payment Method</Text>
                </View>
                <View style={styles.paymentCard}>
                  <View style={styles.paymentIcon}>
                    <Text style={styles.paymentIconText}>CARD</Text>
                  </View>
                  <View style={styles.paymentDetails}>
                    <Text style={styles.paymentTitle}>
                      Credit or Debit Card
                    </Text>
                    <Text style={styles.paymentDescription}>
                      Secure payment through Paystack
                    </Text>
                  </View>
                  <View style={styles.radioOuterSelected}>
                    <View style={styles.radioInner} />
                  </View>
                </View>
                <Text style={styles.secureNote}>
                  Your card details are entered securely on Paystack. FLEURISH
                  does not store your card information.
                </Text>
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryEyebrow}>ORDER SUMMARY</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Items</Text>
                  <Text style={styles.summaryValue}>
                    {cart?.itemCount ?? 0}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryValue}>
                    {formatPrice(subtotal)}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Delivery fee</Text>
                  <Text style={styles.summaryValue}>
                    {formatPrice(DELIVERY_FEE)}
                  </Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>{formatPrice(total)}</Text>
                </View>
              </View>

              {error ? <Text style={styles.errorMessage}>{error}</Text> : null}

              <Pressable
                accessibilityRole="button"
                disabled={
                  isPaying || !selectedAddress || addresses.length === 0
                }
                onPress={() => void handlePayment()}
                style={[
                  styles.primaryButton,
                  (isPaying || !selectedAddress || addresses.length === 0) &&
                    styles.disabledButton,
                ]}
              >
                {isPaying ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    CONTINUE TO SECURE PAYMENT
                  </Text>
                )}
              </Pressable>

              <Text style={styles.paymentFootnote}>
                You will be redirected to Paystack to complete your payment.
              </Text>
            </>
          )}

          <Text style={styles.footer}>GOOD FOOD. GOOD MOMENTS.</Text>
        </View>
      </ScrollView>

      <ConfirmationModal
        visible={showPaymentConfirmation}
        title="Continue to payment?"
        message={`Your order total is ${formatPrice(total)}. You will be redirected to Paystack to securely complete your payment.`}
        confirmLabel="CONTINUE TO PAYSTACK"
        isLoading={isPaying}
        onCancel={() => setShowPaymentConfirmation(false)}
        onConfirm={() => {
          setShowPaymentConfirmation(false);
          if (selectedAddressId) {
            void startPayment(selectedAddressId);
          } else {
            reportError("Please select a delivery address before continuing.");
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FAF9F6" },
  scrollContent: { flexGrow: 1, alignItems: "center" },
  container: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 40,
  },
  header: {
    minHeight: 55,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 38,
  },
  backButton: { flexDirection: "row", alignItems: "center" },
  backArrow: { fontSize: 27, color: "#171717", marginRight: 7 },
  backText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1.1,
    color: "#77766D",
  },
  brandName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 18,
    letterSpacing: 3,
    color: "#171717",
  },
  heading: { marginBottom: 30 },
  eyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.8,
    color: "#929292",
    marginBottom: 9,
  },
  title: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 34,
    color: "#171717",
  },
  subtitle: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 18,
    color: "#929292",
    marginTop: 8,
  },
  section: { marginBottom: 30 },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionNumber: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
    color: "#929292",
    marginRight: 12,
  },
  sectionTitle: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 20,
    color: "#171717",
  },
  addressList: { gap: 10 },
  addressCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAE7E0",
    borderRadius: 5,
    padding: 16,
  },
  addressCardSelected: { borderColor: "#343A31", backgroundColor: "#F7F6F1" },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#B9B6AE",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
    marginTop: 2,
  },
  radioOuterSelected: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#343A31",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#343A31",
  },
  addressDetails: { flex: 1 },
  addressTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 7,
  },
  addressLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#171717",
  },
  defaultLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 7,
    letterSpacing: 0.8,
    color: "#77766D",
  },
  addressRecipient: {
    fontFamily: "Montserrat-Medium",
    fontSize: 10,
    color: "#343A31",
    marginBottom: 5,
  },
  addressText: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 16,
    color: "#77766D",
  },
  addressPhone: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#929292",
    marginTop: 6,
  },
  manageAddressButton: { alignSelf: "flex-start", marginTop: 14 },
  textLink: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
    color: "#343A31",
  },
  addressEmpty: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 5,
    gap: 12,
  },
  addressEmptyText: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    color: "#77766D",
  },
  instructionsInput: {
    minHeight: 100,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAE7E0",
    borderRadius: 5,
    padding: 14,
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    color: "#171717",
  },
  paymentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#343A31",
    borderRadius: 5,
    padding: 16,
  },
  paymentIcon: {
    width: 48,
    height: 38,
    backgroundColor: "#E9E0D2",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    marginRight: 13,
  },
  paymentIconText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
    color: "#343A31",
  },
  paymentDetails: { flex: 1 },
  paymentTitle: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#171717",
  },
  paymentDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#929292",
    marginTop: 5,
  },
  secureNote: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 16,
    color: "#929292",
    marginTop: 11,
  },
  summaryCard: {
    backgroundColor: "#E9E0D2",
    padding: 20,
    borderRadius: 5,
    marginBottom: 18,
  },
  summaryEyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.5,
    color: "#77766D",
    marginBottom: 14,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 7,
  },
  summaryLabel: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    color: "#77766D",
  },
  summaryValue: {
    fontFamily: "Montserrat-Medium",
    fontSize: 10,
    color: "#171717",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#D4C9B8",
    marginVertical: 10,
  },
  totalLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
    color: "#171717",
  },
  totalValue: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 16,
    color: "#171717",
  },
  primaryButton: {
    backgroundColor: "#343A31",
    paddingVertical: 17,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    marginTop: 12,
    minHeight: 52,
  },
  primaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.2,
    color: "#FFFFFF",
    textAlign: "center",
  },
  disabledButton: { opacity: 0.45 },
  errorMessage: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 17,
    color: "#A33A32",
    marginBottom: 8,
  },
  paymentFootnote: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 16,
    color: "#929292",
    textAlign: "center",
    marginTop: 12,
  },
  stateContainer: {
    minHeight: 280,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  stateTitle: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 24,
    color: "#171717",
    textAlign: "center",
  },
  stateMessage: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 19,
    color: "#929292",
    textAlign: "center",
    marginTop: 12,
  },
  footer: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1.5,
    color: "#929292",
    textAlign: "center",
    marginTop: 38,
  },
});
