import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { AxiosError } from "axios";
import {
  AdminOrder,
  AdminOrderDetails,
  AdminOrderStatus,
  AdminPaymentStatus,
  getAdminOrderById,
  getAdminOrders,
} from "../../services/adminOrders";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";

const orderStatuses: (AdminOrderStatus | "all")[] = [
  "all",
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

const paymentStatuses: (AdminPaymentStatus | "all")[] = [
  "all",
  "pending",
  "paid",
  "failed",
  "refunded",
];

const formatCurrency = (amount: number | string) =>
  `R${Number(amount).toFixed(2)}`;

const formatStatus = (status: string) =>
  status.charAt(0).toUpperCase() + status.slice(1);

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const getErrorMessage = (error: unknown) => {
  if (error instanceof AxiosError) {
    return (
      error.response?.data?.message ??
      "Unable to load orders. Please try again."
    );
  }

  return "Something went wrong. Please try again.";
};

export default function AdminOrdersScreen() {
  const router = useRouter();
const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const detailsPositionRef = useRef(0);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderDetails | null>(
    null,
  );

  const [orderFilter, setOrderFilter] = useState<AdminOrderStatus | "all">(
    "all",
  );

  const [paymentFilter, setPaymentFilter] = useState<
    AdminPaymentStatus | "all"
  >("all");

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchOrders = async () => {
      try {
        const response = await getAdminOrders({
          ...(orderFilter !== "all" && { status: orderFilter }),
          ...(paymentFilter !== "all" && {
            paymentStatus: paymentFilter,
          }),
        });

        if (active) {
          setOrders(response.data.orders);
          setError("");

        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchOrders();

    return () => {
      active = false;
    };
  }, [orderFilter, paymentFilter]);

  const refreshOrders = () => {
    setLoading(true);
    setError("");

    const fetchOrders = async () => {
      try {
        const response = await getAdminOrders({
          ...(orderFilter !== "all" && { status: orderFilter }),
          ...(paymentFilter !== "all" && {
            paymentStatus: paymentFilter,
          }),
        });

        setOrders(response.data.orders);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    void fetchOrders();
  };

  const openOrderDetails = async (orderId: number) => {
    try {
      setDetailsLoading(true);
      setDetailsError("");

      const response = await getAdminOrderById(orderId);
      setSelectedOrder(response.data.order);

      requestAnimationFrame(() => {
        scrollViewRef.current?.scrollTo({
          y: Math.max(detailsPositionRef.current - 20, 0),
          animated: true,
        });
      });
    } catch (err) {
      setDetailsError(getErrorMessage(err));
    } finally {
      setDetailsLoading(false);
    }
  };

  const renderFilter = <T extends string>(
    title: string,
    options: T[],
    selected: T,
    onSelect: (value: T) => void,
  ) => (
    <View style={styles.filterSection}>
      <Text style={styles.filterTitle}>{title}</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterOptions}
      >
        {options.map((option) => (
          <Pressable
            key={option}
            style={[
              styles.filterButton,
              selected === option && styles.filterButtonActive,
            ]}
            onPress={() => {
              if (selected !== option) {
                setLoading(true);
                setError("");
                setSelectedOrder(null);
                onSelect(option);
              }
            }}
          >
            <Text
              style={[
                styles.filterButtonText,
                selected === option && styles.filterButtonTextActive,
              ]}
            >
              {option === "all" ? "All" : formatStatus(option)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );

  const renderOrderCard = (order: AdminOrder) => (
    <Pressable
      key={order.id}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.orderCard,
        pressed && styles.orderCardPressed,
        selectedOrder?.id === order.id && styles.orderCardSelected,
      ]}
      onPress={() => void openOrderDetails(order.id)}
    >
      <View style={styles.orderCardHeader}>
        <View>
          <Text style={styles.orderNumber}>Order #{order.id}</Text>
          <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
        </View>

        <Text style={styles.orderTotal}>{formatCurrency(order.total)}</Text>
      </View>

      <View style={styles.orderDivider} />

      <Text style={styles.customerName}>
        {order.firstName} {order.lastName}
      </Text>
      <Text style={styles.customerEmail}>{order.customerEmail}</Text>

      <View style={styles.orderCardFooter}>
        <View style={styles.statusGroup}>
          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>
              {formatStatus(order.status)}
            </Text>
          </View>

          <View
            style={[
              styles.paymentBadge,
              order.paymentStatus === "paid" && styles.paymentBadgePaid,
            ]}
          >
            <Text
              style={[
                styles.paymentBadgeText,
                order.paymentStatus === "paid" && styles.paymentBadgeTextPaid,
              ]}
            >
              {formatStatus(order.paymentStatus)}
            </Text>
          </View>
        </View>

        {selectedOrder?.id === order.id ? (
          <Text style={styles.viewDetails}>Selected</Text>
        ) : (
          <View style={styles.viewDetailsRow}>
            <Text style={styles.viewDetails}>View details</Text>
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={14}
              color="#343A31"
              strokeWidth={2}
            />
          </View>
        )}
      </View>

      <Text style={styles.itemCount}>
        {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
      </Text>
    </Pressable>
  );

  const renderOrderDetails = () => {
    if (!selectedOrder) {
      return null;
    }

    const order = selectedOrder;

    return (
      <View style={styles.detailsCard}>
        <View style={styles.detailsHeader}>
          <View>
            <Text style={styles.detailsEyebrow}>ORDER DETAILS</Text>
            <Text style={styles.detailsTitle}>Order #{order.id}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setSelectedOrder(null)}
            style={styles.closeButton}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </Pressable>
        </View>

        <Text style={styles.detailsSectionTitle}>Customer information</Text>
        <Text style={styles.detailText}>
          {order.firstName} {order.lastName}
        </Text>
        <Text style={styles.detailMuted}>{order.customerEmail}</Text>
        <Text style={styles.detailMuted}>
          {order.customerContactNumber || order.contactNumber}
        </Text>

        <View style={styles.detailsDivider} />

        <Text style={styles.detailsSectionTitle}>Delivery address</Text>
        <Text style={styles.detailText}>{order.recipientName}</Text>
        <Text style={styles.detailMuted}>{order.contactNumber}</Text>
        <Text style={styles.detailMuted}>{order.streetAddress}</Text>
        {order.suburb ? (
          <Text style={styles.detailMuted}>{order.suburb}</Text>
        ) : null}
        <Text style={styles.detailMuted}>
          {order.city}, {order.province} {order.postalCode || ""}
        </Text>
        <Text style={styles.detailMuted}>{order.country}</Text>

        <View style={styles.detailsDivider} />

        <Text style={styles.detailsSectionTitle}>Order items</Text>

        {order.items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.itemName}</Text>
              <Text style={styles.itemQuantity}>
                {item.quantity} × {formatCurrency(item.unitPrice)}
              </Text>
            </View>

            <Text style={styles.itemPrice}>
              {formatCurrency(item.lineTotal)}
            </Text>
          </View>
        ))}

        <View style={styles.detailsDivider} />

        <Text style={styles.detailsSectionTitle}>Payment summary</Text>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(order.subtotal)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Delivery fee</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(order.deliveryFee)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Discount</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(order.discount)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatCurrency(order.total)}</Text>
        </View>

        <View style={styles.detailsDivider} />

        <Text style={styles.detailsSectionTitle}>Payment information</Text>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Payment status</Text>
          <Text style={styles.summaryValue}>
            {formatStatus(order.paymentStatus)}
          </Text>
        </View>

        {order.payments.map((payment) => (
          <View key={payment.id} style={styles.paymentDetails}>
            <Text style={styles.detailMuted}>Provider: {payment.provider}</Text>
            <Text style={styles.detailMuted}>
              Method: {payment.paymentMethod || "Not specified"}
            </Text>
            {payment.cardBrand || payment.cardLastFour ? (
              <Text style={styles.detailMuted}>
                Card: {payment.cardBrand || "Card"} ****{" "}
                {payment.cardLastFour || ""}
              </Text>
            ) : null}
            {payment.paidAt ? (
              <Text style={styles.detailMuted}>
                Paid: {formatDate(payment.paidAt)}
              </Text>
            ) : null}
          </View>
        ))}

        {order.specialInstructions ? (
          <>
            <View style={styles.detailsDivider} />
            <Text style={styles.detailsSectionTitle}>Special instructions</Text>
            <Text style={styles.detailMuted}>{order.specialInstructions}</Text>
          </>
        ) : null}

        <View style={styles.detailsDivider} />

        <Text style={styles.detailMuted}>
          Order placed: {formatDate(order.createdAt)}
        </Text>
        <Text style={styles.detailMuted}>
          Last updated: {formatDate(order.updatedAt)}
        </Text>
      </View>
    );
  };

  return (
    <ScrollView
      ref={scrollViewRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.page}>
        <Pressable
          accessibilityRole="button"
          style={styles.backButton}
          onPress={() => router.replace("/admin")}
        >
          <View style={styles.backButtonContent}>
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              size={16}
              color="#171717"
              strokeWidth={2}
            />
            <Text style={styles.backButtonText}>Dashboard</Text>
          </View>
        </Pressable>

        <Text style={styles.eyebrow}>FLEURISH ADMINISTRATION</Text>
        <Text style={styles.pageTitle}>Order Management</Text>
        <Text style={styles.pageSubtitle}>
          View customer orders, delivery information and payment details.
        </Text>

        {renderFilter(
          "Order status",
          orderStatuses,
          orderFilter,
          setOrderFilter,
        )}

        {renderFilter(
          "Payment status",
          paymentStatuses,
          paymentFilter,
          setPaymentFilter,
        )}

        {detailsLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#171717" />
            <Text style={styles.loadingText}>Loading order details...</Text>
          </View>
        ) : null}

        {detailsError ? (
          <View style={styles.messageCard}>
            <Text style={styles.errorText}>{detailsError}</Text>
          </View>
        ) : null}

        <View
          onLayout={(event) => {
            detailsPositionRef.current = event.nativeEvent.layout.y;
          }}
        >
          {renderOrderDetails()}
        </View>

        <View style={styles.resultsHeader}>
          <Text style={styles.sectionTitle}>Customer orders</Text>

          <Pressable
            accessibilityRole="button"
            onPress={refreshOrders}
            style={styles.refreshButton}
          >
            <Text style={styles.refreshButtonText}>Refresh</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#171717" />
            <Text style={styles.loadingText}>Loading orders...</Text>
          </View>
        ) : error ? (
          <View style={styles.messageCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={refreshOrders}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : orders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptyText}>
              There are no orders matching the selected filters.
            </Text>
          </View>
        ) : (
          <View style={styles.orderList}>{orders.map(renderOrderCard)}</View>
        )}

        <Text style={styles.footerText}>FLEURISH ADMINISTRATION</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  content: {
    flexGrow: 1,
  },
  page: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 45,
    paddingBottom: 40,
  },
  backButton: {
    alignSelf: "flex-start",
    marginBottom: 30,
  },
  backButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
  },
  eyebrow: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 2,
    marginBottom: 10,
  },
  pageTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 32,
    marginBottom: 8,
  },
  pageSubtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    lineHeight: 19,
    marginBottom: 28,
  },
  filterSection: {
    marginBottom: 20,
  },
  filterTitle: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    marginBottom: 10,
  },
  filterOptions: {
    gap: 8,
    paddingRight: 10,
  },
  filterButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E9E0D2",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  filterButtonActive: {
    backgroundColor: "#171717",
    borderColor: "#171717",
  },
  filterButtonText: {
    color: "#777777",
    fontFamily: "Montserrat-Medium",
    fontSize: 10,
  },
  filterButtonTextActive: {
    color: "#FFFFFF",
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 21,
  },
  refreshButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: "#E9E0D2",
  },
  refreshButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
  },
  orderList: {
    gap: 12,
  },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: "#F0EEE9",
  },
  orderCardPressed: {
    opacity: 0.75,
  },
  orderCardSelected: {
    borderColor: "#171717",
  },
  orderCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  orderNumber: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  orderDate: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    marginTop: 6,
  },
  orderTotal: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 13,
  },
  orderDivider: {
    height: 1,
    backgroundColor: "#F0EEE9",
    marginVertical: 14,
  },
  customerName: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
  },
  customerEmail: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginTop: 5,
  },
  orderCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    flexWrap: "wrap",
    gap: 10,
  },
  statusGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexWrap: "wrap",
  },
  statusBadge: {
    backgroundColor: "#F2EFE9",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusBadgeText: {
    color: "#555555",
    fontFamily: "Montserrat-Medium",
    fontSize: 9,
  },
  paymentBadge: {
    backgroundColor: "#F5EDE5",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  paymentBadgePaid: {
    backgroundColor: "#E8F0E8",
  },
  paymentBadgeText: {
    color: "#8B684B",
    fontFamily: "Montserrat-Medium",
    fontSize: 9,
  },
  paymentBadgeTextPaid: {
    color: "#496B4B",
  },
  viewDetails: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
  },
  viewDetailsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  itemCount: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    marginTop: 12,
  },
  loadingContainer: {
    alignItems: "center",
    paddingVertical: 35,
    gap: 12,
  },
  loadingText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
  },
  messageCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginBottom: 15,
  },
  errorText: {
    color: "#A33A32",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 17,
  },
  retryButton: {
    alignSelf: "flex-start",
    marginTop: 12,
    backgroundColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 25,
    alignItems: "center",
  },
  emptyTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 19,
  },
  emptyText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    textAlign: "center",
    lineHeight: 17,
    marginTop: 8,
  },
  detailsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    marginTop: 25,
    borderWidth: 1,
    borderColor: "#F0EEE9",
  },
  detailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  detailsEyebrow: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  detailsTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 23,
  },
  closeButton: {
    backgroundColor: "#F2EFE9",
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  closeButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
  },
  detailsSectionTitle: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    marginBottom: 12,
  },
  detailText: {
    color: "#171717",
    fontFamily: "Montserrat-Medium",
    fontSize: 10,
    marginBottom: 6,
  },
  detailMuted: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 18,
  },
  detailsDivider: {
    height: 1,
    backgroundColor: "#F0EEE9",
    marginVertical: 19,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    gap: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: "#171717",
    fontFamily: "Montserrat-Medium",
    fontSize: 10,
  },
  itemQuantity: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    marginTop: 5,
  },
  itemPrice: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  summaryLabel: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
  },
  summaryValue: {
    color: "#171717",
    fontFamily: "Montserrat-Medium",
    fontSize: 10,
  },
  totalLabel: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
  },
  totalValue: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 14,
  },
  paymentDetails: {
    backgroundColor: "#FAF9F6",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    gap: 4,
  },
  footerText: {
    color: "#B5B1AA",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 2,
    textAlign: "center",
    marginTop: 35,
  },
});
