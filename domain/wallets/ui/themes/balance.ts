import type { DrawerHeaderValueTone } from "@/components/entity-drawer";
import { getWalletBalanceSign } from "@/domain/wallets/core/wallet-balance";

type BalanceSign = ReturnType<typeof getWalletBalanceSign>;

const DRAWER_TONES: Readonly<Record<BalanceSign, DrawerHeaderValueTone>> = {
  positive: "success",
  negative: "danger",
  zero: "neutral",
};

/** Destaque do saldo no cartão de perfil: só o negativo ganha cor. */
const PROFILE_CLASSES: Readonly<Record<BalanceSign, string>> = {
  positive: "text-foreground",
  negative: "text-rose-600 dark:text-rose-400",
  zero: "text-foreground",
};

export function getWalletAmountSpanProps(amount: number) {
  const sign = getWalletBalanceSign(amount);
  return { isPositive: sign === "positive", isNegative: sign === "negative" };
}

export function getWalletDrawerValueTone(amount: number, isArchived: boolean): DrawerHeaderValueTone {
  return isArchived ? "muted" : DRAWER_TONES[getWalletBalanceSign(amount)];
}

export function getWalletProfileBalanceClass(amount: number): string {
  return PROFILE_CLASSES[getWalletBalanceSign(amount)];
}
