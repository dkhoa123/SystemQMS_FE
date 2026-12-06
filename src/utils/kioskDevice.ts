export function getKioskDeviceId(): string {
  const urlDeviceId = new URLSearchParams(window.location.search)
    .get("deviceId")
    ?.trim();
  if (urlDeviceId) return urlDeviceId;

  const configuredDeviceId = process.env.REACT_APP_KIOSK_DEVICE_ID?.trim();
  if (configuredDeviceId) return configuredDeviceId;

  try {
    return localStorage.getItem("kioskDeviceId")?.trim() ?? "";
  } catch {
    return "";
  }
}
