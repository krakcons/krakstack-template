import { expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Story } from "effect/ui/testing";
import { MutateTask, WorkspaceTasks } from "./workspace";

it.effect("closes an untouched task form without confirmation", () =>
  Effect.gen(function* () {
    const story = yield* Story.make(WorkspaceTasks, { organizationId: "test" });
    story.loaded("tasks", []);
    story.send({ _tag: "Create" }).send({ _tag: "Close" });
    expect(story.model.editor).toBeNull();
    expect(story.model.confirmingDiscard).toBe(false);
  }),
);

it.effect("keeps the draft after a failed create and closes the editor after retry", () =>
  Effect.gen(function* () {
    const story = yield* Story.make(WorkspaceTasks, { organizationId: "test" });
    const fields = { title: "Write tests", description: "" };
    const tasks = () => Option.getOrThrow(AsyncResult.value(story.queries.tasks));
    story.loaded("tasks", []).send({ _tag: "Create" }).send({ _tag: "Submit", fields });
    story.expectExact(MutateTask);

    story.fail(MutateTask, new Error("Offline"));
    expect(tasks()).toEqual([]);
    expect(story.model).toMatchObject({ fields, failed: true, pending: false });

    story.send({ _tag: "Submit", fields });
    story.expectExact(MutateTask);
    expect(story.model).toMatchObject({ failed: false, pending: true });
    story.resolve(MutateTask, true).loaded("tasks", [{
      id: "saved-task",
      organizationId: "test",
      userId: "user",
      title: fields.title,
      description: null,
      completed: false,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    }]);
    expect(tasks()).toMatchObject([{ id: "saved-task" }]);
    expect(story.model.editor).toBeNull();
  }),
);

it.effect("keeps an unsaved draft until the user confirms discard", () =>
  Effect.gen(function* () {
    const story = yield* Story.make(WorkspaceTasks, { organizationId: "test" });
    story.loaded("tasks", []);
    story.send({ _tag: "Create" }).send({
      _tag: "Input",
      name: "description",
      value: "Unsaved notes",
    });
    story.send({ _tag: "Close" });
    expect(story.model.confirmingDiscard).toBe(true);
    story.send({ _tag: "KeepEditing" });
    expect(story.model.confirmingDiscard).toBe(false);
    expect(story.model.fields.description).toBe("Unsaved notes");
    story.send({ _tag: "Close" }).send({ _tag: "Discard" });
    expect(story.model.editor).toBeNull();
    expect(story.model.confirmingDiscard).toBe(false);
  }),
);
