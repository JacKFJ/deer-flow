import { describe, expect, it } from "@rstest/core";

import {
  buildWechatQrImageSrc,
  resolveWechatQrImageSrc,
} from "@/core/channels/wechat-qr";

describe("resolveWechatQrImageSrc", () => {
  it("returns null for empty values", () => {
    expect(resolveWechatQrImageSrc("")).toBeNull();
    expect(resolveWechatQrImageSrc(undefined)).toBeNull();
  });

  it("keeps data urls unchanged", () => {
    expect(resolveWechatQrImageSrc("data:image/png;base64,abc")).toBe(
      "data:image/png;base64,abc",
    );
  });

  it("wraps raw base64 png payloads as data urls", () => {
    expect(resolveWechatQrImageSrc("abc123")).toBe(
      "data:image/png;base64,abc123",
    );
  });

  it("treats http urls as qr payloads instead of direct image sources", () => {
    expect(resolveWechatQrImageSrc("https://example.com/qr")).toBeNull();
  });
});

describe("buildWechatQrImageSrc", () => {
  it("keeps data urls unchanged", async () => {
    await expect(
      buildWechatQrImageSrc("data:image/png;base64,abc"),
    ).resolves.toBe("data:image/png;base64,abc");
  });

  it("generates a data url for qr payload urls", async () => {
    await expect(
      buildWechatQrImageSrc("https://example.com/qr"),
    ).resolves.toMatch(/^data:image\/png;base64,/);
  });
});
