import { describe, expect, it } from "@effect/vitest";
import { Option } from "effect";
import { taskPayload } from "./form";

describe("task form payload", () => {
  it("rejects a whitespace-only title", () => {
    expect(
      Option.isNone(taskPayload({ title: " \t", description: "notes" })),
    ).toBe(true);
  });

  it("normalizes values before sending them to the API", () => {
    expect(
      Option.getOrThrow(
        taskPayload({ title: " Plan launch ", description: " Steps " }),
      ),
    ).toEqual({ title: "Plan launch", description: "Steps" });
    expect(
      Option.getOrThrow(
        taskPayload({ title: "Plan launch", description: "  " }),
      ).description,
    ).toBeUndefined();
  });
});
