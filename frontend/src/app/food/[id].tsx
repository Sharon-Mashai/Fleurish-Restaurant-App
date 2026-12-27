
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View,} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAppDispatch, useAppSelector } from "../../hooks/redux";
import { setCart } from "../../redux/slices/cartSlice";
import { addToCart, updateCartItem } from "../../services/cart";
import { getFoodDetails, type FoodDetailsResponse,} from "../../services/food";
import { resolveImageUrl } from "../../services/imageUrl";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { useNotification } from "../../notifications/NotificationProvider";

export default function FoodDetailsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart.cart);
  const { notifySuccess, notifyError } = useNotification();
  const { id, cartItemId: cartItemIdParam } = useLocalSearchParams<{
    id: string | string[];
    cartItemId?: string | string[];
  }>();

  const foodId = Array.isArray(id) ? id[0] : id;
  const cartItemId = Array.isArray(cartItemIdParam)
    ? cartItemIdParam[0]
    : cartItemIdParam;
  const editingCartItem = cartItemId
    ? cart?.items.find((item) => String(item.id) === cartItemId)
    : undefined;
  const parsedFoodId = Number(foodId);

  const [food, setFood] = useState<FoodDetailsResponse["data"] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);

  const loadFood = useCallback(async (isActive: () => boolean) => {
    if (!Number.isInteger(parsedFoodId) || parsedFoodId <= 0) {
      const message = "This dish could not be found.";
      setError(message);
      notifyError(message);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await getFoodDetails(parsedFoodId);

      if (isActive()) {
        setFood(response.data);
        setSelectedExtras(
          editingCartItem?.selectedCustomizations.map((extra) => extra.id) ??
            [],
        );
      }
    } catch {
      if (isActive()) {
        const message =
          "We couldn't load this dish. Please check your connection and try again.";
        setError(message);
        notifyError(message);
      }
    } finally {
      if (isActive()) {
        setIsLoading(false);
      }
    }
  }, [editingCartItem, notifyError, parsedFoodId]);

  useEffect(() => {
    let isMounted = true;

    const timeout = setTimeout(() => {
      void loadFood(() => isMounted);
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [loadFood, retryCount]);

  const handleAddToCart = async () => {
    if (!food || isAddingToCart) {
      return;
    }

    try {
      setIsAddingToCart(true);
      setCartMessage(null);
      setCartError(null);

      const response = cartItemId
        ? await updateCartItem(
            cartItemId,
            editingCartItem?.quantity,
            selectedExtras,
          )
        : await addToCart({
            menuItemId: food.item.id,
            quantity: 1,
            selectedExtras,
          });

      dispatch(setCart(response.data));
      if (cartItemId) {
        notifySuccess(`${food.item.name} was updated in your cart.`);
        router.back();
      } else {
        setCartMessage("This dish has been added to your cart.");
        notifySuccess(`${food.item.name} has been added to your cart.`);
      }
    } catch {
      const message = cartItemId
        ? "We couldn't update this dish. Please try again."
        : "We couldn't add this dish. Please try again.";
      setCartError(message);
      notifyError(message);
    } finally {
      setIsAddingToCart(false);
    }
  };

  const formatPrice = (price: string | number) => {
    const amount = Number(price);

    return Number.isFinite(amount)
      ? `R ${amount.toFixed(2)}`
      : "Price unavailable";
  };

  const selectedExtrasTotal = food?.extras
    .filter((extra) => selectedExtras.includes(extra.id))
    .reduce((total, extra) => total + Number(extra.price), 0) ?? 0;
  const itemTotal = food
    ? Number(food.item.price) + selectedExtrasTotal
    : 0;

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
          <Text style={styles.backText}>BACK TO MENU</Text>
        </Pressable>

        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#171717" />
            <Text style={styles.stateMessage}>Loading dish details...</Text>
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
        ) : food ? (
          <>
            {food.item.imageUrl ? (
              <Image
                source={{ uri: resolveImageUrl(food.item.imageUrl) ?? food.item.imageUrl }}
                style={styles.foodImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.placeholderInitial}>
                  {food.item.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.foodInformation}>
              <Text style={styles.categoryLabel}>
                {food.item.categoryName.toUpperCase()}
              </Text>

              {food.item.isFeatured ? (
                <Text style={styles.featuredLabel}>FEATURED DISH</Text>
              ) : null}

              <Text style={styles.foodName}>{food.item.name}</Text>

              <Text style={styles.price}>
                {formatPrice(food.item.price)}
              </Text>

              {food.item.description ? (
                <Text style={styles.description}>
                  {food.item.description}
                </Text>
              ) : null}
            </View>

            {food.customizations.length > 0 ? (
              <View style={styles.customizationSection}>
                <Text style={styles.sectionTitle}>CUSTOMISE YOUR DISH</Text>

                {food.customizations.map((customization) => (
                  <View
                    key={customization.id}
                    style={styles.customizationCard}
                  >
                    <Text style={styles.customizationName}>
                      {customization.name}
                    </Text>

                    <Text style={styles.customizationDescription}>
                      {customization.isRequired
                        ? "Required selection"
                        : "Optional selection"}
                    </Text>

                    <Text style={styles.customizationDescription}>
                      {customization.selectionType === "single"
                        ? "Choose one option"
                        : `Choose up to ${customization.maxSelections} options`}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {food.extras.length > 0 ? (
              <View style={styles.customizationSection}>
                <Text style={styles.sectionTitle}>ADD EXTRAS (OPTIONAL)</Text>

                {food.extras.map((extra) => {
                  const isSelected = selectedExtras.includes(extra.id);

                  return (
                    <Pressable
                      key={extra.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      onPress={() =>
                        setSelectedExtras((current) =>
                          isSelected
                            ? current.filter((id) => id !== extra.id)
                            : [...current, extra.id],
                        )
                      }
                      style={({ pressed }) => [
                        styles.extraCard,
                        isSelected && styles.extraCardSelected,
                        pressed && styles.buttonPressed,
                      ]}
                    >
                      <View style={styles.extraTextContainer}>
                        <Text style={styles.extraName}>{extra.name}</Text>
                      </View>
                      <View
                        style={[
                          styles.extraCheckbox,
                          isSelected && styles.extraCheckboxSelected,
                        ]}
                      >
                        {isSelected ? (
                          <Text style={styles.extraCheckmark}>✓</Text>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <View style={styles.cartSection}>
              {cartMessage ? (
                <Text style={styles.cartSuccess}>{cartMessage}</Text>
              ) : null}

              {cartError ? (
                <Text style={styles.cartError}>{cartError}</Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={isAddingToCart}
                onPress={handleAddToCart}
                style={({ pressed }) => [
                  styles.addToCartButton,
                  pressed && styles.buttonPressed,
                  isAddingToCart && styles.disabledButton,
                ]}
              >
                <Text style={styles.addToCartButtonText}>
                  {isAddingToCart
                    ? cartItemId
                      ? "SAVING CHANGES..."
                      : "ADDING TO CART..."
                    : cartItemId
                      ? `SAVE CHANGES · ${formatPrice(itemTotal)}`
                      : `ADD TO CART · ${formatPrice(itemTotal)}`}
                </Text>
              </Pressable>
            </View>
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
    marginBottom: 22,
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
  foodImage: {
    width: "100%",
    height: 260,
    borderRadius: 12,
    backgroundColor: "#E9E0D2",
  },
  imagePlaceholder: {
    width: "100%",
    height: 260,
    borderRadius: 12,
    backgroundColor: "#E9E0D2",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderInitial: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 72,
    color: "#929292",
  },
  foodInformation: {
    paddingTop: 25,
    paddingBottom: 28,
  },
  categoryLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.8,
    color: "#929292",
    marginBottom: 10,
  },
  featuredLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.4,
    color: "#929292",
    marginBottom: 8,
  },
  foodName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 32,
    lineHeight: 41,
    color: "#171717",
  },
  price: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 17,
    color: "#171717",
    marginTop: 13,
  },
  description: {
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    lineHeight: 22,
    color: "#777777",
    marginTop: 18,
  },
  customizationSection: {
    borderTopWidth: 1,
    borderTopColor: "#E9E0D2",
    paddingTop: 25,
  },
  sectionTitle: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1.5,
    color: "#171717",
    marginBottom: 18,
  },
  customizationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
  },
  customizationName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 18,
    color: "#171717",
  },
  customizationDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    color: "#929292",
    marginTop: 7,
  },
  extraCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E9E0D2",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  extraCardSelected: {
    borderColor: "#343A31",
    backgroundColor: "#F4F2EC",
  },
  extraTextContainer: {
    flex: 1,
    paddingHorizontal: 6,
  },
  extraName: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    color: "#171717",
  },
  extraCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: "#929292",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 6,
  },
  extraCheckboxSelected: {
    backgroundColor: "#343A31",
    borderColor: "#343A31",
  },
  extraCheckmark: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 14,
    lineHeight: 18,
    color: "#FFFFFF",
  },
  cartSection: {
    marginTop: 28,
  },
  addToCartButton: {
    backgroundColor: "#171717",
    paddingVertical: 18,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  addToCartButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: "#FFFFFF",
  },
  cartSuccess: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#477A55",
    marginBottom: 12,
  },
  cartError: {
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    color: "#B54747",
    marginBottom: 12,
  },
  disabledButton: {
    opacity: 0.5,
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
  buttonPressed: {
    opacity: 0.65,
  },
});
