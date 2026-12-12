import { createHash } from "crypto";
import { PoolClient } from "pg";
import { pool } from "../config/database";
import { hashPassword, comparePassword } from "../utils/password";
import { generateAccessToken, generateRefreshToken } from "../utils/token";

interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  contactNumber?: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface AuthUser {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  contact_number: string | null;
  role: "customer" | "admin";
}

interface AuthResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

const hashRefreshToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

const createAuthResponse = (user: AuthUser): AuthResponse => {
  const payload = {
    userId: user.id,
    role: user.role,
  };

  return {
    user,
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

const saveRefreshToken = async (
  client: PoolClient,
  userId: string,
  refreshToken: string,
): Promise<void> => {
  const tokenHash = hashRefreshToken(refreshToken);

  await client.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
    [userId, tokenHash],
  );
};

export const register = async (input: RegisterInput): Promise<AuthResponse> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const email = input.email.trim().toLowerCase();
    const passwordHash = await hashPassword(input.password);

    const result = await client.query<AuthUser>(
      `INSERT INTO users (
        first_name,
        last_name,
        email,
        password_hash,
        contact_number
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, first_name, last_name, email, contact_number, role`,
      [
        input.firstName.trim(),
        input.lastName.trim(),
        email,
        passwordHash,
        input.contactNumber?.trim() || null,
      ],
    );

    const user = result.rows[0];
    const response = createAuthResponse(user);

    await saveRefreshToken(client, user.id, response.refreshToken);

    await client.query("COMMIT");

    return response;
  } catch (error) {
    await client.query("ROLLBACK");

    if (error instanceof Error && "code" in error && error.code === "23505") {
      throw Object.assign(
        new Error("An account with this email already exists."),
        {
          statusCode: 409,
        },
      );
    }

    throw error;
  } finally {
    client.release();
  }
};

export const login = async (input: LoginInput): Promise<AuthResponse> => {
  const client = await pool.connect();

  try {
    const email = input.email.trim().toLowerCase();

    const result = await client.query<
      AuthUser & {
        password_hash: string | null;
      }
    >(
      `SELECT id, first_name, last_name, email, contact_number, role, password_hash
       FROM users
       WHERE LOWER(email) = $1`,
      [email],
    );

    const user = result.rows[0];

    if (!user || !user.password_hash) {
      throw Object.assign(new Error("Invalid email or password."), {
        statusCode: 401,
      });
    }

    const passwordMatches = await comparePassword(
      input.password,
      user.password_hash,
    );

    if (!passwordMatches) {
      throw Object.assign(new Error("Invalid email or password."), {
        statusCode: 401,
      });
    }

    const { password_hash: _passwordHash, ...safeUser } = user;
    const response = createAuthResponse(safeUser);

    await saveRefreshToken(client, user.id, response.refreshToken);

    return response;
  } finally {
    client.release();
  }
};
