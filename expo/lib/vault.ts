import { requireOptionalNativeModule } from "expo";

// The subscription holds a password, so it lives in the phone's keychain and nowhere else.
const KEY = "almoghani.player.subscription";

/** False on a build whose shell does not carry the keychain module yet: the subscription then lasts until the app closes. */
export const vaultAvailable = !!requireOptionalNativeModule("ExpoSecureStore");

function secureStore() {
  return require("expo-secure-store") as typeof import("expo-secure-store");
}

export async function readVault(): Promise<string | null> {
  if (!vaultAvailable) return null;
  try {
    return await secureStore().getItemAsync(KEY);
  } catch {
    return null;
  }
}

export async function writeVault(value: string): Promise<boolean> {
  if (!vaultAvailable) return false;
  try {
    await secureStore().setItemAsync(KEY, value);
    return true;
  } catch {
    return false;
  }
}

export async function clearVault(): Promise<void> {
  if (!vaultAvailable) return;
  try {
    await secureStore().deleteItemAsync(KEY);
  } catch {
    // Nothing saved is the state we want.
  }
}
