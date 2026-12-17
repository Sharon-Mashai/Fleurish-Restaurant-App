import { PoolClient } from "pg";
import { pool } from "../../config/database";

export type AddressLabel = "Home" | "Work" | "Other";

export interface Address {
  id: number;
  user_id: number;
  label: AddressLabel;
  recipient_name: string;
  contact_number: string;
  street_address: string;
  suburb: string;
  city: string;
  province: string;
  postal_code: string | null;
  country: string;
  is_default: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateAddressInput {
  label?: AddressLabel;
  recipientName: string;
  contactNumber: string;
  streetAddress: string;
  suburb: string;
  city: string;
  province: string;
  postalCode?: string | null;
  country?: string;
  isDefault?: boolean;
}

export interface UpdateAddressInput {
  label?: AddressLabel;
  recipientName?: string;
  contactNumber?: string;
  streetAddress?: string;
  suburb?: string;
  city?: string;
  province?: string;
  postalCode?: string | null;
  country?: string;
  isDefault?: boolean;
}

const withTransaction = async <T>(
  callback: (client: PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const result = await callback(client);

    await client.query("COMMIT");
    transactionStarted = false;

    return result;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK").catch(() => undefined);
    }

    throw error;
  } finally {
    client.release();
  }
};

const lockUser = async (
  client: PoolClient,
  userId: number,
): Promise<boolean> => {
  const result = await client.query(
    "SELECT id FROM users WHERE id = $1 FOR UPDATE",
    [userId],
  );

  return result.rowCount !== null && result.rowCount > 0;
};

export const getAddresses = async (userId: number): Promise<Address[]> => {
  const result = await pool.query<Address>(
    `SELECT *
     FROM addresses
     WHERE user_id = $1
     ORDER BY is_default DESC, created_at DESC`,
    [userId],
  );

  return result.rows;
};

export const createAddress = async (
  userId: number,
  input: CreateAddressInput,
): Promise<Address | null> => {
  return withTransaction(async (client) => {
    const userExists = await lockUser(client, userId);

    if (!userExists) {
      return null;
    }

    const existingAddresses = await client.query(
      `SELECT EXISTS (
         SELECT 1 FROM addresses WHERE user_id = $1
       ) AS has_addresses`,
      [userId],
    );

    const shouldBeDefault =
      input.isDefault === true || !existingAddresses.rows[0].has_addresses;

    if (shouldBeDefault) {
      await client.query(
        "UPDATE addresses SET is_default = FALSE WHERE user_id = $1",
        [userId],
      );
    }

    const result = await client.query<Address>(
      `INSERT INTO addresses (
         user_id,
         label,
         recipient_name,
         contact_number,
         street_address,
         suburb,
         city,
         province,
         postal_code,
         country,
         is_default
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        userId,
        input.label ?? "Home",
        input.recipientName,
        input.contactNumber,
        input.streetAddress,
        input.suburb,
        input.city,
        input.province,
        input.postalCode ?? null,
        input.country ?? "South Africa",
        shouldBeDefault,
      ],
    );

    return result.rows[0];
  });
};

export const updateAddress = async (
  userId: number,
  addressId: number,
  input: UpdateAddressInput,
): Promise<Address | null> => {
  return withTransaction(async (client) => {
    const userExists = await lockUser(client, userId);

    if (!userExists) {
      return null;
    }

    const existingAddress = await client.query(
      `SELECT id
       FROM addresses
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [addressId, userId],
    );

    if (existingAddress.rowCount === 0) {
      return null;
    }

    const fields: Array<[string, unknown]> = [];

    if (input.label !== undefined) {
      fields.push(["label", input.label]);
    }

    if (input.recipientName !== undefined) {
      fields.push(["recipient_name", input.recipientName.trim()]);
    }

    if (input.contactNumber !== undefined) {
      fields.push(["contact_number", input.contactNumber.trim()]);
    }

    if (input.streetAddress !== undefined) {
      fields.push(["street_address", input.streetAddress.trim()]);
    }

    if (input.suburb !== undefined) {
      fields.push(["suburb", input.suburb.trim()]);
    }

    if (input.city !== undefined) {
      fields.push(["city", input.city.trim()]);
    }

    if (input.province !== undefined) {
      fields.push(["province", input.province.trim()]);
    }

    if (input.postalCode !== undefined) {
      fields.push(["postal_code", input.postalCode]);
    }

    if (input.country !== undefined) {
      fields.push(["country", input.country.trim()]);
    }

    if (input.isDefault !== undefined) {
      fields.push(["is_default", input.isDefault]);
    }

    if (input.isDefault === true) {
      await client.query(
        "UPDATE addresses SET is_default = FALSE WHERE user_id = $1",
        [userId],
      );
    }

    if (fields.length === 0) {
      const result = await client.query<Address>(
        "SELECT * FROM addresses WHERE id = $1 AND user_id = $2",
        [addressId, userId],
      );

      return result.rows[0] ?? null;
    }

    const values = fields.map(([, value]) => value);

    const assignments = fields.map(
      ([column], index) => `${column} = $${index + 1}`,
    );

    assignments.push("updated_at = NOW()");

    const result = await client.query<Address>(
      `UPDATE addresses
       SET ${assignments.join(", ")}
       WHERE id = $${values.length + 1}
         AND user_id = $${values.length + 2}
       RETURNING *`,
      [...values, addressId, userId],
    );

    return result.rows[0] ?? null;
  });
};


export const deleteAddress = async (
  userId: number,
  addressId: number,
): Promise<boolean> => {
  return withTransaction(async (client) => {
    const userExists = await lockUser(client, userId);

    if (!userExists) {
      return false;
    }

    const existingAddress = await client.query<{ is_default: boolean }>(
      `SELECT is_default
       FROM addresses
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [addressId, userId],
    );

    if (existingAddress.rowCount === 0) {
      return false;
    }

    const wasDefault = existingAddress.rows[0].is_default;

    const result = await client.query(
      `DELETE FROM addresses
       WHERE id = $1 AND user_id = $2`,
      [addressId, userId],
    );

    const wasDeleted = result.rowCount !== null && result.rowCount > 0;

    if (wasDeleted && wasDefault) {
      await client.query(
        `UPDATE addresses
         SET is_default = TRUE, updated_at = NOW()
         WHERE id = (
           SELECT id
           FROM addresses
           WHERE user_id = $1
           ORDER BY created_at DESC, id DESC
           LIMIT 1
         )`,
        [userId],
      );
    }

    return wasDeleted;
  });
};


export const setDefaultAddress = async (
  userId: number,
  addressId: number,
): Promise<Address | null> => {
  return withTransaction(async (client) => {
    const userExists = await lockUser(client, userId);

    if (!userExists) {
      return null;
    }

    const existingAddress = await client.query(
      `SELECT id
       FROM addresses
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [addressId, userId],
    );

    if (existingAddress.rowCount === 0) {
      return null;
    }

    await client.query(
      "UPDATE addresses SET is_default = FALSE WHERE user_id = $1",
      [userId],
    );

    const result = await client.query<Address>(
      `UPDATE addresses
       SET is_default = TRUE, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [addressId, userId],
    );

    return result.rows[0] ?? null;
  });
};
