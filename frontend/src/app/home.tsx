import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image,Pressable,RefreshControl, ScrollView, StyleSheet,Text, View,} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import { setCart } from "../redux/slices/cartSlice";
import { getCart } from "../services/cart";
import { getCustomerDiscovery, type CustomerDiscovery,} from "../services/discovery";
import { resolveImageUrl } from "../services/imageUrl";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ShoppingCart02Icon, User02Icon } from "@hugeicons/core-free-icons";
import LogoutButton from "../components/LogoutButton";
import { useNotification } from "../notifications/NotificationProvider";

const formatPrice = (price: string | number): string => {
  const amount = Number(price);

  if (Number.isNaN(amount)) {
    return `R ${price}`;
  }

  return `R ${amount.toFixed(2)}`;
};

export default function HomeScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const cartItemCount = useAppSelector(
    (state) => state.cart.cart?.itemCount ?? 0,
  );
  const { notifyError } = useNotification();

  const [discovery, setDiscovery] = useState<CustomerDiscovery | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDiscovery = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError(null);

    try {
      const response = await getCustomerDiscovery();
      setDiscovery(response.data);
    } catch {
      setError("We couldn't load the restaurant details. Please try again.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    const fetchDiscovery = async () => {
      try {
        const response = await getCustomerDiscovery();

        if (isActive) {
          setDiscovery(response.data);
          setError(null);
        }
      } catch {
        if (isActive) {
          setError(
            "We couldn't load the restaurant details. Please try again.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    const timeout = setTimeout(() => {
      void fetchDiscovery();
    }, 0);

    return () => {
      isActive = false;
      clearTimeout(timeout);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadCart = async () => {
        try {
          const response = await getCart();

          if (isActive) {
            dispatch(setCart(response.data));
          }
        } catch {
          if (isActive) {
            notifyError("We couldn't refresh your cart count.");
          }
        }
      };

      void loadCart();

      return () => {
        isActive = false;
      };
    }, [dispatch, notifyError]),
  );

  const restaurant = discovery?.restaurant;
  const firstName = user?.first_name || "there";

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#343A31" />
        <Text style={styles.loadingText}>Preparing your experience...</Text>
      </SafeAreaView>
    );
  }

  if (error && !discovery) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.brandName}>FLEURISH</Text>
        <Text style={styles.errorTitle}>Something went wrong</Text>
        <Text style={styles.errorMessage}>{error}</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => void loadDiscovery()}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.retryButtonText}>TRY AGAIN</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <View style={styles.brandIdentity}>
            {restaurant?.logoUrl ? (
              <Image
                source={{
                  uri:
                    resolveImageUrl(restaurant.logoUrl) ??
                    restaurant.logoUrl,
                }}
                style={styles.headerLogo}
                resizeMode="contain"
              />
            ) : null}

            <View>
              <Text style={styles.brandName}>FLEURISH</Text>
              <Text style={styles.brandCaption}>RESTAURANT & DINING</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open shopping cart, ${cartItemCount} ${
                cartItemCount === 1 ? "item" : "items"
              }`}
              onPress={() => router.push("/cart")}
              style={({ pressed }) => [
                styles.cartButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <HugeiconsIcon
                icon={ShoppingCart02Icon}
                size={20}
                color="#343A31"
                strokeWidth={2}
              />
              {cartItemCount > 0 ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {cartItemCount > 99 ? "99+" : cartItemCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open your profile"
              onPress={() => router.push("/profile")}
              style={({ pressed }) => [
                styles.profileButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <HugeiconsIcon
                icon={User02Icon}
                size={20}
                color="#FFFFFF"
                strokeWidth={2}
              />
            </Pressable>

            <LogoutButton iconOnly />
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.mainScrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadDiscovery(true)}
            tintColor="#343A31"
          />
        }
      >
        <View style={styles.container}>
          <View style={styles.greeting}>
            <Text style={styles.eyebrow}>YOUR DINING EXPERIENCE</Text>
            <Text style={styles.greetingTitle}>Hello, {firstName}.</Text>
            <Text style={styles.greetingDescription}>
              Discover something delicious today.
            </Text>
          </View>

          {restaurant ? (
            <View style={styles.restaurantCard}>
              {restaurant.coverImageUrl ? (
                <Image
                  source={{ uri: resolveImageUrl(restaurant.coverImageUrl) ?? restaurant.coverImageUrl }}
                  style={styles.restaurantImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.restaurantPlaceholder}>
                  <Text style={styles.placeholderBrand}>FLEURISH</Text>
                  <Text style={styles.placeholderCaption}>
                    A TASTE OF SOMETHING SPECIAL
                  </Text>
                </View>
              )}

               <View style={styles.restaurantDetails}>
             <View>
  <Text style={styles.eyebrow}>WELCOME TO</Text>
  <Text style={styles.restaurantName}>FLEURISH</Text>
  <Text style={styles.restaurantBrandCaption}>
    RESTAURANT & DINING
  </Text>
</View>

                {restaurant.description ? (
                  <Text style={styles.restaurantDescription}>
                    {restaurant.description}
                  </Text>
                ) : null}

                {restaurant.city || restaurant.province ? (
                  <Text style={styles.locationText}>
                    {[restaurant.city, restaurant.province]
                      .filter(Boolean)
                      .join(", ")}
                  </Text>
                ) : null}

                <View style={styles.restaurantMeta}>
                  <View>
                    <Text style={styles.metaLabel}>DELIVERY FEE</Text>
                    <Text style={styles.metaValue}>
                      {formatPrice(restaurant.deliveryFee)}
                    </Text>
                  </View>

                  <View style={styles.metaDivider} />

                  <View>
                    <Text style={styles.metaLabel}>MINIMUM ORDER</Text>
                    <Text style={styles.metaValue}>
                      {formatPrice(restaurant.minimumOrderAmount)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>Restaurant information</Text>
              <Text style={styles.noticeText}>
                Restaurant details are not available right now.
              </Text>
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.eyebrow}>EXPLORE THE MENU</Text>
                <Text style={styles.sectionTitle}>Browse categories</Text>
              </View>
              <Text style={styles.sectionCount}>
                {String(discovery?.categories.length ?? 0).padStart(2, "0")}
              </Text>
            </View>

            {discovery?.categories.length ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryList}
              >
                {discovery.categories.map((category) => (
                  <Pressable
                    key={category.id}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${category.name} menu`}
                    onPress={() =>
                      router.push({
                        pathname: "/menu/[id]",
                        params: { id: String(category.id) },
                      })
                    }
                    style={({ pressed }) => [
                      styles.categoryCard,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    {category.imageUrl ? (
                      <Image
                       source={{ uri: resolveImageUrl(category.imageUrl) ?? category.imageUrl }}
                        style={styles.categoryImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.categoryPlaceholder}>
                        <Text style={styles.categoryInitial}>
                          {category.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <Text style={styles.categoryName} numberOfLines={2}>
                      {category.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.emptyMessage}>
                No categories are available yet.
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.eyebrow}>SELECTED FOR YOU</Text>
                <Text style={styles.sectionTitle}>Featured dishes</Text>
              </View>
              <Text style={styles.sectionCount}>
                {String(discovery?.featuredItems.length ?? 0).padStart(2, "0")}
              </Text>
            </View>

            {discovery?.featuredItems.length ? (
              <View style={styles.featuredList}>
                {discovery.featuredItems.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${item.name} details`}
                    onPress={() =>
                      router.push({
                        pathname: "/food/[id]",
                        params: { id: String(item.id) },
                      })
                    }
                    style={({ pressed }) => [
                      styles.featuredCard,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: resolveImageUrl(item.imageUrl) ?? item.imageUrl }}
                        style={styles.featuredImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.featuredPlaceholder}>
                        <Text style={styles.featuredInitial}>
                          {item.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.featuredDetails}>
                      <Text style={styles.featuredCategory}>
                        {item.categoryName}
                      </Text>
                      <Text style={styles.featuredName}>{item.name}</Text>

                      {item.description ? (
                        <Text
                          style={styles.featuredDescription}
                          numberOfLines={2}
                        >
                          {item.description}
                        </Text>
                      ) : null}

                      <Text style={styles.featuredPrice}>
                        {formatPrice(item.price)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyMessage}>
                No featured dishes are available yet.
              </Text>
            )}
          </View>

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
  headerContainer: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingTop: 22,
  },
  mainScrollView: {
    flex: 1,
  },
  container: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingBottom: 40,
  },
  header: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 38,
    marginHorizontal: -18,
  },
brandIdentity: {
  flexDirection: "row",
  alignItems: "center",
  gap: 0,
  flexShrink: 0,
},
headerLogo: {
  width: 85,
  height: 85,
  borderRadius: 6,
  backgroundColor: "#FAF9F6",
},
brandName: {
  fontFamily: "PlayfairDisplay-SemiBold",
  fontSize: 32,
  letterSpacing: 5,
  color: "#171717",
},
brandCaption: {
  fontFamily: "Montserrat-Medium",
  fontSize: 10,
  letterSpacing: 2.4,
  color: "#929292",
  marginTop: 5,
},
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginRight: 23,
  },
  cartButton: {
    position: "relative",
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#343A31",
    alignItems: "center",
    justifyContent: "center",
  },
  cartBadge: {
    position: "absolute",
    top: -7,
    right: -7,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#FAF9F6",
    backgroundColor: "#9C4038",
    alignItems: "center",
    justifyContent: "center",
  },
  cartBadgeText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    lineHeight: 11,
  },
  profileButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#343A31",
    alignItems: "center",
    justifyContent: "center",
  },
  greeting: {
    marginBottom: 28,
  },
  eyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 2,
    color: "#929292",
    marginBottom: 9,
  },
  greetingTitle: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 34,
    color: "#171717",
  },
  greetingDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#77766D",
    marginTop: 7,
  },
  restaurantCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 42,
  },
restaurantImage: {
  width: "100%",
  aspectRatio: 16 / 7,
  backgroundColor: "#E9E0D2",
},
restaurantPlaceholder: {
  aspectRatio: 16 / 7,
  backgroundColor: "#343A31",
  alignItems: "center",
  justifyContent: "center",
},
  placeholderBrand: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 29,
    letterSpacing: 5,
    color: "#F4F0E7",
  },
  placeholderCaption: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 2,
    color: "#D9D5C9",
    marginTop: 9,
  },
restaurantDetails: {
  paddingVertical: 22,
  paddingHorizontal: 10,
},
restaurantIdentity: {
  flexDirection: "row",
  alignItems: "center",
  gap: 16,
},
restaurantLogo: {
  width: 64,
  height: 64,
  borderRadius: 8,
  backgroundColor: "#FAF9F6",
},
  restaurantName: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 27,
    color: "#171717",
  },
  restaurantBrandCaption: {
  fontFamily: "Montserrat-Medium",
  fontSize: 8,
  letterSpacing: 2,
  color: "#929292",
  marginTop: 5,
},
  restaurantDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    lineHeight: 19,
    color: "#77766D",
    marginTop: 9,
  },
  locationText: {
    fontFamily: "Montserrat-Medium",
    fontSize: 10,
    color: "#929292",
    marginTop: 10,
  },
  restaurantMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 23,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: "#EEECE6",
    gap: 24,
  },
  metaLabel: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1,
    color: "#929292",
  },
  metaValue: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
    color: "#171717",
    marginTop: 6,
  },
  metaDivider: {
    width: 1,
    height: 30,
    backgroundColor: "#E9E0D2",
  },
  noticeCard: {
    backgroundColor: "#E9E0D2",
    padding: 22,
    borderRadius: 5,
    marginBottom: 42,
  },
  noticeTitle: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 20,
    color: "#171717",
  },
  noticeText: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#77766D",
    marginTop: 7,
  },
  section: {
    marginBottom: 42,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  sectionTitle: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 25,
    color: "#171717",
  },
  sectionCount: {
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    color: "#929292",
    paddingBottom: 5,
  },
  categoryList: {
    gap: 16,
    paddingBottom: 5,
  },
  categoryCard: {
    width: 126,
  },
  categoryImage: {
    width: 126,
    height: 112,
    borderRadius: 4,
    backgroundColor: "#E9E0D2",
  },
  categoryPlaceholder: {
    width: 126,
    height: 112,
    borderRadius: 4,
    backgroundColor: "#E9E0D2",
    alignItems: "center",
    justifyContent: "center",
  },
  categoryInitial: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 34,
    color: "#77766D",
  },
  categoryName: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#171717",
    marginTop: 10,
  },
  featuredList: {
    gap: 16,
  },
  featuredCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 4,
    overflow: "hidden",
    minHeight: 126,
  },
  featuredImage: {
    width: 116,
    minHeight: 126,
    backgroundColor: "#E9E0D2",
  },
  featuredPlaceholder: {
    width: 116,
    minHeight: 126,
    backgroundColor: "#E9E0D2",
    alignItems: "center",
    justifyContent: "center",
  },
  featuredInitial: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 34,
    color: "#77766D",
  },
  featuredDetails: {
    flex: 1,
    padding: 14,
    justifyContent: "center",
  },
  featuredCategory: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1.2,
    color: "#929292",
    textTransform: "uppercase",
  },
  featuredName: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 18,
    color: "#171717",
    marginTop: 5,
  },
  featuredDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 15,
    color: "#77766D",
    marginTop: 5,
  },
  featuredPrice: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    color: "#343A31",
    marginTop: 9,
  },
  emptyMessage: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#929292",
    paddingVertical: 15,
  },
  footer: {
    fontFamily: "Montserrat-Medium",
    fontSize: 9,
    letterSpacing: 1.5,
    color: "#929292",
    textAlign: "center",
    marginTop: 5,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#FAF9F6",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#77766D",
    marginTop: 15,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: "#FAF9F6",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  errorTitle: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 25,
    color: "#171717",
    marginTop: 30,
  },
  errorMessage: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    lineHeight: 19,
    color: "#77766D",
    textAlign: "center",
    marginTop: 10,
  },
  retryButton: {
    backgroundColor: "#343A31",
    paddingVertical: 14,
    paddingHorizontal: 28,
    marginTop: 24,
    borderRadius: 3,
  },
  retryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1.2,
    color: "#FFFFFF",
  },
  buttonPressed: {
    opacity: 0.65,
  },
});
