import { describe, expect, it } from "vitest";
import { packageName } from "./index.js";

describe("@fwriend/desktop", () => {
  it("exports its own package name", () => {
    expect(packageName).toBe("@fwriend/desktop");
  });
});
