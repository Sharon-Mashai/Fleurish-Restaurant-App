
import { createHash } from "crypto";
import jwt from "jsonwebtoken";
import { PoolClient } from "pg";
import { pool } from "../../../config/database";
import { hashPassword, comparePassword } from "../../utils/password";
import { generateAccessToken, generateRefreshToken } from "../../utils/token";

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
  id: number;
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
  userId: number,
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

export const refresh = async (refreshToken: string): Promise<AuthResponse> => {
  const secret = process.env.JWT_REFRESH_SECRET;

  if (!secret) {
    throw new Error("JWT_REFRESH_SECRET is not configured.");
  }

  let payload: { userId: number };

  try {
    const decoded = jwt.verify(refreshToken, secret) as {
      userId?: unknown;
    };

    if (
      !Number.isSafeInteger(decoded.userId) ||
      typeof decoded.userId !== "number" ||
      decoded.userId <= 0
    ) {
      throw new Error("Invalid token payload.");
    }

    payload = { userId: decoded.userId };
  } catch {
    throw Object.assign(new Error("Invalid or expired refresh token."), {
      statusCode: 401,
    });
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const tokenHash = hashRefreshToken(refreshToken);

    const result = await client.query<
      AuthUser & {
        refresh_token_id: number;
        expires_at: Date;
        revoked_at: Date | null;
      }
    >(
      `SELECT
         rt.id AS refresh_token_id,
         rt.expires_at,
         rt.revoked_at,
         u.id,
         u.first_name,
         u.last_name,
         u.email,
         u.contact_number,
         u.role
       FROM refresh_tokens rt
       INNER JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1
         AND rt.user_id = $2
       FOR UPDATE OF rt`,
      [tokenHash, payload.userId],
    );

    const storedToken = result.rows[0];

    if (
      !storedToken ||
      storedToken.revoked_at ||
      new Date(storedToken.expires_at).getTime() <= Date.now()
    ) {
      throw Object.assign(new Error("Invalid or expired refresh token."), {
        statusCode: 401,
      });
    }

    const {
      refresh_token_id: oldTokenId,
      expires_at: _expiresAt,
      revoked_at: _revokedAt,
      ...user
    } = storedToken;

    const response = createAuthResponse(user);
    const newTokenHash = hashRefreshToken(response.refreshToken);

    const newTokenResult = await client.query<{ id: number }>(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days')
       RETURNING id`,
      [user.id, newTokenHash],
    );

    await client.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW(), replaced_by = $1
       WHERE id = $2`,
      [newTokenResult.rows[0].id, oldTokenId],
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return response;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    throw error;
  } finally {
    client.release();
  }
};

export const logout = async (refreshToken: string): Promise<void> => {
  const tokenHash = hashRefreshToken(refreshToken);

  await pool.query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE token_hash = $1
       AND revoked_at IS NULL`,
    [tokenHash],
  );
};
