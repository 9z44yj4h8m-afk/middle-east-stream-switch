import AsyncStorage from "@react-native-async-storage/async-storage";

// Quick view has no keychain; the browser's own storage stands in for it there.
const KEY = "almoghani.player.subscription";

export const vaultAvailable = true;

export async function readVault(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function writeVault(value: string): Promise<boolean> {
  try {
    await AsyncStorage.setItem(KEY, value);
    return true;
  } catch {
    return false;
  }
}

export async function clearVault(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // Nothing saved is the state we want.
  }
}
