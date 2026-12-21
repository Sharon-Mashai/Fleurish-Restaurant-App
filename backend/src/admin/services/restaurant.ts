
import { pool } from "../../config/database";

export interface RestaurantDetailsInput {
  name: string;
  description?: string | null;
  contactEmail?: string | null;
  contactNumber?: string | null;
  streetAddress?: string | null;
  suburb?: string | null;
  city?: string | null;
  province?: string | null;
  postalCode?: string | null;
  country?: string;
  latitude?: number | null;
  longitude?: number | null;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  logoImageId?: number | null;
  coverImageId?: number | null;
  openingHours?: Record<string, unknown>;
  deliveryFee?: string;
  minimumOrderAmount?: string;
  isActive?: boolean;
}

const restaurantFields = `
  id,
  name,
  description,
  contact_email AS "contactEmail",
  contact_number AS "contactNumber",
  street_address AS "streetAddress",
  suburb,
  city,
  province,
  postal_code AS "postalCode",
  country,
  latitude,
  longitude,
  CASE
    WHEN logo_image_id IS NOT NULL
      THEN '/api/images/' || logo_image_id::text
    ELSE logo_url
  END AS "logoUrl",
  CASE
    WHEN cover_image_id IS NOT NULL
      THEN '/api/images/' || cover_image_id::text
    ELSE cover_image_url
  END AS "coverImageUrl",
  logo_image_id AS "logoImageId",
  cover_image_id AS "coverImageId",
  opening_hours AS "openingHours",
  delivery_fee AS "deliveryFee",
  minimum_order_amount AS "minimumOrderAmount",
  is_active AS "isActive",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

export const getRestaurantDetails = async () => {
  const result = await pool.query(
    `SELECT ${restaurantFields}
     FROM restaurant_details
     LIMIT 1`,
  );

  return result.rows[0] ?? null;
};

export const createRestaurantDetails = async (
  input: RestaurantDetailsInput,
) => {
  const result = await pool.query(
    `INSERT INTO restaurant_details (
       name,
       description,
       contact_email,
       contact_number,
       street_address,
       suburb,
       city,
       province,
       postal_code,
       country,
       latitude,
       longitude,
       logo_url,
       cover_image_url,
       logo_image_id,
       cover_image_id,
       opening_hours,
       delivery_fee,
       minimum_order_amount,
       is_active
     )
     VALUES (
       $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
       $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
     )
     RETURNING ${restaurantFields}`,
    [
      input.name,
      input.description ?? null,
      input.contactEmail ?? null,
      input.contactNumber ?? null,
      input.streetAddress ?? null,
      input.suburb ?? null,
      input.city ?? null,
      input.province ?? null,
      input.postalCode ?? null,
      input.country ?? "South Africa",
      input.latitude ?? null,
      input.longitude ?? null,
      input.logoUrl ?? null,
      input.coverImageUrl ?? null,
      input.logoImageId ?? null,
      input.coverImageId ?? null,
      JSON.stringify(input.openingHours ?? {}),
      input.deliveryFee ?? "0",
      input.minimumOrderAmount ?? "0",
      input.isActive ?? true,
    ],
  );

  return result.rows[0];
};

export const updateRestaurantDetails = async (
  input: Partial<RestaurantDetailsInput>,
) => {
  const fieldMap: Record<keyof RestaurantDetailsInput, string> = {
    name: "name",
    description: "description",
    contactEmail: "contact_email",
    contactNumber: "contact_number",
    streetAddress: "street_address",
    suburb: "suburb",
    city: "city",
    province: "province",
    postalCode: "postal_code",
    country: "country",
    latitude: "latitude",
    longitude: "longitude",
    logoUrl: "logo_url",
    coverImageUrl: "cover_image_url",
    logoImageId: "logo_image_id",
    coverImageId: "cover_image_id",
    openingHours: "opening_hours",
    deliveryFee: "delivery_fee",
    minimumOrderAmount: "minimum_order_amount",
    isActive: "is_active",
  };

  const updates = Object.entries(input).filter(
    ([key]) => key in fieldMap,
  );

  if (updates.length === 0) {
    return getRestaurantDetails();
  }

  const values = updates.map(([key, value]) =>
    key === "openingHours" ? JSON.stringify(value) : value,
  );

  const assignments = updates.map(([key], index) => {
    const column = fieldMap[key as keyof RestaurantDetailsInput];
    const valueExpression =
      key === "openingHours" ? `$${index + 1}::jsonb` : `$${index + 1}`;

    return `${column} = ${valueExpression}`;
  });

  const result = await pool.query(
    `UPDATE restaurant_details
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = (SELECT id FROM restaurant_details LIMIT 1)
     RETURNING ${restaurantFields}`,
    values,
  );

  return result.rows[0] ?? null;
};
