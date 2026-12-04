import {
  DataTable,
  DataTableEvents,
} from "@krak-stack/registry/data-table/html";
import { Button } from "@/components/effectcn/button";
import {
  AlertDialogBackdrop,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogViewport,
} from "@/components/effectcn/alert-dialog";
import {
  DialogBackdrop,
  DialogCloseIcon,
  DialogDescription,
  DialogHeader,
  DialogPopup,
  DialogTitle,
  DialogViewport,
} from "@/components/effectcn/dialog";
import { UnsavedChangesGuard } from "@krak-stack/registry/unsaved-changes-guard/html";
import { Effect, Option, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { AlertDialog, Dialog } from "effect/ui/kit";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";
import { appApiClient } from "@/lib/api-client";
import { TaskSchema, CreateTaskSchema } from "../schema";
import { taskDialogButtons, TaskFields, taskFields, taskPayload } from "./form";

const Editor = UiSchema.TaggedEnum({
  Create: {},
  Edit: { task: TaskSchema },
  Delete: { task: TaskSchema },
});

const hasUnsavedChanges = (
  editor: typeof Editor.Type | null,
  fields: typeof TaskFields.Type,
) =>
  (editor?._tag === "Create" || editor?._tag === "Edit") &&
  (fields.title !== (editor._tag === "Edit" ? editor.task.title : "") ||
    fields.description !==
      (editor._tag === "Edit" ? (editor.task.description ?? "") : ""));

const Operation = UiSchema.TaggedEnum({
  Create: { payload: CreateTaskSchema },
  Edit: { id: Schema.String, payload: CreateTaskSchema },
  Toggle: { id: Schema.String, completed: Schema.Boolean },
  Delete: { id: Schema.String },
});

const Message = UiSchema.TaggedEnum({
  Create: {},
  Close: {},
  KeepEditing: {},
  Discard: {},
  Input: {
    name: Schema.Literals(["title", "description"]),
    value: Schema.String,
  },
  Submit: { fields: TaskFields },
  Table: { event: DataTableEvents },
  Saved: {},
  Failed: {},
});

const organizationArgs = { organizationId: Schema.String };
class Tasks extends Query.Service<Tasks>()("Workspace/Tasks", {
  args: organizationArgs,
  success: Schema.Array(TaskSchema),
  error: Schema.Defect(),
  staleTime: "30 seconds",
  persist: false,
}) {
  static readonly layer = this.toLayer((params) =>
    Effect.flatMap(appApiClient, (client) =>
      client.tasks.listTasks({ params }),
    ),
  );
}

const RefreshTasks = Command.make(
  "Workspace/RefreshTasks",
  { args: organizationArgs },
  (args) => Tasks.invalidate(args).pipe(Effect.as(Component.noop)),
);

export class MutateTask extends Command.Service<MutateTask>()(
  "Workspace/MutateTask",
  {
    args: {
      ...organizationArgs,
      operation: Operation,
      issuedAt: Schema.DateFromString,
    },
    success: Schema.Boolean,
    error: Schema.Defect(),
    optimistic: ({ organizationId, operation, issuedAt }) => [
      Tasks.patch({ organizationId }, (tasks) => {
        switch (operation._tag) {
          case "Create":
            return [
              {
                id: "optimistic-new-task",
                userId: "optimistic",
                organizationId,
                title: operation.payload.title,
                description: operation.payload.description ?? null,
                completed: false,
                createdAt: issuedAt,
                updatedAt: issuedAt,
              },
              ...tasks,
            ];
          case "Edit":
            return tasks.map((task) =>
              task.id === operation.id
                ? {
                    ...task,
                    title: operation.payload.title,
                    description: operation.payload.description ?? null,
                    updatedAt: issuedAt,
                  }
                : task,
            );
          case "Toggle":
            return tasks.map((task) =>
              task.id === operation.id
                ? {
                    ...task,
                    completed: operation.completed,
                    updatedAt: issuedAt,
                  }
                : task,
            );
          case "Delete":
            return tasks.filter((task) => task.id !== operation.id);
        }
      }),
    ],
  },
) {
  static readonly layer = this.toLayer(({ organizationId, operation }) =>
    Effect.gen(function* () {
      const { tasks } = yield* appApiClient;
      switch (operation._tag) {
        case "Create":
          return yield* tasks.createTask({
            params: { organizationId },
            payload: operation.payload,
          });
        case "Edit":
        case "Toggle":
          return yield* tasks.updateTask({
            params: { organizationId, id: operation.id },
            payload:
              operation._tag === "Toggle"
                ? { completed: operation.completed }
                : {
                    title: operation.payload.title,
                    description: operation.payload.description ?? null,
                  },
          });
        case "Delete":
          return yield* tasks.deleteTask({
            params: { organizationId, id: operation.id },
          });
      }
    }).pipe(Effect.as(true)),
  );
}

const mutateTask = (organizationId: string, operation: typeof Operation.Type) =>
  MutateTask.make({ organizationId, operation, issuedAt: new Date() }).pipe(
    Command.match({ onFailure: Message.Failed, onSuccess: Message.Saved }),
    Command.afterRefetch("5 seconds"),
  );

export const WorkspaceTasks = Html.component({
  name: "TasksPage",
  props: Schema.Struct({ organizationId: Schema.String }),
  model: Schema.Struct({
    editor: Schema.NullOr(Editor),
    fields: TaskFields,
    pending: Schema.Boolean,
    invalid: Schema.Boolean,
    failed: Schema.Boolean,
    confirmingDiscard: Schema.Boolean,
  }),
  message: Message,
  queries: {
    tasks: {
      query: Tasks,
      args: ({ props }) => ({ organizationId: props.organizationId }),
    },
  },
  restore: false,
}).make({
  init: () => ({
    editor: null,
    fields: { title: "", description: "" },
    pending: false,
    invalid: false,
    failed: false,
    confirmingDiscard: false,
  }),
  update: {
    Create: ($) =>
      $.model.pending
        ? $.model
        : $.evolve({
            editor: Editor.Create(),
            fields: { title: "", description: "" },
            invalid: false,
            failed: false,
          }),
    Close: ($) =>
      $.model.pending
        ? $.model
        : hasUnsavedChanges($.model.editor, $.model.fields)
          ? $.evolve({ confirmingDiscard: true })
          : $.evolve({ editor: null, invalid: false, failed: false }),
    KeepEditing: ($) => $.evolve({ confirmingDiscard: false }),
    Discard: ($) =>
      $.model.confirmingDiscard
        ? $.evolve({
            editor: null,
            confirmingDiscard: false,
            invalid: false,
            failed: false,
          })
        : $.model,
    Input: ($, { name, value }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            fields: { ...$.model.fields, [name]: value },
            invalid: name === "title" ? false : $.model.invalid,
          }),
    Table: ($, { event }) => {
      const organizationId = $.props.organizationId;
      if (event._tag === "RefreshRequested")
        return $.run(RefreshTasks.make({ organizationId }));
      if (
        $.model.pending ||
        (event._tag !== "RowActionRequested" && event._tag !== "RowActivated")
      )
        return $.model;

      const task = AsyncResult.getOrElse($.queries.tasks, () => []).find(
        ({ id }) => id === event.rowId,
      );
      if (!task || task.id.startsWith("optimistic-")) return $.model;
      const action = event._tag === "RowActivated" ? "edit" : event.actionId;
      switch (action) {
        case "edit":
          return $.evolve({
            editor: Editor.Edit({ task }),
            fields: { title: task.title, description: task.description ?? "" },
            invalid: false,
            failed: false,
          });
        case "delete":
          return $.evolve({
            editor: Editor.Delete({ task }),
            invalid: false,
            failed: false,
          });
        case "toggle":
          return $.evolve({ pending: true, failed: false }).run(
            mutateTask(
              organizationId,
              Operation.Toggle({
                id: task.id,
                completed: !task.completed,
              }),
            ),
          );
        default:
          return $.model;
      }
    },
    Submit: ($, { fields }) => {
      const { editor, pending } = $.model;
      if (
        !editor ||
        pending ||
        (editor._tag !== "Create" &&
          editor.task.organizationId !== $.props.organizationId)
      )
        return $.model;
      let operation: typeof Operation.Type;
      if (editor._tag === "Delete") {
        operation = Operation.Delete({ id: editor.task.id });
      } else {
        const payload = taskPayload(fields);
        if (Option.isNone(payload))
          return $.evolve({ invalid: true, failed: false });
        operation =
          editor._tag === "Edit"
            ? Operation.Edit({ id: editor.task.id, payload: payload.value })
            : Operation.Create({ payload: payload.value });
      }
      return $.evolve({
        fields,
        pending: true,
        invalid: false,
        failed: false,
      }).run(mutateTask($.props.organizationId, operation));
    },
    Saved: ($) =>
      $.evolve({ editor: null, pending: false, invalid: false, failed: false }),
    Failed: ($) => $.evolve({ pending: false, failed: true }),
  },
  view: (h, model): View.Content<typeof Message.Type, never> => {
    const tasks = AsyncResult.getOrElse(h.queries.tasks, () => []);
    const editor = model.editor;
    const deleting = editor?._tag === "Delete";
    const editing = editor?._tag === "Edit";
    const dirty = hasUnsavedChanges(editor, model.fields);
    const title = deleting
      ? m.tasks_delete_title()
      : editing
        ? m.tasks_edit_title()
        : m.tasks_create_title();
    return Dialog(h, {
      props: {
        open: editor !== null,
        disablePointerDismissal: deleting || model.pending,
      },
      onEmit: (event) =>
        event._tag === "RequestedClose"
          ? deleting || model.confirmingDiscard
            ? undefined
            : Message.Close()
          : event._tag === "RequestedOpen"
            ? Message.Create()
            : undefined,
      view: (dialog): View.Content<typeof Message.Type, never> =>
        h.section.class("grid min-w-0 gap-4").children(
          UnsavedChangesGuard(h, {
            props: { dirty, locale: getLocale(), protectBeforeUnload: true },
          }),
          h.header
            .class("flex flex-wrap items-end justify-between gap-4")
            .children(
              h.div
                .class("space-y-1")
                .children(
                  h.h1
                    .class("text-2xl font-semibold tracking-tight")
                    .children(m.admin_title()),
                  h.p
                    .class("text-sm text-muted-foreground")
                    .children(m.admin_description()),
                ),
              Button(h, {
                element: dialog.trigger(h.button),
                props: { disabled: model.pending },
              }).children(m.tasks_create()),
            ),
          !editor &&
            model.failed &&
            h.p
              .class("text-sm text-destructive")
              .attr("role", "alert")
              .children(m.tasks_mutation_error()),
          // SAFETY: The registry declaration widens the HTML DataTable's host-only
          // requirements to any. The table uses no additional app services.
          DataTable(h, {
            props: {
              label: m.admin_title(),
              locale: getLocale(),
              rowActivation: true,
              status: {
                loading: AsyncResult.isInitial(h.queries.tasks),
                error: AsyncResult.isFailure(h.queries.tasks)
                  ? m.tasks_load_error()
                  : undefined,
                empty: m.table_empty(),
              },
              features: { refresh: true, export: { baseName: "tasks" } },
              columnDefs: [
                {
                  id: "title",
                  headerName: m.tasks_table_task(),
                  type: "reference",
                  searchable: true,
                  sortable: true,
                },
                {
                  id: "completed",
                  headerName: m.tasks_table_status(),
                  type: "text",
                  display: "badge",
                  sortable: true,
                  typeOptions: {
                    options: [
                      {
                        value: "true",
                        label: m.tasks_status_done(),
                        variant: "default",
                      },
                      {
                        value: "false",
                        label: m.tasks_status_open(),
                        variant: "secondary",
                      },
                    ],
                  },
                },
                {
                  id: "updatedAt",
                  headerName: m.tasks_table_updated(),
                  type: "dateTime",
                  sortable: true,
                },
              ],
              rowData: tasks.map((task) => ({
                id: task.id,
                label: task.title,
                cells: {
                  title: {
                    label: task.title,
                    description: task.description ?? "",
                  },
                  completed: String(task.completed),
                  updatedAt: task.updatedAt.toISOString(),
                },
                actions: task.id.startsWith("optimistic-")
                  ? []
                  : [
                      {
                        id: "edit",
                        name: m.tasks_action_edit(),
                        disabled: model.pending,
                      },
                      {
                        id: "toggle",
                        name: task.completed
                          ? m.tasks_action_reopen()
                          : m.tasks_action_complete(),
                        disabled: model.pending,
                      },
                      {
                        id: "delete",
                        name: m.tasks_action_delete(),
                        variant: "destructive",
                        disabled: model.pending,
                      },
                    ],
              })),
            },
            onEmit: (event) => Message.Table({ event }),
          }) as View.Content<typeof Message.Type, never>,
          dialog.portal(h.div)?.children(
            DialogBackdrop(h, dialog, { class: "z-50" }),
            editor &&
              DialogViewport(h, dialog, { class: "z-50" }).children(
                DialogPopup(h, dialog, {
                  class: "max-h-[90dvh] max-w-lg overflow-y-auto",
                })
                  .attr("role", deleting ? "alertdialog" : "dialog")
                  .children(
                    !deleting &&
                      DialogCloseIcon(h, dialog, {
                        label: m.tasks_close(),
                        disabled: model.pending,
                      }),
                    DialogHeader(h).children(
                      DialogTitle(h, dialog).children(title),
                      DialogDescription(h, dialog).children(
                        deleting
                          ? m.tasks_delete_description({
                              title: editor.task.title,
                            })
                          : editing
                            ? m.tasks_edit_description()
                            : m.tasks_create_description(),
                      ),
                    ),
                    h.form
                      .class("grid gap-4")
                      .attrs({
                        novalidate: "",
                        "aria-busy": model.pending ? "true" : "false",
                      })
                      .on("submit", ({ fields }) =>
                        Message.Submit({
                          fields: {
                            title: fields.title ?? "",
                            description: fields.description ?? "",
                          },
                        }),
                      )
                      .children(
                        !deleting &&
                          taskFields(h, model.fields, {
                            ...model,
                            onInput: (name, value) =>
                              Message.Input({ name, value }),
                          }),
                        model.failed &&
                          h.p
                            .class("text-sm text-destructive")
                            .attr("role", "alert")
                            .children(m.tasks_mutation_error()),
                        taskDialogButtons(h, {
                          close: Message.Close(),
                          pending: model.pending,
                          destructive: deleting,
                          submitLabel: deleting
                            ? m.tasks_action_delete()
                            : editing
                              ? m.tasks_save()
                              : m.tasks_create(),
                        }),
                      ),
                    AlertDialog(h, {
                      props: { open: model.confirmingDiscard },
                      onEmit: {
                        RequestedClose: () => Message.KeepEditing(),
                        RequestedOpen: () => undefined,
                        Settled: () => undefined,
                      },
                      view: (confirmation) =>
                        h.div.children(
                          confirmation.portal(h.div)?.children(
                            AlertDialogBackdrop(h, confirmation)?.class(
                              "z-[60]",
                            ),
                            AlertDialogViewport(h, confirmation)
                              .class("z-[60]")
                              .children(
                                AlertDialogPopup(h, confirmation).children(
                                  AlertDialogTitle(h, confirmation).children(
                                    m.tasks_discard_title(),
                                  ),
                                  AlertDialogDescription(
                                    h,
                                    confirmation,
                                  ).children(m.tasks_discard_description()),
                                  AlertDialogFooter(h).children(
                                    Button(h, {
                                      variant: "outline",
                                      element: confirmation.initialFocus(
                                        h.button,
                                      ),
                                      onPress: Message.KeepEditing(),
                                    }).children(m.tasks_keep_editing()),
                                    Button(h, {
                                      variant: "destructive",
                                      onPress: Message.Discard(),
                                    }).children(m.tasks_discard()),
                                  ),
                                ),
                              ),
                          ),
                        ),
                    }),
                  ),
              ),
          ),
        ),
    });
  },
});

export const TasksPage = Component.provide(WorkspaceTasks, [
  Tasks.layer,
  MutateTask.layer,
]);
