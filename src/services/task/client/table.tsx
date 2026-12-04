import { useState } from "react";
import { AsyncResult } from "effect/reactivity";
import { CheckCircle2, Circle, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { useAtomSet } from "@effect/atom-react";

import {
  DataTable,
  type DataTableColDef,
  type DataTableProps,
  type DataTableRowAction,
} from "@krak-stack/registry/data-table/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { m } from "@/paraglide/messages";
import { useOrganizationId } from "@/services/auth/client/organization";

import { TaskDialog } from "./form";
import {
  deleteTaskAtom,
  updateTaskAtom,
  useTasksAtom,
  type Task,
} from "./atom";

type TaskTableProps = Pick<DataTableProps<Task>, "onStateChange" | "state">;

export function TaskTable({ onStateChange, state }: TaskTableProps) {
  const tasksResult = useTasksAtom();
  const organizationId = useOrganizationId();
  const updateTask = useAtomSet(updateTaskAtom(organizationId));
  const deleteTask = useAtomSet(deleteTaskAtom(organizationId));
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const tasks = AsyncResult.match(tasksResult, {
    onInitial: () => [],
    onFailure: () => [],
    onSuccess: ({ value }) => Array.from(value),
  });
  const status = AsyncResult.match(tasksResult, {
    onInitial: () => ({ loading: true }),
    onFailure: () => ({ error: m.tasks_load_error() }),
    onSuccess: () => ({}),
  });

  const columnDefs: DataTableColDef<Task>[] = [
    {
      field: "title",
      headerName: m.tasks_table_task(),
      searchable: true,
      sortable: true,
      cellRenderer: ({ data }) => (
        <div className="flex min-w-52 flex-col gap-1">
          <span className="font-medium">{data.title}</span>
          {data.description ? (
            <span className="text-muted-foreground line-clamp-2 text-sm">
              {data.description}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      field: "completed",
      headerName: m.tasks_table_status(),
      sortable: true,
      valueGetter: ({ data }) => String(data.completed),
      type: "text",
      display: "badge",
      typeOptions: {
        options: [
          {
            value: "true",
            label: m.tasks_status_done(),
            variant: "default",
            icon: <CheckCircle2 />,
          },
          {
            value: "false",
            label: m.tasks_status_open(),
            variant: "secondary",
            icon: <Circle />,
          },
        ],
      },
    },
    {
      field: "updatedAt",
      headerName: m.tasks_table_updated(),
      sortable: true,
      type: "dateTime",
    },
  ];

  const rowActions: DataTableRowAction<Task>[] = [
    {
      name: m.tasks_action_edit(),
      icon: <Pencil />,
      onClick: setEditingTask,
    },
    {
      name: m.tasks_action_complete(),
      icon: <CheckCircle2 />,
      visible: (task: Task) => !task.completed,
      onClick: (task: Task) => {
        updateTask({
          params: { id: task.id },
          payload: { completed: true },
        });
      },
    },
    {
      name: m.tasks_action_reopen(),
      icon: <RotateCcw />,
      visible: (task: Task) => task.completed,
      onClick: (task: Task) => {
        updateTask({
          params: { id: task.id },
          payload: { completed: false },
        });
      },
    },
    {
      name: m.tasks_action_delete(),
      icon: <Trash2 />,
      variant: "destructive",
      onClick: setDeletingTask,
    },
  ];

  const confirmDelete = () => {
    if (!deletingTask) return;

    deleteTask({
      params: { id: deletingTask.id },
    });
    setDeletingTask(null);
  };

  return (
    <>
      <DataTable
        columnDefs={columnDefs}
        rowData={tasks}
        getRowId={(task) => task.id}
        status={status}
        features={{
          export: { baseName: "tasks" },
          gallery: false,
          rowActions: { items: rowActions },
        }}
        onRowClicked={setEditingTask}
        onStateChange={onStateChange}
        state={state}
      />

      {editingTask ? (
        <TaskDialog
          task={editingTask}
          open
          onOpenChange={(open) => {
            if (!open) setEditingTask(null);
          }}
        />
      ) : null}

      <AlertDialog
        open={Boolean(deletingTask)}
        onOpenChange={(open) => !open && setDeletingTask(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.tasks_delete_title()}</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingTask
                ? m.tasks_delete_description({ title: deletingTask.title })
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{m.tasks_cancel()}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              {m.tasks_action_delete()}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
