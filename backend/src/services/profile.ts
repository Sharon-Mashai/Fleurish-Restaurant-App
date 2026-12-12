import { pool } from "../config/database";

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  contact_number: string | null;
  role: "customer" | "admin";
  created_at: Date;
  updated_at: Date;
}

export const getProfile = async (
  userId: string,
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
