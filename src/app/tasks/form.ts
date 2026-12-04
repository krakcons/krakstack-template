import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { Schema } from "effect";
import type { Html } from "effect/ui/html";
import { Field } from "effect/ui/kit";
import { m } from "@/paraglide/messages";
import { CreateTaskSchema } from "@/services/task/schema";

export const TaskFields = Schema.Struct({
  title: Schema.String,
  description: Schema.String,
}).annotate({ identifier: "TaskFields" });

export const taskPayload = (fields: typeof TaskFields.Type) =>
  Schema.decodeOption(CreateTaskSchema)({
    title: fields.title.trim(),
    description: fields.description.trim() || undefined,
  });

export const taskFields = <Msg>(
  h: Html.H<Msg>,
  defaults: typeof TaskFields.Type,
  options: {
    pending: boolean;
    invalid: boolean;
    onInput: (name: keyof typeof TaskFields.Type, value: string) => Msg;
  },
) =>
  h.div.class("grid gap-4").children(
    Field(h, {
      key: "title",
      props: { disabled: options.pending, invalid: options.invalid },
      view: (field) =>
        FieldRoot(h, field).children(
          FieldLabel(h, field).children(m.tasks_title_label()),
          field.control(
            h.input
              .class(inputVariants())
              .attrs({
                name: "title",
                value: defaults.title,
                placeholder: m.tasks_title_placeholder(),
                autofocus: "",
                required: "",
              })
              .on("input", ({ value }) => options.onInput("title", value)),
          ),
          options.invalid &&
            FieldError(h, field)?.children(m.tasks_title_required()),
        ),
    }),
    Field(h, {
      key: "description",
      props: { disabled: options.pending },
      view: (field) =>
        FieldRoot(h, field).children(
          FieldLabel(h, field).children(m.tasks_description_label()),
          field.control(
            h.textarea
              .class(inputVariants({ class: "h-auto min-h-24 py-2" }))
              .attrs({
                name: "description",
                placeholder: m.tasks_description_placeholder(),
              })
              .value(defaults.description)
              .on("input", ({ value }) =>
                options.onInput("description", value),
              ),
          ),
        ),
    }),
  );

export const taskDialogButtons = <Msg>(
  h: Html.H<Msg>,
  options: {
    close: Msg;
    submitLabel: string;
    pending: boolean;
    destructive: boolean;
  },
) =>
  h.footer.class("flex justify-end gap-2").children(
    Button(h, {
      variant: "outline",
      props: { type: "button", disabled: options.pending },
      onPress: options.close,
    }).children(m.tasks_cancel()),
    Button(h, {
      variant: options.destructive ? "destructive" : "default",
      props: { type: "submit", disabled: options.pending },
      loading: options.pending,
    }).children(options.submitLabel),
  );
