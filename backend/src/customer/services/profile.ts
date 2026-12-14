import { pool } from "../../config/database";

export interface UserProfile {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  contact_number: string | null;
  role: "customer" | "admin";
  created_at: Date;
  updated_at: Date;
}

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  contactNumber?: string | null;
}

export const getProfile = async (
  userId: number,
): Promise<UserProfile | null> => {
  const result = await pool.query<UserProfile>(
    `SELECT
       id,
       first_name,
       last_name,
       email,
       contact_number,
       role,
       created_at,
       updated_at
     FROM users
     WHERE id = $1`,
    [userId],
  );

  return result.rows[0] ?? null;
};

export const updateProfile = async (
  userId: number,
  input: UpdateProfileInput,
): Promise<UserProfile | null> => {
  const fields: Array<[string, unknown]> = [];

  if (input.firstName !== undefined) {
    fields.push(["first_name", input.firstName.trim()]);
  }

  if (input.lastName !== undefined) {
    fields.push(["last_name", input.lastName.trim()]);
  }

  if (input.email !== undefined) {
    fields.push(["email", input.email.trim().toLowerCase()]);
  }

  if (input.contactNumber !== undefined) {
    fields.push(["contact_number", input.contactNumber]);
  }

  const values = fields.map(([, value]) => value);

  const assignments = fields.map(
    ([column], index) => `${column} = $${index + 1}`,
  );

  assignments.push("updated_at = NOW()");

  const result = await pool.query<UserProfile>(
    `UPDATE users
     SET ${assignments.join(", ")}
     WHERE id = $${values.length + 1}
     RETURNING
       id,
       first_name,
       last_name,
       email,
       contact_number,
       role,
       created_at,
       updated_at`,
    [...values, userId],
  );

  return result.rows[0] ?? null;
};
