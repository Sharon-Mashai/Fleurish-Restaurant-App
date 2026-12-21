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
  Category,
  CategoryInput,
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "../../services/categories";
import { uploadImage } from "../../services/images";
import { resolveImageUrl } from "../../services/imageUrl";

type FormState = {
  name: string;
  description: string;
  imageUrl: string;
  imageId: number | null;
  displayOrder: string;
  isActive: boolean;
};

const initialForm: FormState = {
  name: "",
  description: "",
  imageUrl: "",
  imageId: null,
  displayOrder: "0",
  isActive: true,
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{ message?: string }>;
  return axiosError.response?.data?.message || fallback;
};

export default function CategoryManagementScreen() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [selectedImage, setSelectedImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCategories = async () => {
    try {
      const response = await getCategories();
      setCategories(response.data.categories);
      setError("");
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to load categories. Please try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    const loadCategories = async () => {
      try {
        const response = await getCategories();

        if (isActive) {
          setCategories(response.data.categories);
        }
      } catch (err) {
        if (isActive) {
          setError(
            getErrorMessage(
              err,
              "Unable to load categories. Please try again.",
            ),
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void loadCategories();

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

  const openCreateForm = () => {
    setEditingCategory(null);
    setForm(initialForm);
    setSelectedImage(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (category: Category) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      description: category.description || "",
      imageUrl: category.imageUrl || "",
      imageId: category.imageId ?? null,
      displayOrder: String(category.displayOrder),
      isActive: category.isActive,
    });
    setSelectedImage(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingCategory(null);
    setForm(initialForm);
    setSelectedImage(null);
    setError("");
  };

  const handlePickImage = async () => {
    setError("");
    setSuccess("");

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedImage(result.assets[0]);

        setForm((current) => ({
          ...current,
          imageId: null,
          imageUrl: "",
        }));
      }
    } catch {
      setError("Unable to select an image. Please try again.");
    }
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Category name is required.");
      return;
    }

    const displayOrder = Number(form.displayOrder);

    if (!Number.isInteger(displayOrder) || displayOrder < 0) {
      setError("Display order must be a non-negative whole number.");
      return;
    }

    setSaving(true);

    try {
      let imageId = form.imageId;

      if (selectedImage) {
        const uploadResponse = await uploadImage({
          uri: selectedImage.uri,
          fileName: selectedImage.fileName ?? null,
          mimeType: selectedImage.mimeType ?? null,
          file: selectedImage.file ?? null,
        });

        imageId = uploadResponse.data.image.id;
      }

      const data: CategoryInput = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        imageUrl: selectedImage ? null : form.imageUrl.trim() || null,
        imageId,
        displayOrder,
        isActive: form.isActive,
      };

      if (editingCategory) {
        await updateCategory(editingCategory.id, data);
        setSuccess("Category updated successfully.");
      } else {
        await createCategory(data);
        setSuccess("Category created successfully.");
      }

      closeForm();
      await fetchCategories();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to save the category. Please try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingCategory) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await deleteCategory(deletingCategory.id);
      setSuccess("Category deleted successfully.");
      setDeletingCategory(null);
      await fetchCategories();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to delete this category. Please try again.",
        ),
      );
    } finally {
      setDeleting(false);
    }
  };

  const renderField = (
    label: string,
    field: "name" | "description" | "displayOrder",
    options?: {
      multiline?: boolean;
      keyboardType?: "default" | "numeric" | "url";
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
        multiline={options?.multiline}
        textAlignVertical={options?.multiline ? "top" : "center"}
      />
    </View>
  );

  const previewImageUri =
    selectedImage?.uri || resolveImageUrl(form.imageUrl);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#171717" />
        <Text style={styles.loadingText}>Loading categories...</Text>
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
        <Text style={styles.heading}>Categories</Text>
        <Text style={styles.subtitle}>
          Organise your menu into clear food categories.
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryLabel}>TOTAL CATEGORIES</Text>
          <Text style={styles.summaryValue}>{categories.length}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View>
          <Text style={styles.summaryLabel}>ACTIVE CATEGORIES</Text>
          <Text style={styles.summaryValue}>
            {categories.filter((category) => category.isActive).length}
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
        <Pressable style={styles.addButton} onPress={openCreateForm}>
          <Text style={styles.addButtonText}>+ ADD NEW CATEGORY</Text>
        </Pressable>
      ) : (
        <View style={styles.formCard}>
          <View style={styles.formHeader}>
            <Text style={styles.sectionTitle}>
              {editingCategory ? "Edit category" : "New category"}
            </Text>
            <Pressable onPress={closeForm}>
              <Text style={styles.cancelText}>CANCEL</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionSubtitle}>
            Add the category details below.
          </Text>

          {renderField("Category name *", "name")}
          {renderField("Description", "description", {
            multiline: true,
            placeholder: "Describe this category",
          })}

          <View style={styles.field}>
            <Text style={styles.label}>Category image</Text>

            {previewImageUri ? (
              <Image
                source={{ uri: previewImageUri }}
                style={styles.imagePreview}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.imagePlaceholderText}>
                  No category image selected
                </Text>
              </View>
            )}

            <Pressable
              style={styles.imagePickerButton}
              onPress={() => void handlePickImage()}
              disabled={saving}
            >
              <Text style={styles.imagePickerButtonText}>
                {previewImageUri ? "CHANGE IMAGE" : "CHOOSE IMAGE"}
              </Text>
            </Pressable>

            <Text style={styles.imageHint}>
              Select a JPEG, PNG or WebP image. Maximum size: 5 MB.
            </Text>
          </View>

          {renderField("Display order", "displayOrder", {
            keyboardType: "numeric",
            placeholder: "0",
          })}

          <View style={styles.switchRow}>
            <View style={styles.switchTextContainer}>
              <Text style={styles.switchTitle}>Category active</Text>
              <Text style={styles.switchDescription}>
                Active categories can be displayed to customers.
              </Text>
            </View>
            <Switch
              value={form.isActive}
              onValueChange={(value) => updateField("isActive", value)}
              trackColor={{ false: "#D8D4CC", true: "#B9AA91" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Pressable
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={() => void handleSave()}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                {editingCategory ? "SAVE CHANGES" : "CREATE CATEGORY"}
              </Text>
            )}
          </Pressable>
        </View>
      )}

      <View style={styles.listHeader}>
        <View>
          <Text style={styles.sectionTitle}>All categories</Text>
          <Text style={styles.sectionSubtitle}>
            {"Manage your restaurant's menu categories."}
          </Text>
        </View>
        <Pressable onPress={() => void fetchCategories()}>
          <Text style={styles.refreshText}>REFRESH</Text>
        </Pressable>
      </View>

      {categories.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No categories yet</Text>
          <Text style={styles.emptyDescription}>
            Create your first category to start organising your menu.
          </Text>
        </View>
      ) : (
        categories.map((category) => (
          <View style={styles.categoryCard} key={category.id}>
            <View style={styles.categoryTopRow}>
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryName}>{category.name}</Text>
                <Text style={styles.categoryOrder}>
                  DISPLAY ORDER · {category.displayOrder}
                </Text>
              </View>
              <Text
                style={[
                  styles.statusBadge,
                  category.isActive
                    ? styles.activeBadge
                    : styles.inactiveBadge,
                ]}
              >
                {category.isActive ? "ACTIVE" : "INACTIVE"}
              </Text>
            </View>

            {category.description ? (
              <Text style={styles.categoryDescription}>
                {category.description}
              </Text>
            ) : null}

            {category.imageUrl ? (
              <Image
                source={{
                  uri: resolveImageUrl(category.imageUrl) ?? undefined,
                }}
                style={styles.categoryImage}
                resizeMode="cover"
              />
            ) : null}

            <View style={styles.categoryActions}>
              <Pressable
                style={styles.editButton}
                onPress={() => openEditForm(category)}
              >
                <Text style={styles.editButtonText}>EDIT</Text>
              </Pressable>
              <Pressable
                style={styles.deleteButton}
                onPress={() => setDeletingCategory(category)}
              >
                <Text style={styles.deleteButtonText}>DELETE</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}

      {deletingCategory ? (
        <View style={styles.confirmationCard}>
          <Text style={styles.confirmationTitle}>Delete category?</Text>
          <Text style={styles.confirmationDescription}>
            {`Are you sure you want to delete "${deletingCategory.name}"? This action cannot be undone. Categories containing menu items may not be deleted.`}
          </Text>

          <View style={styles.confirmationActions}>
            <Pressable
              style={styles.cancelButton}
              onPress={() => setDeletingCategory(null)}
              disabled={deleting}
            >
              <Text style={styles.cancelButtonText}>CANCEL</Text>
            </Pressable>
            <Pressable
              style={[
                styles.confirmDeleteButton,
                deleting && styles.disabledButton,
              ]}
              onPress={() => void handleDelete()}
              disabled={deleting}
            >
              {deleting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmDeleteText}>DELETE CATEGORY</Text>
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
    padding: 20,
    marginBottom: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 30,
  },
  summaryLabel: {
    color: "#929292",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
  },
  summaryValue: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 27,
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
  imagePreview: {
    width: "100%",
    height: 180,
    borderRadius: 9,
    backgroundColor: "#F3F0EA",
    marginBottom: 12,
  },
  imagePlaceholder: {
    width: "100%",
    height: 120,
    borderRadius: 9,
    backgroundColor: "#F3F0EA",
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
    minHeight: 45,
    alignItems: "center",
    justifyContent: "center",
  },
  imagePickerButtonText: {
    color: "#171717",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 1,
  },
  imageHint: {
    color: "#AAA59C",
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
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
  categoryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },
  categoryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  categoryInfo: {
    flex: 1,
    paddingRight: 12,
  },
  categoryName: {
    color: "#171717",
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 19,
  },
  categoryOrder: {
    color: "#AAA59C",
    fontFamily: "Montserrat-SemiBold",
    fontSize: 8,
    letterSpacing: 1,
    marginTop: 6,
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
  categoryDescription: {
    color: "#777777",
    fontFamily: "Montserrat-Regular",
    fontSize: 10,
    lineHeight: 17,
    marginTop: 13,
  },
  categoryImage: {
    width: "100%",
    height: 150,
    borderRadius: 9,
    backgroundColor: "#F3F0EA",
    marginTop: 12,
  },
  categoryActions: {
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