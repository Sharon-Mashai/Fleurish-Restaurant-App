
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AxiosError } from "axios";
import {
  CustomerOrderDetails,
  getCustomerOrderById,
} from "../../services/orders";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";

const formatCurrency = (value: number | string) =>
  `R${Number(value).toFixed(2)}`;

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatStatus = (value: string) =>
  value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatCustomizations = (value: unknown): string[] => {
  if (value === null || value === undefined || value === "") return [];

  if (typeof value === "string") {
    try {
      return formatCustomizations(JSON.parse(value));
    } catch {
      return [value];
    }
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => formatCustomizations(item));
  }

  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(
      ([key, item]) => {
        if (item === null || item === undefined || item === "") return [];
        if (typeof item === "object") {
          return formatCustomizations(item);
        }
        return [`${formatStatus(key)}: ${String(item)}`];
      },
    );
  }

  return [String(value)];
};

export default function OrderDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string | string[] }>();
  const orderId = Number(Array.isArray(id) ? id[0] : id);
  const validOrderId = Number.isInteger(orderId) && orderId > 0;

  const [order, setOrder] = useState<CustomerOrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrder = useCallback(async () => {
    if (!validOrderId) {
      setError("This order could not be found.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getCustomerOrderById(orderId);
      setOrder(response.data);
    } catch (err) {
      const axiosError = err as AxiosError<{ message?: string }>;
      setError(
        axiosError.response?.data?.message ||
          "Unable to load this order. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, validOrderId]);

  useEffect(() => {
  let isActive = true;

  if (!validOrderId) {
    Promise.resolve().then(() => {
      if (isActive) {
        setError("This order could not be found.");
        setLoading(false);
      }
    });

    return () => {
      isActive = false;
    };
  }

  getCustomerOrderById(orderId)
    .then((response) => {
      if (isActive) {
        setOrder(response.data);
        setError("");
      }
    })
    .catch((err: unknown) => {
      if (isActive) {
        const axiosError = err as AxiosError<{ message?: string }>;
        setError(
          axiosError.response?.data?.message ||
            "Unable to load this order. Please try again.",
        );
      }
    })
    .finally(() => {
      if (isActive) {
        setLoading(false);
      }
    });

  return () => {
    isActive = false;
  };
}, [orderId, validOrderId]);

  const address = order
    ? [
        order.streetAddress,
        order.suburb,
        order.city,
        order.province,
        order.postalCode,
        order.country,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#171717" />
        <Text style={styles.loadingText}>Loading order details...</Text>
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Order unavailable</Text>
        <Text style={styles.errorText}>
          {error || "The requested order could not be found."}
        </Text>
        <Pressable style={styles.primaryButton} onPress={loadOrder}>
          <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>GO BACK</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <View style={styles.backButtonContent}>
          <HugeiconsIcon
            icon={ArrowLeft01Icon}
            size={16}
            color="#343A31"
            strokeWidth={2}
          />
          <Text style={styles.backText}>MY ORDERS</Text>
        </View>
      </Pressable>

      <Text style={styles.eyebrow}>ORDER SUMMARY</Text>
      <Text style={styles.heading}>Order #{order.id}</Text>
      <Text style={styles.date}>{formatDate(order.createdAt)}</Text>

      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>ORDER STATUS</Text>
          <Text style={styles.statusValue}>{formatStatus(order.status)}</Text>
        </View>
        <View style={styles.statusDivider} />
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>PAYMENT STATUS</Text>
          <Text style={styles.statusValue}>
            {formatStatus(order.paymentStatus)}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your items</Text>

        {order.items.map((item) => {
          const customizations = formatCustomizations(
            item.selectedCustomizations,
          );

          return (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.itemName}</Text>
                <Text style={styles.itemMeta}>
                  {item.quantity} × {formatCurrency(item.unitPrice)}
                </Text>
                {customizations.length > 0 && (
                  <View style={styles.customizations}>
                    {customizations.map((customization, index) => (
                      <Text
                        key={`${item.id}-customization-${index}`}
                        style={styles.customizationText}
                      >
                        {customization}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
              <Text style={styles.itemTotal}>
                {formatCurrency(item.lineTotal)}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Payment summary</Text>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Subtotal</Text>
          <Text style={styles.priceValue}>
            {formatCurrency(order.subtotal)}
          </Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Delivery fee</Text>
          <Text style={styles.priceValue}>
            {formatCurrency(order.deliveryFee)}
          </Text>
        </View>
        {Number(order.discount) > 0 && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Discount</Text>
            <Text style={styles.priceValue}>
              -{formatCurrency(order.discount)}
            </Text>
          </View>
        )}
        <View style={styles.totalDivider} />
        <View style={styles.priceRow}>
          <Text style={styles.totalLabel}>Total paid</Text>
          <Text style={styles.totalValue}>{formatCurrency(order.total)}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Delivery details</Text>
        <Text style={styles.detailName}>{order.recipientName}</Text>
        <Text style={styles.detailText}>{order.contactNumber}</Text>
        <Text style={styles.detailText}>{address}</Text>
        {order.specialInstructions ? (
          <View style={styles.instructions}>
            <Text style={styles.detailLabel}>SPECIAL INSTRUCTIONS</Text>
            <Text style={styles.detailText}>
              {order.specialInstructions}
            </Text>
          </View>
        ) : null}
      </View>

      {order.payments.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment information</Text>
          {order.payments.map((payment) => (
            <View key={payment.id} style={styles.paymentCard}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Provider</Text>
                <Text style={styles.priceValue}>
                  {formatStatus(payment.provider)}
                </Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Method</Text>
                <Text style={styles.priceValue}>
                  {payment.paymentMethod
                    ? formatStatus(payment.paymentMethod)
                    : "Not specified"}
                </Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Payment status</Text>
                <Text style={styles.priceValue}>
                  {formatStatus(payment.status)}
                </Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Amount</Text>
                <Text style={styles.priceValue}>
                  {payment.currency} {Number(payment.amount).toFixed(2)}
                </Text>
              </View>
              {payment.cardBrand || payment.cardLastFour ? (
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Card</Text>
                  <Text style={styles.priceValue}>
                    {[payment.cardBrand, payment.cardLastFour]
                      .filter(Boolean)
                      .join(" •••• ")}
                  </Text>
                </View>
              ) : null}
              {payment.paidAt ? (
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Paid on</Text>
                  <Text style={styles.priceValue}>
                    {formatDate(payment.paidAt)}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      )}

      <Pressable
        style={styles.primaryButton}
        onPress={() => router.push("/home")}
      >
        <Text style={styles.primaryButtonText}>CONTINUE BROWSING</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 58,
    paddingBottom: 48,
    maxWidth: 720,
    width: "100%",
    alignSelf: "center",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
    backgroundColor: "#FAF9F6",
  },
  loadingText: {
    marginTop: 14,
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 12,
  },
  backButton: {
    alignSelf: "flex-start",
    marginBottom: 34,
  },
  backButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backText: {
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1,
  },
  eyebrow: {
    color: "#929292",
    fontFamily: "Montserrat",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 2,
    marginBottom: 9,
  },
  heading: {
    color: "#171717",
    fontFamily: "PlayfairDisplay",
    fontSize: 34,
    marginBottom: 8,
  },
  date: {
    color: "#929292",
    fontFamily: "Montserrat",
    fontSize: 11,
    marginBottom: 26,
  },
  statusCard: {
    backgroundColor: "#E9E0D2",
    borderRadius: 14,
    padding: 18,
    marginBottom: 30,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  statusLabel: {
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 1,
  },
  statusValue: {
    color: "#171717",
    fontFamily: "Montserrat",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "right",
  },
  statusDivider: {
    height: 1,
    backgroundColor: "#D5CABB",
    marginVertical: 14,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay",
    fontSize: 21,
    marginBottom: 18,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 14,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EAE7E1",
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: "#171717",
    fontFamily: "Montserrat",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  itemMeta: {
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 10,
  },
  itemTotal: {
    color: "#171717",
    fontFamily: "Montserrat",
    fontSize: 12,
    fontWeight: "600",
  },
  customizations: {
    marginTop: 8,
    gap: 4,
  },
  customizationText: {
    color: "#929292",
    fontFamily: "Montserrat",
    fontSize: 10,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 13,
  },
  priceLabel: {
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 11,
  },
  priceValue: {
    color: "#171717",
    fontFamily: "Montserrat",
    fontSize: 11,
    fontWeight: "500",
    textAlign: "right",
  },
  totalDivider: {
    height: 1,
    backgroundColor: "#DCD8D0",
    marginVertical: 7,
  },
  totalLabel: {
    color: "#171717",
    fontFamily: "Montserrat",
    fontSize: 12,
    fontWeight: "600",
  },
  totalValue: {
    color: "#171717",
    fontFamily: "Montserrat",
    fontSize: 16,
    fontWeight: "700",
  },
  detailName: {
    color: "#171717",
    fontFamily: "Montserrat",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  detailText: {
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 11,
    lineHeight: 20,
    marginBottom: 4,
  },
  instructions: {
    marginTop: 16,
    padding: 14,
    backgroundColor: "#F0EDE7",
    borderRadius: 10,
  },
  detailLabel: {
    color: "#929292",
    fontFamily: "Montserrat",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 1,
    marginBottom: 8,
  },
  paymentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
  },
  primaryButton: {
    backgroundColor: "#171717",
    paddingVertical: 17,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1.2,
  },
  errorTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay",
    fontSize: 25,
    marginBottom: 10,
  },
  errorText: {
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },
  backLink: {
    color: "#777777",
    fontFamily: "Montserrat",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1,
    marginTop: 20,
  },
});
