import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable,ScrollView, StyleSheet, Text, View,} from "react-native";
import { useRouter } from "expo-router";
import { AxiosError } from "axios";
import { useAppSelector } from "../../hooks/redux";
import { DashboardAnalytics, getDashboardAnalytics,} from "../../services/admin";
import { HugeiconsIcon } from "@hugeicons/react-native";
import {
  ArrowRight01Icon,
  User02Icon,
} from "@hugeicons/core-free-icons";
import LogoutButton from "../../components/LogoutButton";

const formatCurrency = (value: number | string) =>
  `R${Number(value).toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatStatus = (value: string) =>
  value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase(),
  );

const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("en-ZA", {
    weekday: "short",
  });

export default function AdminDashboardScreen() {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);

  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getDashboardAnalytics();
      setAnalytics(response.data.analytics);
    } catch (err) {
      const axiosError = err as AxiosError<{ message?: string }>;
      setError(
        axiosError.response?.data?.message ||
          "Unable to load dashboard analytics. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    if (user?.role !== "admin") {
      router.replace("/home");
      return () => {
        isActive = false;
      };
    }

    getDashboardAnalytics()
      .then((response) => {
        if (isActive) {
          setAnalytics(response.data.analytics);
        }
      })
      .catch((err: unknown) => {
        if (isActive) {
          const axiosError = err as AxiosError<{ message?: string }>;
          setError(
            axiosError.response?.data?.message ||
              "Unable to load dashboard analytics. Please try again.",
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
  }, [router, user?.role]);

  if (user?.role !== "admin") {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#171717" />
      </View>
    );
  }

  if (loading && !analytics) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#171717" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  if (error && !analytics) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Dashboard unavailable</Text>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.primaryButton} onPress={loadAnalytics}>
          <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
        </Pressable>
      </View>
    );
  }

  if (!analytics) return null;

  const summary = analytics.summary;

  const revenueValues = analytics.revenueByDay.map((item) =>
    Number(item.revenue),
  );
  const maxRevenue = Math.max(...revenueValues, 1);

  const totalStatusOrders = analytics.ordersByStatus.reduce(
    (total, item) => total + Number(item.count),
    0,
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>FLEURISH MANAGEMENT</Text>
          <Text style={styles.heading}>Dashboard</Text>
          <Text style={styles.subtitle}>Your restaurant overview</Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open admin profile"
            style={styles.iconButton}
            onPress={() => router.push("/admin/profile")}
          >
            <HugeiconsIcon
              icon={User02Icon}
              size={20}
              color="#343A31"
              strokeWidth={2}
            />
          </Pressable>
          <LogoutButton iconOnly />
        </View>
      </View>

      <View style={styles.refreshRow}>
        <Pressable
          style={styles.refreshButton}
          onPress={loadAnalytics}
          disabled={loading}
        >
          <Text style={styles.refreshText}>
            {loading ? "..." : "REFRESH"}
          </Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.revenueCard}>
        <Text style={styles.cardEyebrow}>TOTAL PAID REVENUE</Text>
        <Text style={styles.revenueAmount}>
          {formatCurrency(summary.totalRevenue)}
        </Text>
        <View style={styles.revenueFooter}>
          <Text style={styles.revenueFooterText}>
            {summary.paidOrders} paid orders
          </Text>
          <Text style={styles.revenueFooterText}>
            {summary.totalOrders} total orders
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Overview</Text>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>TOTAL ORDERS</Text>
          <Text style={styles.statValue}>{summary.totalOrders}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>PENDING</Text>
          <Text style={styles.statValue}>{summary.pendingOrders}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>COMPLETED</Text>
          <Text style={styles.statValue}>{summary.completedOrders}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>PAID ORDERS</Text>
          <Text style={styles.statValue}>{summary.paidOrders}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Revenue this week</Text>
        <Text style={styles.sectionSubtitle}>
          Paid revenue over the last seven days
        </Text>

        <View style={styles.chartCard}>
          {analytics.revenueByDay.map((item) => {
            const revenue = Number(item.revenue);
            const height = Math.max((revenue / maxRevenue) * 130, 4);

            return (
              <View key={item.date} style={styles.chartColumn}>
                <Text style={styles.chartAmount}>
                  {revenue > 0 ? Math.round(revenue) : ""}
                </Text>
                <View style={styles.chartBarContainer}>
                  <View style={[styles.chartBar, { height }]} />
                </View>
                <Text style={styles.chartDay}>{formatDay(item.date)}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Orders by status</Text>
        <Text style={styles.sectionSubtitle}>
          {totalStatusOrders} orders across all statuses
        </Text>

        <View style={styles.listCard}>
          {analytics.ordersByStatus.length === 0 ? (
            <Text style={styles.emptyText}>No order data available.</Text>
          ) : (
            analytics.ordersByStatus.map((item, index) => {
              const percentage =
                totalStatusOrders > 0
                  ? (Number(item.count) / totalStatusOrders) * 100
                  : 0;

              return (
                <View
                  key={item.status}
                  style={[
                    styles.statusItem,
                    index === analytics.ordersByStatus.length - 1 &&
                      styles.lastItem,
                  ]}
                >
                  <View style={styles.statusHeader}>
                    <Text style={styles.statusName}>
                      {formatStatus(item.status)}
                    </Text>
                    <Text style={styles.statusCount}>{item.count}</Text>
                  </View>

                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${percentage}%` },
                      ]}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Best-selling items</Text>
        <Text style={styles.sectionSubtitle}>
          Top five dishes by quantity sold
        </Text>

        <View style={styles.listCard}>
          {analytics.bestSellingItems.length === 0 ? (
            <Text style={styles.emptyText}>
              No paid sales recorded yet.
            </Text>
          ) : (
            analytics.bestSellingItems.map((item, index) => (
              <View
                key={`${item.itemName}-${index}`}
                style={[
                  styles.sellerItem,
                  index === analytics.bestSellingItems.length - 1 &&
                    styles.lastItem,
                ]}
              >
                <View style={styles.sellerRank}>
                  <Text style={styles.sellerRankText}>{index + 1}</Text>
                </View>

                <View style={styles.sellerInfo}>
                  <Text style={styles.sellerName}>{item.itemName}</Text>
                  <Text style={styles.sellerQuantity}>
                    {item.quantitySold} sold
                  </Text>
                </View>

                <Text style={styles.sellerSales}>
                  {formatCurrency(item.totalSales)}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Menu management</Text>
        <Text style={styles.sectionSubtitle}>
          Manage your restaurant dishes and availability.
        </Text>
<Pressable
  accessibilityRole="button"
  style={({ pressed }) => [
    styles.managementButton,
    pressed && styles.managementButtonPressed,
  ]}
  onPress={() => router.push("/admin/categories")}
>
  <View>
    <Text style={styles.managementButtonTitle}>
      Category Management
    </Text>
    <Text style={styles.managementButtonSubtitle}>
      Add, edit and manage food categories
    </Text>
  </View>
  <HugeiconsIcon
    icon={ArrowRight01Icon}
    size={18}
    color="#171717"
    strokeWidth={2}
  />
</Pressable>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.managementButton,
            pressed && styles.managementButtonPressed,
          ]}
          onPress={() => router.push("/admin/menu-items")}
        >
          <View>
            <Text style={styles.managementButtonTitle}>
              Menu Item Management
            </Text>
            <Text style={styles.managementButtonSubtitle}>
              Add, edit and remove dishes
            </Text>
          </View>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={18}
            color="#171717"
            strokeWidth={2}
          />
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Order management</Text>
        <Text style={styles.sectionSubtitle}>
          Review customer orders and payment information.
        </Text>
          

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.managementButton,
            pressed && styles.managementButtonPressed,
          ]}
          onPress={() => router.push("/admin/orders")}
        >
          <View>
            <Text style={styles.managementButtonTitle}>
              Order Management
            </Text>
            <Text style={styles.managementButtonSubtitle}>
              View customer orders and details
            </Text>
          </View>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={18}
            color="#171717"
            strokeWidth={2}
          />
        </Pressable>
      </View>
          <View style={styles.section}>
        <Text style={styles.sectionTitle}>Restaurant management</Text>
        <Text style={styles.sectionSubtitle}>
          Manage your restaurant information and appearance.
        </Text>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.managementButton,
            pressed && styles.managementButtonPressed,
          ]}
          onPress={() => router.push("/admin/restaurant")}
        >
          <View>
            <Text style={styles.managementButtonTitle}>
              Restaurant Management
            </Text>
            <Text style={styles.managementButtonSubtitle}>
              Manage restaurant details, logo and cover image
            </Text>
          </View>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={18}
            color="#171717"
            strokeWidth={2}
          />
        </Pressable>
      </View>

      <Text style={styles.footerText}>FLEURISH ADMINISTRATION</Text>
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
    maxWidth: 900,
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
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  refreshRow: {
    alignItems: "flex-end",
    marginBottom: 28,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#DCD8D0",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 2,
    marginBottom: 9,
  },
  heading: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 34,
  },
  subtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    marginTop: 5,
  },
  refreshButton: {
    borderWidth: 1,
    borderColor: "#DCD8D0",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  refreshText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  revenueCard: {
    backgroundColor: "#171717",
    borderRadius: 16,
    padding: 23,
    marginBottom: 30,
  },
  cardEyebrow: {
    color: "#BDBDBD",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.5,
  },
  revenueAmount: {
    color: "#FFFFFF",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 34,
    marginTop: 13,
    marginBottom: 22,
  },
  revenueFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#454545",
    paddingTop: 15,
  },
  revenueFooterText: {
    color: "#C7C7C7",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 21,
    marginBottom: 7,
  },
  sectionSubtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 30,
  },
  statCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 17,
    flexBasis: "47%",
    flexGrow: 1,
    minWidth: 130,
  },
  statLabel: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 0.8,
  },
  statValue: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 28,
    marginTop: 10,
  },
  chartCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 20,
    paddingBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 200,
  },
  chartColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  chartAmount: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 8,
    marginBottom: 7,
  },
  chartBarContainer: {
    height: 130,
    justifyContent: "flex-end",
    width: "55%",
    alignItems: "center",
  },
  chartBar: {
    width: "100%",
    backgroundColor: "#171717",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    minHeight: 4,
  },
  chartDay: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 8,
    marginTop: 9,
  },
  listCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 17,
    paddingVertical: 4,
  },
  statusItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0EDE7",
  },
  statusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  statusName: {
    color: "#171717",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
  },
  statusCount: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
  },
  progressTrack: {
    height: 5,
    backgroundColor: "#F0EDE7",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressFill: {
    height: 5,
    backgroundColor: "#171717",
    borderRadius: 5,
  },
  sellerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0EDE7",
  },
  sellerRank: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#E9E0D2",
    alignItems: "center",
    justifyContent: "center",
  },
  sellerRankText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
  },
  sellerInfo: {
    flex: 1,
  },
  sellerName: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
  },
  sellerQuantity: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    marginTop: 5,
  },
  sellerSales: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
  },
  emptyText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    paddingVertical: 20,
    textAlign: "center",
  },
  lastItem: {
    borderBottomWidth: 0,
  },
  warningCard: {
    backgroundColor: "#F0EDE7",
    borderRadius: 9,
    padding: 13,
    marginBottom: 20,
  },
  warningText: {
    color: "#777777",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
  },
  primaryButton: {
    backgroundColor: "#171717",
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: 9,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  errorTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 25,
    marginBottom: 10,
  },
  errorText: {
    color: "#777777",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },
  managementButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  managementButtonPressed: {
    opacity: 0.7,
  },
  managementButtonTitle: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  managementButtonSubtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginTop: 6,
  },
  managementArrow: {
    color: "#171717",
    fontSize: 22,
  },
  footerText: {
    color: "#B0AAA0",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.5,
    textAlign: "center",
    marginTop: 8,
  },
});
