import { expect, test } from "vitest";

import { cn } from "@/lib/utils";

test("component overrides replace conflicting utilities and preserve unrelated classes", () => {
  expect(cn("rounded-full px-2", { hidden: false }, "px-4")).toBe("rounded-full px-4");
});
