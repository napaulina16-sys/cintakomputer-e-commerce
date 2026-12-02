import { describe, expect, it } from "vitest";

import { profilePhotoError } from "@/lib/profile-photo";

describe("profile photos", () => {
  it("accepts JPG, PNG, and WebP photos", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(profilePhotoError({ type, size: 1000 })).toBeNull();
    }
  });
  it("rejects non-photo formats", () => {
    expect(profilePhotoError({ type: "image/svg+xml", size: 1000 })).not.toBeNull();
  });
  it("allows up to 5 MB and rejects larger photos", () => {
    expect(profilePhotoError({ type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
    expect(profilePhotoError({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).not.toBeNull();
  });
});