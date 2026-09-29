import type { GeoFailureCode } from "@/lib/locations/types";

export type DeviceCoordinates =
  | { ok: true; latitude: number; longitude: number }
  | { ok: false; code: GeoFailureCode; message: string };

const GPS_MESSAGES: Record<GeoFailureCode, string> = {
  denied: "Location permission was denied. Choose a location instead.",
  unavailable: "Current location is unavailable. Choose a location instead.",
  timeout: "Finding your location took too long. Try again or choose a location.",
  unsupported: "This device cannot share a location. Choose a location instead.",
};

export function geoFailureMessage(code: GeoFailureCode) {
  return GPS_MESSAGES[code];
}

export function readDeviceCoordinates(
  timeoutMs = 12_000,
): Promise<DeviceCoordinates> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve({
      ok: false,
      code: "unsupported",
      message: GPS_MESSAGES.unsupported,
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          ok: true,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        const code: GeoFailureCode =
          error.code === error.PERMISSION_DENIED
            ? "denied"
            : error.code === error.TIMEOUT
              ? "timeout"
              : "unavailable";
        resolve({ ok: false, code, message: GPS_MESSAGES[code] });
      },
      {
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: 60_000,
      },
    );
  });
}
