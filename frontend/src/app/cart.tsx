
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text,View,} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { useAppDispatch, useAppSelector } from "../hooks/redux";
import { setCart } from "../redux/slices/cartSlice";
import { clearCart, getCart, removeCartItem, updateCartItem,} from "../services/cart";
import { resolveImageUrl } from "../services/imageUrl";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import ConfirmationModal from "../components/ConfirmationModal";
import { useNotification } from "../notifications/NotificationProvider";

type PendingCartAction =
  | { type: "remove"; itemId: string | number; itemName: string }
  | { type: "clear" };

const formatPrice = (price: string | number): string => {
  const amount = Number(price);
  return Number.isFinite(amount)
    ? `R ${amount.toFixed(2)}`
    : "Price unavailable";
};

export default function CartScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart.cart);
  const { notifySuccess, notifyError } = useNotification();

  const isActiveRef = useRef(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [processingItemId, setProcessingItemId] = useState<string | number | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pendingCartAction, setPendingCartAction] =
    useState<PendingCartAction | null>(null);
  const [actionError, setActionError] = useState("");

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
        const message =
          "We couldn't load your cart. Please check your connection and try again.";
        setError(message);
        notifyError(message);
      }
    } finally {
      if (isActiveRef.current) {
        setIsLoading(false);
      }
    }
  }, [dispatch, notifyError]);

  useFocusEffect(
    useCallback(() => {
      isActiveRef.current = true;
      void loadCart();

      return () => {
        isActiveRef.current = false;
      };
    }, [loadCart]),
  );

  const handleUpdateQuantity = async (
    itemId: string | number,
    quantity: number,
  ) => {
    if (isUpdating) return;

    try {
      setIsUpdating(true);
      setProcessingItemId(itemId);

      const response = await updateCartItem(itemId, quantity);

      if (isActiveRef.current) {
        dispatch(setCart(response.data));
      }
    } catch {
      notifyError("We couldn't update the quantity. Please try again.");
    } finally {
      setIsUpdating(false);
      setProcessingItemId(null);
    }
  };

  const handleRemoveItem = (itemId: string | number, itemName: string) => {
    setActionError("");
    setPendingCartAction({ type: "remove", itemId, itemName });
  };

  const handleClearCart = () => {
    setActionError("");
    setPendingCartAction({ type: "clear" });
  };

  const confirmRemoveItem = async (itemId: string | number) => {
    if (isUpdating) return;

    try {
      setIsUpdating(true);
      setProcessingItemId(itemId);

      const response = await removeCartItem(itemId);

      if (isActiveRef.current) {
        dispatch(setCart(response.data));
        setPendingCartAction(null);
        notifySuccess("The item was removed from your cart.");
      }
    } catch {
      const message = "We couldn't remove this item. Please try again.";
      setActionError(message);
      notifyError(message);
    } finally {
      setIsUpdating(false);
      setProcessingItemId(null);
    }
  };

  const confirmClearCart = async () => {
    if (isUpdating) return;

    try {
      setIsUpdating(true);

      const response = await clearCart();

      if (isActiveRef.current) {
        dispatch(setCart(response.data));
        setPendingCartAction(null);
        notifySuccess("Your cart has been cleared.");
      }
    } catch {
      const message = "We couldn't clear your cart. Please try again.";
      setActionError(message);
      notifyError(message);
    } finally {
      setIsUpdating(false);
    }
  };

  const confirmPendingCartAction = () => {
    if (pendingCartAction?.type === "remove") {
      void confirmRemoveItem(pendingCartAction.itemId);
    } else if (pendingCartAction?.type === "clear") {
      void confirmClearCart();
    }
  };

  const items = cart?.items ?? [];
  const isEmpty = items.length === 0;
  const openItemForEditing = (itemId: string | number) => {
    const item = items.find((cartItem) => cartItem.id === itemId);

    if (!item) return;

    router.push({
      pathname: "/food/[id]",
      params: {
        id: String(item.menuItemId),
        cartItemId: String(item.id),
      },
    });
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
              <View style={styles.cartActions}>
                <Text style={styles.cartActionsLabel}>
                  {items.length} {items.length === 1 ? "PRODUCT" : "PRODUCTS"}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear shopping cart"
                  disabled={isUpdating}
                  onPress={handleClearCart}
                  style={({ pressed }) => [
                    styles.clearCartButton,
                    pressed && styles.buttonPressed,
                    isUpdating && styles.disabledButton,
                  ]}
                >
                  <Text style={styles.clearCartText}>CLEAR CART</Text>
                </Pressable>
              </View>

              <View style={styles.itemList}>
                {items.map((item) => {
                  const isItemProcessing =
                    isUpdating && processingItemId === item.id;

                  return (
                    <View key={item.id} style={styles.itemCard}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${item.name}`}
                        onPress={() => openItemForEditing(item.id)}
                      >
                        {item.imageUrl ? (
                          <Image
                            source={{ uri: resolveImageUrl(item.imageUrl) ?? item.imageUrl }}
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
                      </Pressable>

                      <View style={styles.itemDetails}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Edit ${item.name}`}
                          onPress={() => openItemForEditing(item.id)}
                        >
                          <Text style={styles.itemName}>{item.name}</Text>
                          <Text style={styles.editItemHint}>
                            TAP TO EDIT EXTRAS
                          </Text>
                        </Pressable>

                        {item.description ? (
                          <Text
                            style={styles.itemDescription}
                            numberOfLines={2}
                          >
                            {item.description}
                          </Text>
                        ) : null}

                        <Text style={styles.itemPrice}>
                          {formatPrice(item.price)}
                        </Text>

                        {item.selectedCustomizations.map((extra) => (
                          <Text
                            key={`${item.id}-${extra.id}`}
                            style={styles.extraItem}
                          >
                            + {extra.name} ({formatPrice(extra.price)})
                          </Text>
                        ))}

                        <View style={styles.itemControls}>
                          <View style={styles.quantityControl}>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Decrease ${item.name} quantity`}
                              disabled={isUpdating || item.quantity <= 1}
                              onPress={() =>
                                void handleUpdateQuantity(
                                  item.id,
                                  item.quantity - 1,
                                )
                              }
                              style={({ pressed }) => [
                                styles.quantityButton,
                                pressed && styles.buttonPressed,
                                (isUpdating || item.quantity <= 1) &&
                                  styles.disabledButton,
                              ]}
                            >
                              <Text style={styles.quantityButtonText}>−</Text>
                            </Pressable>

                            <View style={styles.quantityValueContainer}>
                              {isItemProcessing ? (
                                <ActivityIndicator
                                  size="small"
                                  color="#343A31"
                                />
                              ) : (
                                <Text style={styles.quantityValue}>
                                  {item.quantity}
                                </Text>
                              )}
                            </View>

                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Increase ${item.name} quantity`}
                              disabled={isUpdating || item.quantity >= 99}
                              onPress={() =>
                                void handleUpdateQuantity(
                                  item.id,
                                  item.quantity + 1,
                                )
                              }
                              style={({ pressed }) => [
                                styles.quantityButton,
                                pressed && styles.buttonPressed,
                                (isUpdating || item.quantity >= 99) &&
                                  styles.disabledButton,
                              ]}
                            >
                              <Text style={styles.quantityButtonText}>+</Text>
                            </Pressable>
                          </View>

                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${item.name}`}
                            disabled={isUpdating}
                            onPress={() =>
                              handleRemoveItem(item.id, item.name)
                            }
                            style={({ pressed }) => [
                              styles.removeButton,
                              pressed && styles.buttonPressed,
                              isUpdating && styles.disabledButton,
                            ]}
                          >
                            <Text style={styles.removeButtonText}>REMOVE</Text>
                          </Pressable>
                        </View>
                      </View>

                      <View style={styles.itemTotalContainer}>
                        <Text style={styles.itemTotalLabel}>TOTAL</Text>
                        <Text style={styles.itemTotal}>
                          {formatPrice(item.lineTotal)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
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
                disabled={isUpdating}
                onPress={() => router.push("/checkout")}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                  isUpdating && styles.disabledButton,
                ]}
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

      <ConfirmationModal
        visible={pendingCartAction !== null}
        title={
          pendingCartAction?.type === "clear"
            ? "Clear shopping cart?"
            : "Remove item?"
        }
        message={
          pendingCartAction?.type === "clear"
            ? "Are you sure you want to remove all items from your cart?"
            : pendingCartAction?.type === "remove"
              ? `Are you sure you want to remove ${pendingCartAction.itemName} from your cart?`
              : ""
        }
        confirmLabel={
          pendingCartAction?.type === "clear" ? "CLEAR CART" : "REMOVE ITEM"
        }
        destructive
        isLoading={isUpdating}
        errorMessage={actionError}
        onCancel={() => {
          setPendingCartAction(null);
          setActionError("");
        }}
        onConfirm={confirmPendingCartAction}
      />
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
  cartActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  cartActionsLabel: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1.2,
    color: "#929292",
  },
  clearCartButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  clearCartText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
    color: "#9B4A42",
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
    minHeight: 140,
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
  editItemHint: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 0.8,
    color: "#77766D",
    marginTop: 4,
  },
  itemDescription: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 14,
    color: "#929292",
    marginTop: 5,
  },
  itemPrice: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#343A31",
    marginTop: 7,
  },
  extraItem: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#77766D",
    marginTop: 5,
  },
  itemControls: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12,
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E0D8",
    borderRadius: 3,
    overflow: "hidden",
  },
  quantityButton: {
    width: 27,
    height: 27,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FAF9F6",
  },
  quantityButtonText: {
    fontFamily: "Montserrat-Medium",
    fontSize: 16,
    color: "#343A31",
  },
  quantityValueContainer: {
    width: 30,
    height: 27,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityValue: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    color: "#171717",
  },
  removeButton: {
    paddingVertical: 7,
    paddingHorizontal: 4,
  },
  removeButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 7,
    letterSpacing: 0.8,
    color: "#9B4A42",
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
  disabledButton: {
    opacity: 0.4,
  },
});
