import { Context, Effect, Layer } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import {
  OwnedTaskCreateSchema,
  OwnedTaskSchema,
  OwnedTaskUpdateSchema,
  OwnedTaskDeleteSchema,
  TaskOwnerSchema,
  TaskSchema,
} from "./schema";

export class Tasks extends Context.Service<Tasks>()("Tasks", {
  make: Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;

    const find = SqlSchema.findAll({
      Request: TaskOwnerSchema,
      Result: TaskSchema,
      execute: ({ organizationId }) => sql`
        SELECT id, user_id, organization_id, title, description, completed, created_at, updated_at
        FROM tasks WHERE organization_id = ${organizationId} ORDER BY created_at
      `,
    });
    const findOne = SqlSchema.findOneOption({
      Request: OwnedTaskSchema,
      Result: TaskSchema,
      execute: ({ id, organizationId }) => sql`
        SELECT id, user_id, organization_id, title, description, completed, created_at, updated_at
        FROM tasks WHERE id = ${id} AND organization_id = ${organizationId} LIMIT 1
      `,
    });
    const create = Effect.fn("Tasks.create")(function* (
      input: typeof OwnedTaskCreateSchema.Type,
    ) {
      return yield* SqlSchema.findOne({
        Request: OwnedTaskCreateSchema,
        Result: TaskSchema,
        execute: ({ organizationId, member, payload }) => sql`
        INSERT INTO tasks (user_id, organization_id, title, description)
        VALUES (${member?.id ?? null}, ${organizationId}, ${payload.title}, ${payload.description ?? null})
        RETURNING id, user_id, organization_id, title, description, completed, created_at, updated_at
      `,
      })(input);
    });

    const update = Effect.fn("Tasks.update")(function* (
      input: typeof OwnedTaskUpdateSchema.Type,
    ) {
      return yield* SqlSchema.findOneOption({
        Request: OwnedTaskUpdateSchema,
        Result: TaskSchema,
        execute: ({ organizationId, id, payload }) => sql`
        UPDATE tasks SET ${sql.update({ ...payload, updatedAt: new Date() })}
        WHERE id = ${id} AND organization_id = ${organizationId}
        RETURNING id, user_id, organization_id, title, description, completed, created_at, updated_at
      `,
      })(input);
    });

    const deleteTask = Effect.fn("Tasks.delete")(function* (
      input: typeof OwnedTaskDeleteSchema.Type,
    ) {
      return yield* SqlSchema.findOneOption({
        Request: OwnedTaskDeleteSchema,
        Result: TaskSchema,
        execute: ({ organizationId, id }) => sql`
        DELETE FROM tasks WHERE id = ${id} AND organization_id = ${organizationId}
        RETURNING id, user_id, organization_id, title, description, completed, created_at, updated_at
      `,
      })(input);
    });
    return { find, findOne, create, update, delete: deleteTask };
  }),
}) {
  static readonly baseLayer = Layer.effect(this, this.make);
  static readonly layer = this.baseLayer;
}
