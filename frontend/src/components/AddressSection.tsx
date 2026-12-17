
import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { ActivityIndicator, Pressable, StyleSheet, Text, View,} from "react-native";
import { getCustomerAddresses, type CustomerAddress,} from "../services/address";

export default function AddressSection() {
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

  const formatAddress = (address: CustomerAddress) =>
    [
      address.street_address,
      address.suburb,
      address.city,
      address.province,
      address.postal_code,
      address.country,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Delivery Addresses</Text>
          <Text style={styles.sectionSubtitle}>
            Your saved delivery locations.
          </Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="small" color="#171717" />
          <Text style={styles.stateText}>Loading your addresses...</Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{errorMessage}</Text>
          <Pressable onPress={() => void loadAddresses()}>
            <Text style={styles.retryText}>TRY AGAIN</Text>
          </Pressable>
        </View>
      ) : addresses.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No saved addresses</Text>
          <Text style={styles.emptyText}>
            Your saved delivery addresses will appear here.
          </Text>
        </View>
      ) : (
        <View style={styles.addressList}>
          {addresses.map((address) => (
            <View key={address.id} style={styles.addressCard}>
              <View style={styles.addressHeader}>
                <Text style={styles.addressLabel}>{address.label}</Text>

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

              <Text style={styles.contactText}>
                {address.contact_number}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 36,
  },
  sectionHeader: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 20,
  },
  sectionSubtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    marginTop: 6,
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 28,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E4DD",
  },
  stateText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 10,
  },
  retryText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 14,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E4DD",
    padding: 24,
    alignItems: "center",
  },
  emptyTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 17,
  },
  emptyText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },
  addressList: {
    gap: 12,
  },
  addressCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E4DD",
    padding: 18,
  },
  addressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  addressLabel: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  defaultBadge: {
    backgroundColor: "#E9E0D2",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  defaultBadgeText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
  },
  recipientName: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 13,
    marginBottom: 6,
  },
  addressText: {
    color: "#666666",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    lineHeight: 20,
  },
  contactText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    marginTop: 10,
  },
});