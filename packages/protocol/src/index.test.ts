import { describe, expect, it } from "vitest";
import { packageName } from "./index.js";

describe("@fwriend/protocol", () => {
  it("exports its own package name", () => {
    expect(packageName).toBe("@fwriend/protocol");
  });
});
