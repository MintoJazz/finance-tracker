import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export const hashPassword = (password: string): Promise<string> => bcrypt.hash(password, SALT_ROUNDS);

export const comparePassword = (password: string, hash: string): Promise<boolean> => bcrypt.compare(password, hash);

/** Hash de uma senha que ninguém tem: o login compara com ele quando o e-mail não existe, para demorar igual. */
export const UNKNOWN_ACCOUNT_HASH = bcrypt.hashSync(crypto.randomUUID(), SALT_ROUNDS);
