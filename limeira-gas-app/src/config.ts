import { Platform } from "react-native";

// WiFi do PC — celular e PC na mesma rede
export const DEV_PC_IP = "192.168.100.146";

// true = emulador Android | false = celular fisico na WiFi
export const USE_ANDROID_EMULATOR = false;

// Depois de subir API na Hostinger, troque pela URL publica
export const PROD_API_URL = "https://api.limeiragas.com.br";

function getDevApiUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  if (Platform.OS === "android" && USE_ANDROID_EMULATOR) {
    return "http://10.0.2.2:3001";
  }

  return `http://${DEV_PC_IP}:3001`;
}

export const API_URL = __DEV__ ? getDevApiUrl() : PROD_API_URL;
