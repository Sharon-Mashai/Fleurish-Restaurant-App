
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import { setCart } from "../redux/slices/cartSlice";
import { getCart } from "../services/cart";

const formatPrice = (price: string | number): string => {
  const amount = Number(price);
  return Number.isFinite(amount) ? `R ${amount.toFixed(2)}` : "Price unavailable";
};

export default function CartScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart.cart);
  const isActiveRef = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCart = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await getCart();

      if (isActiveRef.current) {
        dispatch(setCart(response.data));
      }
    } catch {
      if (isActiveRef.current) {
        setError("We couldn't load your cart. Please check your connection and try again.");
      }
    } finally {
      if (isActiveRef.current) {
        setIsLoading(false);
      }
    }
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      isActiveRef.current = true;
      void loadCart();

      return () => {
        isActiveRef.current = false;
      };
    }, [loadCart]),
  );

  const items = cart?.items ?? [];
  const isEmpty = items.length === 0;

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
              <Text style={styles.backArrow}>{"‹"}</Text>
              <Text style={styles.backText}>CONTINUE BROWSING</Text>
            </Pressable>
            <Text style={styles.brandName}>FLEURISH</Text>
          </View>

          <View style={styles.heading}>
            <Text style={styles.eyebrow}>YOUR SELECTION</Text>
            <Text style={styles.title}>Shopping Cart</Text>
            <Text style={styles.subtitle}>
              {cart?.itemCount ?? 0} items in your cart
            </Text>
          </View>

          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color="#343A31" />
              <Text style={styles.stateMessage}>Loading your cart...</Text>
            </View>
          ) : error ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateTitle}>Something went wrong</Text>
              <Text style={styles.stateMessage}>{error}</Text>
              <Pressable
                onPress={() => void loadCart()}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
              </Pressable>
            </View>
          ) : isEmpty ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyInitial}>F</Text>
              </View>
              <Text style={styles.emptyTitle}>Your cart is waiting.</Text>
              <Text style={styles.emptyMessage}>
                Discover something delicious and add your favourites here.
              </Text>
              <Pressable
                onPress={() => router.push("/home")}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>EXPLORE THE MENU</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.itemList}>
                {items.map((item) => (
                  <View key={item.id} style={styles.itemCard}>
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.itemImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.itemPlaceholder}>
                        <Text style={styles.placeholderInitial}>
                          {item.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.itemDetails}>
                      <Text style={styles.itemName}>{item.name}</Text>

                      {item.description ? (
                        <Text
                          style={styles.itemDescription}
                          numberOfLines={2}
                        >
                          {item.description}
                        </Text>
                      ) : null}

                      <Text style={styles.itemQuantity}>
                        QUANTITY: {item.quantity}
                      </Text>
                      <Text style={styles.itemPrice}>
                        {formatPrice(item.price)}
                      </Text>
                    </View>

                    <View style={styles.itemTotalContainer}>
                      <Text style={styles.itemTotalLabel}>TOTAL</Text>
                      <Text style={styles.itemTotal}>
                        {formatPrice(item.lineTotal)}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryEyebrow}>ORDER SUMMARY</Text>

                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Items</Text>
                  <Text style={styles.summaryValue}>
                    {cart?.itemCount ?? 0}
                  </Text>
                </View>

                <View style={styles.summaryDivider} />

                <View style={styles.summaryRow}>
                  <Text style={styles.subtotalLabel}>Subtotal</Text>
                  <Text style={styles.subtotalValue}>
                    {formatPrice(cart?.subtotal ?? 0)}
                  </Text>
                </View>

                <Text style={styles.deliveryNote}>
                  Delivery fees are calculated at checkout.
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/checkout")}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>
                  PROCEED TO CHECKOUT
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/home")}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>
                  CONTINUE BROWSING
                </Text>
              </Pressable>
            </>
          )}

          <Text style={styles.footer}>GOOD FOOD. GOOD MOMENTS.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
  },
  container: {
    width: "100%",
    maxWidth: 1100,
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
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  backArrow: {
    fontSize: 27,
    color: "#171717",
    marginRight: 7,
  },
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
  heading: {
    marginBottom: 28,
  },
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
    color: "#929292",
    marginTop: 8,
  },
  itemList: {
    gap: 14,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 5,
    padding: 12,
    minHeight: 120,
  },
  itemImage: {
    width: 88,
    height: 96,
    borderRadius: 4,
    backgroundColor: "#E9E0D2",
  },
  itemPlaceholder: {
    width: 88,
    height: 96,
    borderRadius: 4,
    backgroundColor: "#E9E0D2",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderInitial: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 32,
    color: "#77766D",
  },
  itemDetails: {
    flex: 1,
    paddingHorizontal: 12,
  },
  itemName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 16,
    color: "#171717",
  },
  itemDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 14,
    color: "#929292",
    marginTop: 5,
  },
  itemQuantity: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 0.8,
    color: "#929292",
    marginTop: 9,
  },
  itemPrice: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#343A31",
    marginTop: 5,
  },
  itemTotalContainer: {
    alignItems: "flex-end",
    alignSelf: "flex-end",
    paddingBottom: 5,
  },
  itemTotalLabel: {
    fontFamily: "Montserrat-Medium",
    fontSize: 7,
    letterSpacing: 1,
    color: "#929292",
  },
  itemTotal: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#171717",
    marginTop: 5,
  },
  summaryCard: {
    backgroundColor: "#E9E0D2",
    padding: 20,
    borderRadius: 5,
    marginTop: 28,
    marginBottom: 20,
  },
  summaryEyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.5,
    color: "#77766D",
    marginBottom: 18,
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
  subtotalLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
    color: "#171717",
  },
  subtotalValue: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 15,
    color: "#171717",
  },
  deliveryNote: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#77766D",
    marginTop: 12,
  },
  primaryButton: {
    backgroundColor: "#343A31",
    paddingVertical: 17,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    marginTop: 12,
  },
  primaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.4,
    color: "#FFFFFF",
  },
  secondaryButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#343A31",
    paddingVertical: 17,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    marginTop: 10,
  },
  secondaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.4,
    color: "#343A31",
  },
  stateContainer: {
    minHeight: 300,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  stateTitle: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 24,
    color: "#171717",
  },
  stateMessage: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 19,
    color: "#929292",
    textAlign: "center",
    marginTop: 12,
  },
  emptyContainer: {
    minHeight: 350,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#E9E0D2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 22,
  },
  emptyInitial: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 34,
    color: "#77766D",
  },
  emptyTitle: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 25,
    color: "#171717",
    textAlign: "center",
  },
  emptyMessage: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 19,
    color: "#929292",
    textAlign: "center",
    marginTop: 10,
    maxWidth: 280,
  },
  footer: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1.5,
    color: "#929292",
    textAlign: "center",
    marginTop: 38,
  },
  buttonPressed: {
    opacity: 0.65,
  },
});
