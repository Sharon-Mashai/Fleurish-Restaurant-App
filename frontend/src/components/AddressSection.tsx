import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  createCustomerAddress,
  getCustomerAddresses,
  updateCustomerAddress,
  setDefaultCustomerAddress,
  deleteCustomerAddress,
  type AddressLabel,
  type CustomerAddress,
} from "../services/address";

const initialForm = {
  label: "Home" as AddressLabel,
  recipientName: "",
  contactNumber: "",
  streetAddress: "",
  suburb: "",
  city: "",
  province: "",
  postalCode: "",
};

type AddressFormErrors = Partial<Record<keyof typeof initialForm, string>>;

export default function AddressSection() {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState<number | null>(null);
  const [deletingAddressId, setDeletingAddressId] = useState<number | null>(
    null,
  );
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<number | null>(
    null,
  );
  const [deleteErrorMessage, setDeleteErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<AddressFormErrors>({});

  const loadAddresses = async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await getCustomerAddresses();
      setAddresses(response.data);
    } catch (error: unknown) {
      const message =
        isAxiosError(error) && typeof error.response?.data?.message === "string"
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

  const updateField = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [field]: "",
    }));
  };

  const openAddForm = () => {
    setForm(initialForm);
    setFieldErrors({});
    setEditingAddressId(null);
    setShowForm(true);
  };

  const openEditForm = (address: CustomerAddress) => {
    setForm({
      label: address.label,
      recipientName: address.recipient_name,
      contactNumber: address.contact_number,
      streetAddress: address.street_address,
      suburb: address.suburb,
      city: address.city,
      province: address.province,
      postalCode: address.postal_code ?? "",
    });

    setFieldErrors({});
    setEditingAddressId(address.id);
    setShowForm(true);
  };

  const closeForm = () => {
    setForm(initialForm);
    setFieldErrors({});
    setEditingAddressId(null);
    setShowForm(false);
  };

  const handleSaveAddress = async () => {
    const errors: AddressFormErrors = {};

    if (!form.recipientName.trim()) {
      errors.recipientName = "Recipient name is required.";
    }

    if (!form.contactNumber.trim()) {
      errors.contactNumber = "Contact number is required.";
    }

    if (!form.streetAddress.trim()) {
      errors.streetAddress = "Street address is required.";
    }

    if (!form.suburb.trim()) {
      errors.suburb = "Suburb is required.";
    }

    if (!form.city.trim()) {
      errors.city = "City is required.";
    }

    if (!form.province.trim()) {
      errors.province = "Province is required.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        label: form.label,
        recipientName: form.recipientName.trim(),
        contactNumber: form.contactNumber.trim(),
        streetAddress: form.streetAddress.trim(),
        suburb: form.suburb.trim(),
        city: form.city.trim(),
        province: form.province.trim(),
        postalCode: form.postalCode.trim() || null,
      };

      const isEditing = editingAddressId !== null;

      if (editingAddressId !== null) {
        await updateCustomerAddress(editingAddressId, payload);
      } else {
        await createCustomerAddress(payload);
      }

      const response = await getCustomerAddresses();
      setAddresses(response.data);
      setErrorMessage("");
      closeForm();

      Alert.alert(
        isEditing ? "Address updated" : "Address saved",
        isEditing
          ? "Your delivery address has been updated."
          : "Your delivery address has been added.",
      );
    } catch (error: unknown) {
      const message =
        isAxiosError(error) && typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "We couldn't save your address. Please try again.";

      Alert.alert(
        editingAddressId !== null ? "Update failed" : "Unable to save address",
        message,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefault = async (addressId: number) => {
    setSettingDefaultId(addressId);

    try {
      await setDefaultCustomerAddress(addressId);

      const response = await getCustomerAddresses();
      setAddresses(response.data);

      Alert.alert(
        "Default address updated",
        "Your default delivery address has been changed.",
      );
    } catch (error: unknown) {
      const message =
        isAxiosError(error) && typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "We couldn't update your default address. Please try again.";

      Alert.alert("Unable to update address", message);
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleDeleteAddress = (address: CustomerAddress) => {
    setDeleteErrorMessage("");
    setConfirmingDeleteId(address.id);
  };

  const confirmDeleteAddress = async (address: CustomerAddress) => {
    setDeletingAddressId(address.id);
    setDeleteErrorMessage("");

    try {
      await deleteCustomerAddress(address.id);

      const response = await getCustomerAddresses();
      setAddresses(response.data);

      if (editingAddressId === address.id) {
        closeForm();
      }

      setConfirmingDeleteId(null);
    } catch (error: unknown) {
      const message =
        isAxiosError(error) && typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "We couldn't delete your address. Please try again.";

      setDeleteErrorMessage(message);
    } finally {
      setDeletingAddressId(null);
    }
  };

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

  const renderInput = (
    label: string,
    field: keyof typeof initialForm,
    placeholder: string,
    keyboardType: "default" | "phone-pad" = "default",
    required = false,
  ) => (
    <View style={styles.field}>
      <View style={styles.inputLabelRow}>
        <Text style={styles.label}>{label}</Text>
        {required && <Text style={styles.requiredMark}>*</Text>}
      </View>

      <TextInput
        style={[styles.input, fieldErrors[field] ? styles.inputError : null]}
        value={form[field]}
        onChangeText={(value) => updateField(field, value)}
        placeholder={placeholder}
        placeholderTextColor="#929292"
        keyboardType={keyboardType}
        autoCapitalize="words"
      />

      {fieldErrors[field] ? (
        <Text style={styles.fieldErrorText}>{fieldErrors[field]}</Text>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Delivery Addresses</Text>
          <Text style={styles.sectionSubtitle}>
            Your saved delivery locations.
          </Text>
        </View>

        <Pressable
          style={styles.addButton}
          onPress={() => {
            if (showForm) {
              closeForm();
            } else {
              openAddForm();
            }
          }}
        >
          <Text style={styles.addButtonText}>
            {showForm ? "CANCEL" : "+ ADD"}
          </Text>
        </Pressable>
      </View>

      {showForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {editingAddressId !== null
              ? "Edit Delivery Address"
              : "New Delivery Address"}
          </Text>

          <Text style={styles.formSubtitle}>
            Enter the details for your delivery location.
          </Text>

          <Text style={styles.label}>ADDRESS LABEL</Text>

          <View style={styles.labelOptions}>
            {(["Home", "Work", "Other"] as AddressLabel[]).map((label) => (
              <Pressable
                key={label}
                style={[
                  styles.labelOption,
                  form.label === label && styles.selectedLabelOption,
                ]}
                onPress={() => updateField("label", label)}
              >
                <Text
                  style={[
                    styles.labelOptionText,
                    form.label === label && styles.selectedLabelOptionText,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {renderInput(
            "RECIPIENT NAME",
            "recipientName",
            "Full name",
            "default",
            true,
          )}
          {renderInput(
            "CONTACT NUMBER",
            "contactNumber",
            "Phone number",
            "phone-pad",
            true,
          )}
          {renderInput(
            "STREET ADDRESS",
            "streetAddress",
            "House number and street",
            "default",
            true,
          )}
          {renderInput("SUBURB", "suburb", "Suburb", "default", true)}
          {renderInput("CITY", "city", "City", "default", true)}
          {renderInput("PROVINCE", "province", "Province", "default", true)}
          {renderInput("POSTAL CODE (OPTIONAL)", "postalCode", "Postal code")}

          <Pressable
            style={[styles.saveButton, isSaving && styles.disabledButton]}
            disabled={isSaving}
            onPress={() => void handleSaveAddress()}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                {editingAddressId !== null ? "Update Address" : "Save Address"}
              </Text>
            )}
          </Pressable>
        </View>
      )}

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

              <Text style={styles.recipientName}>{address.recipient_name}</Text>

              <Text style={styles.addressText}>{formatAddress(address)}</Text>

              <Text style={styles.contactText}>{address.contact_number}</Text>

              <Pressable
                style={styles.editButton}
                onPress={() => openEditForm(address)}
              >
                <Text style={styles.editButtonText}>EDIT ADDRESS</Text>
              </Pressable>

              {!address.is_default && (
                <Pressable
                  style={styles.editButton}
                  disabled={
                    settingDefaultId !== null || deletingAddressId !== null
                  }
                  onPress={() => void handleSetDefault(address.id)}
                >
                  {settingDefaultId === address.id ? (
                    <ActivityIndicator size="small" color="#171717" />
                  ) : (
                    <Text style={styles.editButtonText}>SET AS DEFAULT</Text>
                  )}
                </Pressable>
              )}

              {confirmingDeleteId === address.id ? (
                <View style={styles.deleteConfirmation}>
                  <Text style={styles.deleteConfirmationText}>
                    Are you sure you want to delete this address?
                  </Text>

                  {deleteErrorMessage ? (
                    <Text style={styles.deleteErrorText}>
                      {deleteErrorMessage}
                    </Text>
                  ) : null}

                  <View style={styles.deleteConfirmationActions}>
                    <Pressable
                      style={styles.cancelDeleteButton}
                      disabled={deletingAddressId !== null}
                      onPress={() => {
                        setConfirmingDeleteId(null);
                        setDeleteErrorMessage("");
                      }}
                    >
                      <Text style={styles.cancelDeleteText}>CANCEL</Text>
                    </Pressable>

                    <Pressable
                      style={styles.confirmDeleteButton}
                      disabled={deletingAddressId !== null}
                      onPress={() => void confirmDeleteAddress(address)}
                    >
                      {deletingAddressId === address.id ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.confirmDeleteText}>DELETE</Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  style={styles.deleteButton}
                  disabled={
                    deletingAddressId !== null || settingDefaultId !== null
                  }
                  onPress={() => handleDeleteAddress(address)}
                >
                  <Text style={styles.deleteButtonText}>DELETE ADDRESS</Text>
                </Pressable>
              )}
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  sectionHeading: {
    flex: 1,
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
  addButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#171717",
    borderRadius: 6,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E4DD",
    padding: 18,
    marginBottom: 18,
    gap: 16,
  },
  formTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 19,
  },
  formSubtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    lineHeight: 18,
    marginTop: -10,
  },
  label: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  inputLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  requiredMark: {
    color: "#C0392B",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  labelOptions: {
    flexDirection: "row",
    gap: 8,
  },
  labelOption: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderColor: "#DDD8D0",
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedLabelOption: {
    backgroundColor: "#171717",
    borderColor: "#171717",
  },
  labelOptionText: {
    color: "#666666",
    fontFamily: "Montserrat-Medium",
    fontSize: 11,
  },
  selectedLabelOptionText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
  },
  field: {
    gap: 8,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#DDD8D0",
    borderRadius: 8,
    paddingHorizontal: 14,
    color: "#171717",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    backgroundColor: "#FFFFFF",
  },
  inputError: {
    borderColor: "#C0392B",
  },
  fieldErrorText: {
    color: "#C0392B",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginTop: -2,
  },
  saveButton: {
    minHeight: 50,
    backgroundColor: "#171717",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  disabledButton: {
    opacity: 0.6,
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
  editButton: {
    alignSelf: "flex-start",
    marginTop: 16,
    paddingVertical: 8,
  },
  editButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  deleteButton: {
    alignSelf: "flex-start",
    marginTop: 8,
    paddingVertical: 8,
  },
  deleteButtonText: {
    color: "#C0392B",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  deleteConfirmation: {
    marginTop: 12,
    padding: 12,
    backgroundColor: "#F8F5F0",
    borderRadius: 8,
    gap: 12,
  },
  deleteConfirmationText: {
    color: "#171717",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
  },
  deleteErrorText: {
    color: "#C0392B",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
  },
  deleteConfirmationActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cancelDeleteButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  cancelDeleteText: {
    color: "#666666",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  confirmDeleteButton: {
    minWidth: 90,
    minHeight: 36,
    paddingHorizontal: 14,
    backgroundColor: "#C0392B",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmDeleteText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
});
