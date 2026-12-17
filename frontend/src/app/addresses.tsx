
import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View,} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { getCustomerAddresses, type CustomerAddress,} from "../services/address";

export default function AddressesScreen() {
  const router = useRouter();

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadAddresses = async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await getCustomerAddresses();
      setAddresses(response.data);
    } catch (error: unknown) {
      const message =
        isAxiosError(error) &&
        typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "We couldn't load your saved addresses. Please try again.";

      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    const fetchAddresses = async () => {
      try {
        const response = await getCustomerAddresses();

        if (isActive) {
          setAddresses(response.data);
        }
      } catch (error: unknown) {
        if (!isActive) return;

        const message =
          isAxiosError(error) &&
          typeof error.response?.data?.message === "string"
            ? error.response.data.message
            : "We couldn't load your saved addresses. Please try again.";

        setErrorMessage(message);
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void fetchAddresses();

    return () => {
      isActive = false;
    };
  }, []);

  const formatAddress = (address: CustomerAddress) => {
    return [
      address.street_address,
      address.suburb,
      address.city,
      address.province,
      address.postal_code,
      address.country,
    ]
      .filter(Boolean)
      .join(", ");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandHeader}>
          <Text style={styles.brand}>FLEURISH</Text>
          <Text style={styles.brandCaption}>YOUR PERSONAL SPACE</Text>
        </View>

        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>{"<"} BACK</Text>
        </Pressable>

        <View style={styles.headingSection}>
          <Text style={styles.eyebrow}>DELIVERY DETAILS</Text>
          <Text style={styles.heading}>Saved Addresses</Text>
          <Text style={styles.subtitle}>
            Manage the addresses where you receive your orders.
          </Text>
        </View>

        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#171717" />
            <Text style={styles.loadingText}>
              Loading your addresses...
            </Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Addresses unavailable</Text>
            <Text style={styles.emptyDescription}>{errorMessage}</Text>
            <Pressable
              style={styles.primaryButton}
              onPress={() => void loadAddresses()}
            >
              <Text style={styles.primaryButtonText}>Try Again</Text>
            </Pressable>
          </View>
        ) : addresses.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No saved addresses</Text>
            <Text style={styles.emptyDescription}>
              Your saved delivery addresses will appear here.
            </Text>
          </View>
        ) : (
          <View style={styles.addressList}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Addresses</Text>
              <Text style={styles.addressCount}>
                {addresses.length} SAVED
              </Text>
            </View>

            {addresses.map((address) => (
              <View key={address.id} style={styles.addressCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.addressLabel}>
                    {address.label.toUpperCase()}
                  </Text>

                  {address.is_default && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultBadgeText}>DEFAULT</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.recipientName}>
                  {address.recipient_name}
                </Text>

                <Text style={styles.addressText}>
                  {formatAddress(address)}
                </Text>

                <Text style={styles.contactNumber}>
                  {address.contact_number}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  content: {
    width: "100%",
    maxWidth: 650,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 48,
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: 36,
  },
  brand: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 25,
    letterSpacing: 4,
  },
  brandCaption: {
    color: "#929292",
    fontFamily: "Montserrat-Medium",
    fontSize: 9,
    letterSpacing: 2,
    marginTop: 5,
  },
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    marginBottom: 24,
  },
  backText: {
    color: "#666666",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  headingSection: {
    marginBottom: 32,
  },
  eyebrow: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 8,
  },
  heading: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 34,
  },
  subtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 13,
    marginTop: 7,
    lineHeight: 21,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 14,
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 13,
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: "#E9E0D2",
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  emptyTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 22,
    textAlign: "center",
  },
  emptyDescription: {
    color: "#666666",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 10,
  },
  primaryButton: {
    minHeight: 48,
    minWidth: 140,
    paddingHorizontal: 20,
    backgroundColor: "#171717",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  addressList: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 20,
  },
  addressCount: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  addressCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E0D8",
    borderRadius: 12,
    padding: 20,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  addressLabel: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1.2,
  },
  defaultBadge: {
    backgroundColor: "#E9E0D2",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  defaultBadgeText: {
    color: "#343A31",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
  },
  recipientName: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 14,
    marginBottom: 8,
  },
  addressText: {
    color: "#666666",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    lineHeight: 21,
  },
  contactNumber: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    marginTop: 12,
  },
});
