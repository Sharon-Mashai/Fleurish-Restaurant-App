
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View,} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getCategoryMenu, type CategoryMenuResponse,} from "../../services/menu";
import { resolveImageUrl } from "../../services/imageUrl";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";

export default function CategoryMenuScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const categoryId = Array.isArray(id) ? id[0] : id;
  const parsedCategoryId = Number(categoryId);

  const [menu, setMenu] = useState<CategoryMenuResponse["data"] | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const loadMenu = useCallback(async (isActive: () => boolean) => {
    if (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0) {
      setError("This category could not be found.");
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await getCategoryMenu(parsedCategoryId);

      if (isActive()) {
        setMenu(response.data);
      }
    } catch {
      if (isActive()) {
        setError(
          "We couldn't load this menu. Please check your connection and try again.",
        );
      }
    } finally {
      if (isActive()) {
        setIsLoading(false);
      }
    }
  }, [parsedCategoryId]);

  useEffect(() => {
    let isMounted = true;

    const timeout = setTimeout(() => {
      void loadMenu(() => isMounted);
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [loadMenu, retryCount]);

  const formatPrice = (price: string | number) => {
    const amount = Number(price);

    return Number.isFinite(amount) ? `R ${amount.toFixed(2)}` : "Price unavailable";
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <HugeiconsIcon
            icon={ArrowLeft01Icon}
            size={18}
            color="#343A31"
            strokeWidth={2}
          />
          <Text style={styles.backText}>BACK</Text>
        </Pressable>

        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#171717" />
            <Text style={styles.stateMessage}>Loading menu...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerState}>
            <Text style={styles.stateTitle}>Something went wrong</Text>
            <Text style={styles.stateMessage}>{error}</Text>

            <Pressable
              onPress={() => setRetryCount((count) => count + 1)}
              style={({ pressed }) => [
                styles.retryButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <Text style={styles.retryButtonText}>TRY AGAIN</Text>
            </Pressable>
          </View>
        ) : menu ? (
          <>
            <View style={styles.heading}>
              <Text style={styles.eyebrow}>EXPLORE OUR MENU</Text>
              <Text style={styles.title}>{menu.category.name}</Text>

              {menu.category.description ? (
                <Text style={styles.categoryDescription}>
                  {menu.category.description}
                </Text>
              ) : null}

              <Text style={styles.itemCount}>
                {menu.menuItems.length}{" "}
                {menu.menuItems.length === 1 ? "DISH" : "DISHES"} AVAILABLE
              </Text>
            </View>

            {menu.menuItems.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Nothing on the menu yet</Text>
                <Text style={styles.stateMessage}>
                  There are currently no available dishes in this category.
                  Please check again later.
                </Text>
              </View>
            ) : (
              <View style={styles.menuList}>
                {menu.menuItems.map((item) => (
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
    styles.menuCard,
    pressed && styles.buttonPressed,
  ]}
>
                    {item.imageUrl ? (
                      <Image
                       source={{ uri: resolveImageUrl(item.imageUrl) ?? item.imageUrl }}
                        style={styles.dishImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Text style={styles.placeholderInitial}>
                          {item.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.dishDetails}>
                      {item.isFeatured ? (
                        <Text style={styles.featuredLabel}>CHEF’S PICK</Text>
                      ) : null}

                      <Text style={styles.dishName}>{item.name}</Text>

                      {item.description ? (
                        <Text style={styles.dishDescription} numberOfLines={3}>
                          {item.description}
                        </Text>
                      ) : null}

                      <Text style={styles.price}>
                        {formatPrice(item.price)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  content: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingRight: 16,
    marginBottom: 28,
  },
  backArrow: {
    fontSize: 30,
    lineHeight: 32,
    color: "#171717",
    marginRight: 8,
  },
  backText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1.5,
    color: "#171717",
  },
  heading: {
    marginBottom: 26,
  },
  eyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 2,
    color: "#929292",
    marginBottom: 10,
  },
  title: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 34,
    color: "#171717",
    marginBottom: 8,
  },
  categoryDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 13,
    lineHeight: 21,
    color: "#777777",
    marginTop: 4,
  },
  itemCount: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.4,
    color: "#929292",
    marginTop: 18,
  },
  menuList: {
    gap: 18,
  },
  menuCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    gap: 14,
  },
  dishImage: {
    width: 112,
    height: 124,
    borderRadius: 8,
    backgroundColor: "#E9E0D2",
  },
  imagePlaceholder: {
    width: 112,
    height: 124,
    borderRadius: 8,
    backgroundColor: "#E9E0D2",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderInitial: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 36,
    color: "#929292",
  },
  dishDetails: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: 3,
  },
  featuredLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1.2,
    color: "#929292",
    marginBottom: 6,
  },
  dishName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 17,
    lineHeight: 23,
    color: "#171717",
  },
  dishDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 16,
    color: "#929292",
    marginTop: 5,
  },
  price: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
    color: "#171717",
    marginTop: 9,
  },
  centerState: {
    minHeight: 360,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  stateTitle: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 24,
    color: "#171717",
    textAlign: "center",
    marginBottom: 10,
  },
  stateMessage: {
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    lineHeight: 20,
    color: "#929292",
    textAlign: "center",
    marginTop: 10,
  },
  retryButton: {
    backgroundColor: "#171717",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 6,
    marginTop: 22,
  },
  retryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1.3,
    color: "#FFFFFF",
  },
  emptyState: {
    paddingVertical: 65,
    paddingHorizontal: 20,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },
  emptyTitle: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 22,
    color: "#171717",
    textAlign: "center",
  },
  buttonPressed: {
    opacity: 0.65,
  },
});
