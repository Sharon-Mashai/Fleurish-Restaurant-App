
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
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { AxiosError } from "axios";
import {
  Category,
  getCategories,
} from "../../services/categories";
import {
  MenuItem,
  MenuItemInput,
  createMenuItem,
  deleteMenuItem,
  getMenuItems,
  updateMenuItem,
} from "../../services/menuItems";
import { uploadImage } from "../../services/images";
import { resolveImageUrl } from "../../services/imageUrl";

type FormState = {
  categoryId: string;
  name: string;
  description: string;
  price: string;
  displayOrder: string;
  isAvailable: boolean;
  isFeatured: boolean;
};

const initialForm: FormState = {
  categoryId: "",
  name: "",
  description: "",
  price: "",
  displayOrder: "0",
  isAvailable: true,
  isFeatured: false,
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{ message?: string }>;
  return axiosError.response?.data?.message || fallback;
};

export default function MenuItemManagementScreen() {
  const router = useRouter();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);
  const [selectedImage, setSelectedImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showCategoryOptions, setShowCategoryOptions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isActive = true;

    const loadData = async () => {
      try {
        const [menuResponse, categoryResponse] = await Promise.all([
          getMenuItems(),
          getCategories(),
        ]);

        if (isActive) {
          setMenuItems(menuResponse.data.menuItems);
          setCategories(categoryResponse.data.categories);
        }
      } catch (err) {
        if (isActive) {
          setError(
            getErrorMessage(
              err,
              "Unable to load menu items. Please try again.",
            ),
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      isActive = false;
    };
  }, []);

  const fetchData = async () => {
    try {
      const [menuResponse, categoryResponse] = await Promise.all([
        getMenuItems(),
        getCategories(),
      ]);

      setMenuItems(menuResponse.data.menuItems);
      setCategories(categoryResponse.data.categories);
      setError("");
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to refresh menu items. Please try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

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

  const openCreateForm = () => {
    setEditingItem(null);
    setSelectedImage(null);
    setForm({
      ...initialForm,
      categoryId: categories.find((category) => category.isActive)
        ? String(categories.find((category) => category.isActive)!.id)
        : "",
    });
    setShowCategoryOptions(false);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (item: MenuItem) => {
    setEditingItem(item);
    setSelectedImage(null);
    setForm({
      categoryId: String(item.categoryId),
      name: item.name,
      description: item.description || "",
      price: item.price,
      displayOrder: String(item.displayOrder),
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
    });
    setShowCategoryOptions(false);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingItem(null);
    setSelectedImage(null);
    setForm(initialForm);
    setShowCategoryOptions(false);
    setError("");
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedImage(result.assets[0]);
        setError("");
        setSuccess("");
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to select an image. Please try again.",
        ),
      );
    }
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    if (!form.categoryId) {
      setError("Please select a category.");
      return;
    }

    if (!form.name.trim()) {
      setError("Menu item name is required.");
      return;
    }

    const price = form.price.trim();

    if (!/^\d{1,8}(\.\d{1,2})?$/.test(price)) {
      setError("Enter a valid price with up to two decimal places.");
      return;
    }

    const displayOrder = Number(form.displayOrder);

    if (!Number.isInteger(displayOrder) || displayOrder < 0) {
      setError("Display order must be a non-negative whole number.");
      return;
    }

    setSaving(true);

    try {
      let imageId: number | undefined;

      if (selectedImage) {
        const uploadResponse = await uploadImage({
          uri: selectedImage.uri,
          fileName: selectedImage.fileName ?? null,
          mimeType: selectedImage.mimeType ?? null,
        });

        imageId = uploadResponse.data.image.id;
      }

      const data: MenuItemInput = {
        categoryId: Number(form.categoryId),
        name: form.name.trim(),
        description: form.description.trim() || null,
        price,
        isAvailable: form.isAvailable,
        isFeatured: form.isFeatured,
        displayOrder,
        ...(imageId !== undefined ? { imageId } : {}),
      };

      if (editingItem) {
        await updateMenuItem(editingItem.id, data);
        setSuccess("Menu item updated successfully.");
      } else {
        await createMenuItem(data);
        setSuccess("Menu item created successfully.");
      }

      closeForm();
      await fetchData();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to save the menu item. Please try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await deleteMenuItem(deletingItem.id);
      setSuccess("Menu item deleted successfully.");
      setDeletingItem(null);
      await fetchData();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to delete this menu item. Please try again.",
        ),
      );
    } finally {
      setDeleting(false);
    }
  };

  const getCategoryName = (categoryId: number) => {
    return (
      categories.find((category) => category.id === categoryId)?.name ||
      "Unassigned category"
    );
  };

  const renderField = (
    label: string,
    field: keyof Omit<FormState, "isAvailable" | "isFeatured" | "categoryId">,
    options?: {
      keyboardType?: "default" | "numeric" | "decimal-pad";
      multiline?: boolean;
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
        value={form[field]}
        onChangeText={(value) => updateField(field, value)}
        placeholder={options?.placeholder || label}
        placeholderTextColor="#AAA59C"
        keyboardType={options?.keyboardType || "default"}
        autoCapitalize="sentences"
        multiline={options?.multiline}
        textAlignVertical={options?.multiline ? "top" : "center"}
      />
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#171717" />
        <Text style={styles.loadingText}>Loading menu items...</Text>
      </View>
    );
  }

  const existingImageUrl = editingItem
    ? resolveImageUrl(editingItem.imageUrl)
    : null;

  const imagePreviewUri = selectedImage?.uri || existingImageUrl;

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
        <Text style={styles.heading}>Menu Items</Text>
        <Text style={styles.subtitle}>
          Manage your dishes, prices and menu availability.
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryLabel}>TOTAL MENU ITEMS</Text>
          <Text style={styles.summaryValue}>{menuItems.length}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View>
          <Text style={styles.summaryLabel}>AVAILABLE ITEMS</Text>
          <Text style={styles.summaryValue}>
            {menuItems.filter((item) => item.isAvailable).length}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View>
          <Text style={styles.summaryLabel}>FEATURED ITEMS</Text>
          <Text style={styles.summaryValue}>
            {menuItems.filter((item) => item.isFeatured).length}
          </Text>
        </View>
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

      {!showForm ? (
        <Pressable
          style={styles.addButton}
          onPress={openCreateForm}
          disabled={categories.length === 0}
        >
          <Text style={styles.addButtonText}>+ ADD NEW MENU ITEM</Text>
        </Pressable>
      ) : (
        <View style={styles.formCard}>
          <View style={styles.formHeader}>
            <Text style={styles.sectionTitle}>
              {editingItem ? "Edit menu item" : "New menu item"}
            </Text>
            <Pressable onPress={closeForm}>
              <Text style={styles.cancelText}>CANCEL</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionSubtitle}>
            Add the dish details below.
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>Category *</Text>
            <Pressable
              style={styles.categorySelector}
              onPress={() => setShowCategoryOptions((current) => !current)}
            >
              <Text
                style={[
                  styles.categorySelectorText,
                  !form.categoryId && styles.placeholderText,
                ]}
              >
                {categories.find(
                  (category) => String(category.id) === form.categoryId,
                )?.name || "Select a category"}
              </Text>
              <Text style={styles.selectorArrow}>
                {showCategoryOptions ? "−" : "+"}
              </Text>
            </Pressable>

            {showCategoryOptions ? (
              <View style={styles.categoryOptions}>
                {categories.map((category) => (
                  <Pressable
                    key={category.id}
                    style={[
                      styles.categoryOption,
                      form.categoryId === String(category.id) &&
                        styles.selectedCategoryOption,
                    ]}
                    onPress={() => {
                      updateField("categoryId", String(category.id));
                      setShowCategoryOptions(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.categoryOptionText,
                        form.categoryId === String(category.id) &&
                          styles.selectedCategoryText,
                      ]}
                    >
                      {category.name}
                      {!category.isActive ? " (Inactive)" : ""}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          {renderField("Menu item name *", "name")}
          {renderField("Description", "description", {
            multiline: true,
            placeholder: "Describe this dish",
          })}
          {renderField("Price (R) *", "price", {
            keyboardType: "decimal-pad",
            placeholder: "e.g. 125.00",
          })}
          {renderField("Display order", "displayOrder", {
            keyboardType: "numeric",
            placeholder: "0",
          })}

          <View style={styles.imageField}>
            <Text style={styles.label}>Menu item image</Text>

            {imagePreviewUri ? (
              <Image
                source={{ uri: imagePreviewUri }}
                style={styles.imagePreview}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.imagePlaceholderText}>
                  No image selected
                </Text>
              </View>
            )}

            <Pressable
              style={styles.imagePickerButton}
              onPress={() => void handlePickImage()}
              disabled={saving}
            >
              <Text style={styles.imagePickerButtonText}>
                {selectedImage || editingItem?.imageUrl
                  ? "CHANGE IMAGE"
                  : "CHOOSE IMAGE"}
              </Text>
            </Pressable>

            <Text style={styles.imageHint}>
              Select a JPEG, PNG or WebP image. Maximum file size: 5 MB.
            </Text>
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextContainer}>
              <Text style={styles.switchTitle}>Available</Text>
              <Text style={styles.switchDescription}>
                Customers can order available menu items.
              </Text>
            </View>
            <Switch
              value={form.isAvailable}
              onValueChange={(value) => updateField("isAvailable", value)}
              trackColor={{ false: "#D8D4CC", true: "#B9AA91" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextContainer}>
              <Text style={styles.switchTitle}>Featured item</Text>
              <Text style={styles.switchDescription}>
                Highlight this dish as a featured menu item.
              </Text>
            </View>
            <Switch
              value={form.isFeatured}
              onValueChange={(value) => updateField("isFeatured", value)}
              trackColor={{ false: "#D8D4CC", true: "#B9AA91" }}
              thumbColor="#FFFFFF"
            />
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
                {editingItem ? "SAVE CHANGES" : "CREATE MENU ITEM"}
              </Text>
            )}
          </Pressable>
        </View>
      )}

      <View style={styles.listHeader}>
        <View>
          <Text style={styles.sectionTitle}>All menu items</Text>
          <Text style={styles.sectionSubtitle}>
            {"Manage your restaurant's dishes."}
          </Text>
        </View>
        <Pressable onPress={() => void fetchData()}>
          <Text style={styles.refreshText}>REFRESH</Text>
        </Pressable>
      </View>

      {menuItems.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No menu items yet</Text>
          <Text style={styles.emptyDescription}>
            Create your first menu item to start building your restaurant menu.
          </Text>
        </View>
      ) : (
        menuItems.map((item) => (
          <View style={styles.itemCard} key={item.id}>
            <View style={styles.itemTopRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemCategory}>
                  {getCategoryName(item.categoryId)}
                </Text>
              </View>
              <Text style={styles.itemPrice}>
                R{Number(item.price).toFixed(2)}
              </Text>
            </View>

            {item.description ? (
              <Text style={styles.itemDescription}>
                {item.description}
              </Text>
            ) : null}

            <View style={styles.itemBadges}>
              <Text
                style={[
                  styles.statusBadge,
                  item.isAvailable
                    ? styles.availableBadge
                    : styles.unavailableBadge,
                ]}
              >
                {item.isAvailable ? "AVAILABLE" : "UNAVAILABLE"}
              </Text>
              {item.isFeatured ? (
                <Text style={[styles.statusBadge, styles.featuredBadge]}>
                  FEATURED
                </Text>
              ) : null}
            </View>

            <Text style={styles.itemOrder}>
              DISPLAY ORDER · {item.displayOrder}
            </Text>

            <View style={styles.itemActions}>
              <Pressable
                style={styles.editButton}
                onPress={() => openEditForm(item)}
              >
                <Text style={styles.editButtonText}>EDIT</Text>
              </Pressable>
              <Pressable
                style={styles.deleteButton}
                onPress={() => setDeletingItem(item)}
              >
                <Text style={styles.deleteButtonText}>DELETE</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}

      {deletingItem ? (
        <View style={styles.confirmationCard}>
          <Text style={styles.confirmationTitle}>Delete menu item?</Text>
          <Text style={styles.confirmationDescription}>
            {`Are you sure you want to delete "${deletingItem.name}"? This action cannot be undone.`}
          </Text>

          <View style={styles.confirmationActions}>
            <Pressable
              style={styles.cancelButton}
              onPress={() => setDeletingItem(null)}
              disabled={deleting}
            >
              <Text style={styles.cancelButtonText}>CANCEL</Text>
            </Pressable>
            <Pressable
              style={[
                styles.confirmDeleteButton,
                deleting && styles.disabledButton,
              ]}
              onPress={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmDeleteText}>DELETE ITEM</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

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
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginBottom: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  summaryLabel: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 7,
    letterSpacing: 0.7,
  },
  summaryValue: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 25,
    marginTop: 5,
  },
  summaryDivider: {
    width: 1,
    height: 38,
    backgroundColor: "#E8E4DC",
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
  addButton: {
    backgroundColor: "#171717",
    borderRadius: 9,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
  },
  formHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  cancelText: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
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
    minHeight: 90,
    paddingTop: 14,
  },
  categorySelector: {
    borderWidth: 1,
    borderColor: "#E8E4DC",
    borderRadius: 9,
    paddingHorizontal: 14,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categorySelectorText: {
    color: "#171717",
    fontFamily: "Montserrat-Regular",
    fontSize: 11,
  },
  placeholderText: {
    color: "#AAA59C",
  },
  selectorArrow: {
    color: "#777777",
    fontSize: 18,
  },
  categoryOptions: {
    borderWidth: 1,
    borderColor: "#E8E4DC",
    borderRadius: 9,
    marginTop: 6,
    overflow: "hidden",
  },
  categoryOption: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#F0EDE7",
  },
  selectedCategoryOption: {
    backgroundColor: "#F3F0E9",
  },
  categoryOptionText: {
    color: "#55514B",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
  },
  selectedCategoryText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
  },
  imageField: {
    marginBottom: 22,
  },
  imagePreview: {
    width: "100%",
    height: 190,
    borderRadius: 9,
    backgroundColor: "#F3F0E9",
    marginBottom: 12,
  },
  imagePlaceholder: {
    width: "100%",
    height: 150,
    borderRadius: 9,
    backgroundColor: "#F3F0E9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  imagePlaceholderText: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
  },
  imagePickerButton: {
    borderWidth: 1,
    borderColor: "#E8E4DC",
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  imagePickerButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  imageHint: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    lineHeight: 15,
    marginTop: 8,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 3,
    marginBottom: 20,
  },
  switchTextContainer: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
  },
  switchDescription: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    marginTop: 4,
  },
  saveButton: {
    backgroundColor: "#171717",
    borderRadius: 9,
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 53,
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
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  refreshText: {
    color: "#777777",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  itemCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },
  itemTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  itemInfo: {
    flex: 1,
    paddingRight: 12,
  },
  itemName: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 19,
  },
  itemCategory: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    marginTop: 5,
  },
  itemPrice: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 13,
  },
  itemDescription: {
    color: "#777777",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 17,
    marginTop: 13,
  },
  itemBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 14,
  },
  statusBadge: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 0.8,
  },
  availableBadge: {
    color: "#54775B",
  },
  unavailableBadge: {
    color: "#929292",
  },
  featuredBadge: {
    color: "#9A7950",
  },
  itemOrder: {
    color: "#AAA59C",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
    marginTop: 12,
  },
  itemActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 17,
  },
  editButton: {
    borderWidth: 1,
    borderColor: "#E8E4DC",
    borderRadius: 7,
    paddingHorizontal: 19,
    paddingVertical: 10,
  },
  editButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: "#E8D6D2",
    borderRadius: 7,
    paddingHorizontal: 19,
    paddingVertical: 10,
  },
  deleteButtonText: {
    color: "#9C4038",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 28,
    alignItems: "center",
  },
  emptyTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 20,
  },
  emptyDescription: {
    color: "#929292",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 8,
  },
  confirmationCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8D6D2",
    borderRadius: 12,
    padding: 20,
    marginTop: 12,
  },
  confirmationTitle: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 21,
  },
  confirmationDescription: {
    color: "#777777",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 18,
    marginTop: 8,
  },
  confirmationActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 18,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#E8E4DC",
    borderRadius: 8,
    paddingHorizontal: 17,
    paddingVertical: 13,
  },
  cancelButtonText: {
    color: "#777777",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  confirmDeleteButton: {
    backgroundColor: "#9C4038",
    borderRadius: 8,
    paddingHorizontal: 17,
    paddingVertical: 13,
    justifyContent: "center",
    minWidth: 135,
    alignItems: "center",
  },
  confirmDeleteText: {
    color: "#FFFFFF",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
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
