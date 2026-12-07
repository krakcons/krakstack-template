import { describe, expect, it } from "@effect/vitest";
import { CurrentActor, withPolicy } from "@krak-stack/registry/access";
import { Effect } from "effect";
import { Access } from "./access";
import { requireOrganization } from "./organization";

describe("organization authorization", () => {
  it.effect("permits only the verified active organization", () =>
    Effect.gen(function* () {
      expect(yield* requireOrganization("org-a")).toBe("org-a");
      expect((yield* Effect.exit(requireOrganization("org-b")))._tag).toBe("Failure");
    }).pipe(Effect.provideService(CurrentActor, Access.actorForUser({
      userId: "member",
      organizationId: "org-a",
      roles: ["member"],
    }))),
  );

  it.effect("rejects a missing organization or task permission", () =>
    Effect.gen(function* () {
      for (const actor of [
        Access.actorForUser({ userId: "member", organizationId: null, roles: ["member"] }),
        Access.actorForUser({ userId: "support", organizationId: "org-a", roles: ["support"] }),
      ]) {
        const result = yield* requireOrganization("org-a").pipe(
          withPolicy(Access.permission("tasks:update")),
          Effect.provideService(CurrentActor, actor),
          Effect.result,
        );
        expect(result._tag).toBe("Failure");
      }
    }),
  );
});
