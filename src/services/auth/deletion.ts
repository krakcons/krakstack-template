import type {
  AccountDeletionData,
  OrganizationDeletionData,
} from "@krak-stack/auth/schema";
import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export const onDeleteUser = Effect.fn("Auth.onDeleteUser")(function* ({
  userId,
}: typeof AccountDeletionData.Type) {
  const sql = yield* SqlClient.SqlClient;
  // Tasks belong to the organization, not their former human creator.
  yield* sql`UPDATE tasks SET user_id = NULL WHERE user_id = ${userId}`;
});

export const onDeleteOrganization = Effect.fn("Auth.onDeleteOrganization")(
  function* ({ organizationId }: typeof OrganizationDeletionData.Type) {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`DELETE FROM tasks WHERE organization_id = ${organizationId}`;
  },
);
