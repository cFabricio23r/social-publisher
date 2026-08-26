import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("scheduled post locking SQL", () => {
  it("uses row locking with skip locked for duplicate publish prevention", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/0001_initial.sql"), "utf8");

    expect(sql).toContain("claim_scheduled_posts");
    expect(sql.toLowerCase()).toContain("for update skip locked");
    expect(sql).toContain("status = 'scheduled'");
    expect(sql).toContain("status = 'processing'");
  });
});
