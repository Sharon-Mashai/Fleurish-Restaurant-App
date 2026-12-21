
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { AxiosError } from "axios";
import * as ImagePicker from "expo-image-picker";
import {
  createRestaurantDetails,
  getRestaurantDetails,
  RestaurantDetailsInput,
  updateRestaurantDetails,
} from "../../services/restaurant";
import { uploadImage } from "../../services/images";
import { resolveImageUrl } from "../../services/imageUrl";
import { useNotification } from "../../notifications/NotificationProvider";
import PopupFormModal from "../../components/PopupFormModal";

type FormState = {
  name: string;
  description: string;
  contactEmail: string;
  contactNumber: string;
  streetAddress: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  latitude: string;
  longitude: string;
  logoUrl: string;
  coverImageUrl: string;
  openingHours: string;
  deliveryFee: string;
  minimumOrderAmount: string;
  isActive: boolean;
};

const initialForm: FormState = {
  name: "",
  description: "",
  contactEmail: "",
  contactNumber: "",
  streetAddress: "",
  suburb: "",
  city: "",
  province: "",
  postalCode: "",
  country: "South Africa",
  latitude: "",
  longitude: "",
  logoUrl: "",
  coverImageUrl: "",
  openingHours: "{}",
  deliveryFee: "0",
  minimumOrderAmount: "0",
  isActive: true,
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{ message?: string }>;

  return axiosError.response?.data?.message || fallback;
};

export default function RestaurantManagementScreen() {
  const router = useRouter();
  const { notifySuccess, notifyError } = useNotification();

  const [form, setForm] = useState<FormState>(initialForm);
  const [restaurantExists, setRestaurantExists] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (success) notifySuccess(success);
  }, [notifySuccess, success]);

  useEffect(() => {
    if (error) notifyError(error);
  }, [error, notifyError]);
  const [selectedLogo, setSelectedLogo] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [selectedCover, setSelectedCover] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  useEffect(() => {
    let isActive = true;

    const fetchRestaurant = async () => {
      try {
        const response = await getRestaurantDetails();

        if (!isActive) return;

        const restaurant = response.data.restaurant;

        setRestaurantExists(true);
        setForm({
          name: restaurant.name || "",
          description: restaurant.description || "",
          contactEmail: restaurant.contactEmail || "",
          contactNumber: restaurant.contactNumber || "",
          streetAddress: restaurant.streetAddress || "",
          suburb: restaurant.suburb || "",
          city: restaurant.city || "",
          province: restaurant.province || "",
          postalCode: restaurant.postalCode || "",
          country: restaurant.country || "South Africa",
          latitude: restaurant.latitude?.toString() || "",
          longitude: restaurant.longitude?.toString() || "",
          logoUrl: restaurant.logoUrl || "",
          coverImageUrl: restaurant.coverImageUrl || "",
          openingHours: JSON.stringify(
            restaurant.openingHours || {},
            null,
            2,
          ),
          deliveryFee: restaurant.deliveryFee || "0",
          minimumOrderAmount: restaurant.minimumOrderAmount || "0",
          isActive: restaurant.isActive,
        });
      } catch (err) {
        if (!isActive) return;

        const axiosError = err as AxiosError;

        if (axiosError.response?.status === 404) {
          setRestaurantExists(false);
          setForm(initialForm);
        } else {
          setError(
            getErrorMessage(
              err,
              "Unable to load restaurant details. Please try again.",
            ),
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void fetchRestaurant();

    return () => {
      isActive = false;
    };
  }, []);

  const updateField = <K extends keyof FormState>(
    field: K,
    value: FormState[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
    setError("");
    setSuccess("");
  };

  const pickImage = async (type: "logo" | "cover") => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: type === "logo" ? [1, 1] : [16, 9],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      if (type === "logo") {
        setSelectedLogo(result.assets[0]);
      } else {
        setSelectedCover(result.assets[0]);
      }

      setError("");
      setSuccess("");
    } catch {
      setError("Unable to select the image. Please try again.");
    }
  };

  const renderImageUpload = (
    label: string,
    selectedImage: ImagePicker.ImagePickerAsset | null,
    existingImageUrl: string,
    onPick: () => void,
    aspectRatio: number,
  ) => {
    const imageUri =
      selectedImage?.uri ||
      resolveImageUrl(existingImageUrl);

    return (
      <View style={styles.imageUploadField}>
        <Text style={styles.label}>{label}</Text>

        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={[
              styles.imagePreview,
              { aspectRatio },
            ]}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.imagePlaceholder,
              { aspectRatio },
            ]}
          >
            <Text style={styles.imagePlaceholderText}>
              No image selected
            </Text>
          </View>
        )}

        <Pressable
          style={styles.imageButton}
          onPress={onPick}
        >
          <Text style={styles.imageButtonText}>
            {selectedImage || existingImageUrl
              ? "CHANGE IMAGE"
              : "CHOOSE IMAGE"}
          </Text>
        </Pressable>

        {selectedImage ? (
          <Text style={styles.selectedImageText}>
            New image selected. Save your changes to upload it.
          </Text>
        ) : null}
      </View>
    );
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Restaurant name is required.");
      return;
    }

    const email = form.contactEmail.trim();

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid contact email.");
      return;
    }

    const amountPattern = /^\d{1,8}(\.\d{1,2})?$/;

    if (
      !amountPattern.test(form.deliveryFee) ||
      !amountPattern.test(form.minimumOrderAmount)
    ) {
      setError(
        "Delivery fee and minimum order amount must be valid non-negative amounts.",
      );
      return;
    }

    const parseCoordinate = (value: string) => {
      if (!value.trim()) return null;

      const number = Number(value);
      return Number.isFinite(number) ? number : NaN;
    };

    const latitude = parseCoordinate(form.latitude);
    const longitude = parseCoordinate(form.longitude);

    if (
      Number.isNaN(latitude) ||
      Number.isNaN(longitude) ||
      (latitude !== null && (latitude < -90 || latitude > 90)) ||
      (longitude !== null && (longitude < -180 || longitude > 180))
    ) {
      setError("Please enter valid latitude and longitude values.");
      return;
    }

    let openingHours: Record<string, unknown>;

    try {
      const parsed = JSON.parse(form.openingHours || "{}");

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        throw new Error("Opening hours must be a JSON object.");
      }

      openingHours = parsed;
    } catch {
      setError("Opening hours must contain valid JSON in object format.");
      return;
    }

    setSaving(true);

    try {
      let logoImageId: number | undefined;
      let coverImageId: number | undefined;

      if (selectedLogo) {
        const response = await uploadImage({
          uri: selectedLogo.uri,
          fileName: selectedLogo.fileName ?? null,
          mimeType: selectedLogo.mimeType ?? null,
        });

        logoImageId = response.data.image.id;
      }

      if (selectedCover) {
        const response = await uploadImage({
          uri: selectedCover.uri,
          fileName: selectedCover.fileName ?? null,
          mimeType: selectedCover.mimeType ?? null,
        });

        coverImageId = response.data.image.id;
      }

      const data: RestaurantDetailsInput = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        contactEmail: email || null,
        contactNumber: form.contactNumber.trim() || null,
        streetAddress: form.streetAddress.trim() || null,
        suburb: form.suburb.trim() || null,
        city: form.city.trim() || null,
        province: form.province.trim() || null,
        postalCode: form.postalCode.trim() || null,
        country: form.country.trim() || "South Africa",
        latitude,
        longitude,
        logoUrl: form.logoUrl.trim() || null,
        coverImageUrl: form.coverImageUrl.trim() || null,
        openingHours,
        deliveryFee: form.deliveryFee,
        minimumOrderAmount: form.minimumOrderAmount,
        isActive: form.isActive,
        ...(logoImageId !== undefined ? { logoImageId } : {}),
        ...(coverImageId !== undefined ? { coverImageId } : {}),
      };

      const response = restaurantExists
        ? await updateRestaurantDetails(data)
        : await createRestaurantDetails(data);

      const restaurant = response.data.restaurant;

      setRestaurantExists(true);
      setForm((current) => ({
        ...current,
        logoUrl: restaurant.logoUrl || "",
        coverImageUrl: restaurant.coverImageUrl || "",
      }));
      setSelectedLogo(null);
      setSelectedCover(null);

      setSuccess(
        restaurantExists
          ? "Restaurant details updated successfully."
          : "Restaurant profile created successfully.",
      );
      setIsFormOpen(false);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to save restaurant details. Please try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const renderField = (
    label: string,
    field: keyof FormState,
    options?: {
      multiline?: boolean;
      keyboardType?:
        | "default"
        | "email-address"
        | "phone-pad"
        | "decimal-pad"
        | "url";
      placeholder?: string;
    },
  ) => (
    <View style={styles.field} key={field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          options?.multiline && styles.multilineInput,
        ]}
        value={form[field] as string}
        onChangeText={(value) => updateField(field, value)}
        placeholder={options?.placeholder || label}
        placeholderTextColor="#AAA59C"
        keyboardType={options?.keyboardType || "default"}
        autoCapitalize={
          field === "contactEmail" ? "none" : "sentences"
        }
        multiline={options?.multiline}
        textAlignVertical={options?.multiline ? "top" : "center"}
      />
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#171717" />
        <Text style={styles.loadingText}>
          Loading restaurant details...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.replace("/admin")}>
          <Text style={styles.backText}>BACK TO DASHBOARD</Text>
        </Pressable>

        <Text style={styles.eyebrow}>FLEURISH MANAGEMENT</Text>
        <Text style={styles.heading}>Restaurant</Text>
        <Text style={styles.subtitle}>
          {restaurantExists
            ? "Manage your restaurant profile and details."
            : "Set up your restaurant profile."}
        </Text>
      </View>

      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Text style={styles.statusTitle}>
            {restaurantExists
              ? form.name || "Restaurant profile"
              : "Profile setup"}
          </Text>
          {restaurantExists ? (
            <Text
              style={[
                styles.statusBadge,
                form.isActive ? styles.activeBadge : styles.inactiveBadge,
              ]}
            >
              {form.isActive ? "ACTIVE" : "INACTIVE"}
            </Text>
          ) : null}
        </View>

        <Text style={styles.statusDescription}>
          {restaurantExists
            ? [form.city, form.province].filter(Boolean).join(", ") ||
              "Manage your restaurant details and settings."
            : "Create a restaurant profile to manage your public details and settings."}
        </Text>
      </View>

      {error ? (
        <View style={styles.messageCard}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {success ? (
        <View style={styles.successCard}>
          <Text style={styles.successText}>{success}</Text>
        </View>
      ) : null}

      <Pressable
        style={styles.saveButton}
        onPress={() => {
          setError("");
          setSuccess("");
          setIsFormOpen(true);
        }}
      >
        <Text style={styles.saveButtonText}>
          {restaurantExists
            ? "EDIT RESTAURANT DETAILS"
            : "CREATE RESTAURANT PROFILE"}
        </Text>
      </Pressable>

      <PopupFormModal
        visible={isFormOpen}
        title={
          restaurantExists
            ? "Edit restaurant details"
            : "Create restaurant profile"
        }
        closeDisabled={saving}
        onClose={() => setIsFormOpen(false)}
      >
        {error ? (
          <View style={styles.messageCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <Text style={styles.statusTitle}>Restaurant status</Text>
            <Text
              style={[
                styles.statusBadge,
                form.isActive ? styles.activeBadge : styles.inactiveBadge,
              ]}
            >
              {form.isActive ? "ACTIVE" : "INACTIVE"}
            </Text>
          </View>

          <Text style={styles.statusDescription}>
            {form.isActive
              ? "Your restaurant is marked as active."
              : "Your restaurant is currently marked as inactive."}
          </Text>

          <Switch
            value={form.isActive}
            onValueChange={(value) => updateField("isActive", value)}
            trackColor={{ false: "#D8D4CC", true: "#B9AA91" }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic information</Text>
          <Text style={styles.sectionSubtitle}>
            {"Your restaurant's public identity."}
          </Text>

          {renderField("Restaurant name *", "name")}
          {renderField("Description", "description", {
            multiline: true,
            placeholder: "Describe your restaurant",
          })}

          {renderImageUpload(
            "Restaurant logo",
            selectedLogo,
            form.logoUrl,
            () => void pickImage("logo"),
            1,
          )}

          {renderField("Logo image URL", "logoUrl", {
            keyboardType: "url",
          })}

          {renderImageUpload(
            "Restaurant cover image",
            selectedCover,
            form.coverImageUrl,
            () => void pickImage("cover"),
            16 / 9,
          )}

          {renderField("Cover image URL", "coverImageUrl", {
            keyboardType: "url",
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact information</Text>
          <Text style={styles.sectionSubtitle}>
            How customers can reach your restaurant.
          </Text>

          {renderField("Contact email", "contactEmail", {
            keyboardType: "email-address",
          })}
          {renderField("Contact number", "contactNumber", {
            keyboardType: "phone-pad",
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Restaurant address</Text>
          <Text style={styles.sectionSubtitle}>
            {"Your restaurant's physical location."}
          </Text>

          {renderField("Street address", "streetAddress")}
          {renderField("Suburb", "suburb")}
          {renderField("City", "city")}
          {renderField("Province", "province")}
          {renderField("Postal code", "postalCode")}
          {renderField("Country", "country")}
          {renderField("Latitude", "latitude", {
            keyboardType: "decimal-pad",
          })}
          {renderField("Longitude", "longitude", {
            keyboardType: "decimal-pad",
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery and pricing</Text>
          <Text style={styles.sectionSubtitle}>
            Set your delivery fee and minimum order value.
          </Text>

          {renderField("Delivery fee (R)", "deliveryFee", {
            keyboardType: "decimal-pad",
          })}
          {renderField("Minimum order amount (R)", "minimumOrderAmount", {
            keyboardType: "decimal-pad",
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Opening hours</Text>
          <Text style={styles.sectionSubtitle}>
            Enter opening hours as a JSON object.
          </Text>

          {renderField("Opening hours (JSON)", "openingHours", {
            multiline: true,
            placeholder: '{"monday": "09:00 - 18:00"}',
          })}
        </View>

        <Pressable
          style={[styles.saveButton, saving && styles.disabledButton]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>
              {restaurantExists ? "SAVE CHANGES" : "CREATE RESTAURANT PROFILE"}
            </Text>
          )}
        </Pressable>
      </PopupFormModal>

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
    paddingTop: 45,
    paddingBottom: 48,
    maxWidth: 900,
    width: "100%",
    alignSelf: "center",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FAF9F6",
    padding: 28,
  },
  loadingText: {
    marginTop: 14,
    color: "#777777",
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
  },
  header: {
    marginBottom: 26,
  },
  backText: {
    color: "#777777",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
    marginBottom: 28,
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
  statusCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginBottom: 22,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusTitle: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 12,
  },
  statusBadge: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  activeBadge: {
    color: "#54775B",
  },
  inactiveBadge: {
    color: "#929292",
  },
  statusDescription: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginTop: 9,
    marginBottom: 12,
  },
  messageCard: {
    backgroundColor: "#F7E9E6",
    borderRadius: 9,
    padding: 14,
    marginBottom: 18,
  },
  errorText: {
    color: "#9C4038",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    lineHeight: 18,
  },
  successCard: {
    backgroundColor: "#E9EFE8",
    borderRadius: 9,
    padding: 14,
    marginBottom: 18,
  },
  successText: {
    color: "#47634A",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    lineHeight: 18,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 21,
    marginBottom: 6,
  },
  sectionSubtitle: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginBottom: 17,
  },
  field: {
    marginBottom: 15,
  },
  label: {
    color: "#55514B",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: "#171717",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
    minHeight: 46,
  },
  multilineInput: {
    minHeight: 105,
    paddingTop: 14,
  },
  imageUploadField: {
    marginBottom: 20,
  },
  imagePreview: {
    width: "100%",
    borderRadius: 9,
    backgroundColor: "#E9E0D2",
  },
  imagePlaceholder: {
    width: "100%",
    borderRadius: 9,
    backgroundColor: "#F0EDE7",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    justifyContent: "center",
    alignItems: "center",
  },
  imagePlaceholderText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
  },
  imageButton: {
    alignSelf: "flex-start",
    backgroundColor: "#171717",
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 7,
    marginTop: 11,
  },
  imageButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 0.8,
  },
  selectedImageText: {
    color: "#54775B",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    marginTop: 8,
  },
  saveButton: {
    backgroundColor: "#171717",
    borderRadius: 9,
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 53,
    marginTop: 4,
  },
  disabledButton: {
    opacity: 0.65,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  footerText: {
    color: "#B0AAA0",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1.5,
    textAlign: "center",
    marginTop: 30,
  },
});

