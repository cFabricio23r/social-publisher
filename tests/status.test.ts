import { describe, expect, it } from "vitest";
import { derivePostStatus, prepareTargetsForRetry } from "@/lib/domain/status";

describe("derivePostStatus", () => {
  it("returns published when every target is published", () => {
    expect(derivePostStatus([{ status: "published" }, { status: "published" }])).toBe("published");
  });

  it("returns partial when at least one target published and another failed", () => {
    expect(derivePostStatus([{ status: "published" }, { status: "failed" }])).toBe("partial");
  });

  it("returns failed when every target failed", () => {
    expect(derivePostStatus([{ status: "failed" }, { status: "failed" }])).toBe("failed");
  });

  it("keeps active posts processing while targets are pending or processing", () => {
    expect(derivePostStatus([{ status: "published" }, { status: "pending" }])).toBe("processing");
    expect(derivePostStatus([{ status: "processing" }, { status: "failed" }])).toBe("processing");
  });
});

describe("prepareTargetsForRetry", () => {
  const targets = [
    { id: "facebook-target", status: "failed" as const, attempts: 1 },
    { id: "instagram-target", status: "published" as const, attempts: 1 }
  ];

  it("only resets failed targets", () => {
    expect(prepareTargetsForRetry(targets)).toEqual([
      { id: "facebook-target", status: "pending", attempts: 1 },
      { id: "instagram-target", status: "published", attempts: 1 }
    ]);
  });

  it("only resets selected failed targets", () => {
    expect(prepareTargetsForRetry(targets, ["instagram-target"])).toEqual(targets);
    expect(prepareTargetsForRetry(targets, ["facebook-target"])[0].status).toBe("pending");
  });
});
