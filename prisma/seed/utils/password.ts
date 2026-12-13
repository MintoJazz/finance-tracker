import { hash } from "bcryptjs";

const SALT_ROUNDS = 10;
export const DEFAULT_PASSWORD = "123456";

export function hashPassword(plain: string = DEFAULT_PASSWORD): Promise<string> {
  return hash(plain, SALT_ROUNDS);
}
