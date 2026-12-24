import { describe, expect, it } from "vitest";
import { packageName } from "./index.js";

describe("@fwriend/agentd", () => {
  it("exports its own package name", () => {
    expect(packageName).toBe("@fwriend/agentd");
  });
});
