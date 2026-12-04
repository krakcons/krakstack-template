import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Story } from "effect/ui/testing";
import { WorkspaceTasks } from "./workspace";

it.effect("closes an untouched task form without confirmation", () =>
  Effect.gen(function* () {
    const story = yield* Story.make(WorkspaceTasks, { organizationId: "test" });
    story.loaded("tasks", []);
    story.send({ _tag: "Create" }).send({ _tag: "Close" });
    expect(story.model.editor).toBeNull();
    expect(story.model.confirmingDiscard).toBe(false);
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
