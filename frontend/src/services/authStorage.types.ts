
import type { RegisteredUser } from "./auth";

export interface AuthSession {
  user: RegisteredUser;
  accessToken: string;
  refreshToken: string;
}
