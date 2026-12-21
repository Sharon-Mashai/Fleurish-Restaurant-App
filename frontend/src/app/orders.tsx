import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import {
  getCustomerOrders,
  type CustomerOrder,
} from "../services/orders";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";

const formatPrice = (price: string | number): string => {
  const amount = Number(price);

  return Number.isFinite(amount)
    ? `R ${amount.toFixed(2)}`
    : "Price unavailable";
};

const formatDate = (date: string): string => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatStatus = (status: string): string =>
  status.replace(/_/g, " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase(),
  );

export default function OrdersScreen() {
  const router = useRouter();
  const isActiveRef = useRef(false);

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await getCustomerOrders();

      if (isActiveRef.current) {
        setOrders(response.data);
      }
    } catch {
      if (isActiveRef.current) {
        setError(
          "We couldn't load your order history. Please check your connection and try again.",
        );
      }
    } finally {
      if (isActiveRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      isActiveRef.current = true;
      void loadOrders();

      return () => {
        isActiveRef.current = false;
      };
    }, [loadOrders]),
  );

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
              <Text style={styles.backText}>MY ACCOUNT</Text>
            </Pressable>

            <Text style={styles.brandName}>FLEURISH</Text>
          </View>

          <View style={styles.heading}>
            <Text style={styles.eyebrow}>YOUR FLEURISH EXPERIENCE</Text>
            <Text style={styles.title}>My Orders</Text>
            <Text style={styles.subtitle}>
              Keep track of your orders and revisit your past experiences.
            </Text>
          </View>

          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color="#343A31" />
              <Text style={styles.stateMessage}>
                Loading your orders...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateTitle}>Something went wrong</Text>
              <Text style={styles.stateMessage}>{error}</Text>

              <Pressable
                onPress={() => void loadOrders()}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
              </Pressable>
            </View>
          ) : orders.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyInitial}>F</Text>
              </View>

              <Text style={styles.emptyTitle}>Nothing on the table yet.</Text>

              <Text style={styles.emptyMessage}>
                Your completed and current orders will appear here once
                you place your first order.
              </Text>

              <Pressable
                onPress={() => router.push("/home")}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>
                  EXPLORE THE MENU
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.orderList}>
              <View style={styles.listHeader}>
                <Text style={styles.listTitle}>ORDER HISTORY</Text>
                <Text style={styles.orderCount}>
                  {orders.length} {orders.length === 1 ? "ORDER" : "ORDERS"}
                </Text>
              </View>

              {orders.map((order) => (
                <Pressable
                  key={order.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/orders/[id]",
                      params: { id: String(order.id) },
                    })
                  }
                  style={({ pressed }) => [
                    styles.orderCard,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <View style={styles.orderTop}>
                    <View>
                      <Text style={styles.orderLabel}>ORDER NUMBER</Text>
                      <Text style={styles.orderNumber}>
                        #{order.id}
                      </Text>
                    </View>

                    <View style={styles.orderDateContainer}>
                      <Text style={styles.orderDateLabel}>PLACED ON</Text>
                      <Text style={styles.orderDate}>
                        {formatDate(order.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.orderMiddle}>
                    <View>
                      <Text style={styles.orderLabel}>ORDER STATUS</Text>
                      <Text style={styles.statusText}>
                        {formatStatus(order.status)}
                      </Text>
                    </View>

                    <View style={styles.paymentContainer}>
                      <Text style={styles.orderLabel}>PAYMENT</Text>
                      <Text style={styles.paymentText}>
                        {formatStatus(order.paymentStatus)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.orderBottom}>
                    <View>
                      <Text style={styles.itemCount}>
                        {order.itemCount}{" "}
                        {order.itemCount === 1 ? "ITEM" : "ITEMS"}
                      </Text>

                      <Text style={styles.totalLabel}>ORDER TOTAL</Text>
                    </View>

                    <View style={styles.totalContainer}>
                      <Text style={styles.total}>
                        {formatPrice(order.total)}
                      </Text>
                      <View style={styles.viewDetails}>
                        <View style={styles.detailsLinkContent}>
                          <Text style={styles.detailsLinkText}>VIEW DETAILS</Text>
                          <HugeiconsIcon
                            icon={ArrowRight01Icon}
                            size={14}
                            color="#343A31"
                            strokeWidth={2}
                          />
                        </View>
                      </View>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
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
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailsLinkContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  detailsLinkText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 0.5,
    color: "#343A31",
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
    marginBottom: 32,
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
    lineHeight: 18,
    color: "#929292",
    marginTop: 8,
  },
  orderList: {
    gap: 14,
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  listTitle: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.5,
    color: "#77766D",
  },
  orderCount: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1,
    color: "#929292",
  },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 5,
    padding: 18,
  },
  orderTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderLabel: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1,
    color: "#929292",
    marginBottom: 6,
  },
  orderNumber: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 19,
    color: "#171717",
  },
  orderDateContainer: {
    alignItems: "flex-end",
  },
  orderDateLabel: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1,
    color: "#929292",
    marginBottom: 6,
  },
  orderDate: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#77766D",
  },
  divider: {
    height: 1,
    backgroundColor: "#EEEAE3",
    marginVertical: 17,
  },
  orderMiddle: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statusText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#343A31",
  },
  paymentContainer: {
    alignItems: "flex-end",
  },
  paymentText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#343A31",
  },
  orderBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  itemCount: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 0.8,
    color: "#929292",
    marginBottom: 10,
  },
  totalLabel: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1,
    color: "#77766D",
  },
  totalContainer: {
    alignItems: "flex-end",
  },
  total: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 17,
    color: "#171717",
  },
  viewDetails: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 0.8,
    color: "#77766D",
    marginTop: 8,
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
  primaryButton: {
    backgroundColor: "#343A31",
    paddingVertical: 17,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    marginTop: 20,
  },
  primaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.4,
    color: "#FFFFFF",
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
    opacity: 0.7,
  },
});