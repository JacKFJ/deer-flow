import QRCode from "qrcode";

export function resolveWechatQrImageSrc(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith("data:image/")) {
    return trimmed;
  }
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return `data:image/png;base64,${trimmed}`;
  }
  return null;
}

export async function buildWechatQrImageSrc(
  value: string | null | undefined,
): Promise<string | null> {
  const resolved = resolveWechatQrImageSrc(value);
  if (resolved) {
    return resolved;
  }
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  return QRCode.toDataURL(trimmed, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 320,
  });
}
