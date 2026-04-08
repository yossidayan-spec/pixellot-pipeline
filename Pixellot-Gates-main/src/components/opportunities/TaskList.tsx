"use client";

import { useState } from "react";
import { TaskStatusBadge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Avatar } from "@/components/ui/Avatar";
import { TASK_STATUS_LABELS } from "@/types";
import type { Task, TaskStatus, User } from "@/types";
import { Plus, Trash2, Save, X, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

interface TaskListProps {
  opportunityId: string;
  tasks: Task[];
  users: Pick<User, "id" | "name" | "email">[];
  canEdit: boolean;
  onUpdate: () => void;
}

interface TaskFormData {
  taskName: string;
  status: TaskStatus;
  ownerId: string;
  notes: string;
}

interface TaskFormFieldsProps {
  form: TaskFormData;
  onChange: (f: TaskFormData) => void;
  users: Pick<User, "id" | "name" | "email">[];
}

function TaskFormFields({ form, onChange, users }: TaskFormFieldsProps) {
  return (
    <div className="space-y-3 bg-gray-50 rounded-xl p-4 border border-gray-200">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="label">Task Name *</label>
          <input
            type="text"
            value={form.taskName}
            onChange={(e) => onChange({ ...form, taskName: e.target.value })}
            placeholder="Describe the task..."
            className="input-field"
          />
        </div>
        <div>
          <label className="label">Status</label>
          <select
            value={form.status}
            onChange={(e) => onChange({ ...form, status: e.target.value as TaskStatus })}
            className="input-field"
          >
            {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((s) => (
              <option key={s} value={s}>{TASK_STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="label">Owner</label>
          <select
            value={form.ownerId}
            onChange={(e) => onChange({ ...form, ownerId: e.target.value })}
            className="input-field"
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Notes</label>
          <input
            type="text"
            value={form.notes}
            onChange={(e) => onChange({ ...form, notes: e.target.value })}
            placeholder="Optional notes..."
            className="input-field"
          />
        </div>
      </div>
    </div>
  );
}

const emptyForm: TaskFormData = { taskName: "", status: "NOT_STARTED", ownerId: "", notes: "" };

export function TaskList({ opportunityId, tasks, users, canEdit, onUpdate }: TaskListProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newTask, setNewTask] = useState<TaskFormData>(emptyForm);
  const [editTask, setEditTask] = useState<TaskFormData>(emptyForm);

  function startEdit(task: Task) {
    setEditingId(task.id);
    setEditTask({
      taskName: task.taskName,
      status: task.status,
      ownerId: task.ownerId || "",
      notes: task.notes || "",
    });
  }

  async function handleAdd() {
    if (!newTask.taskName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/opportunities/${opportunityId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskName: newTask.taskName.trim(),
          status: newTask.status,
          ownerId: newTask.ownerId || null,
          notes: newTask.notes || null,
        }),
      });
      if (res.ok) {
        toast.success("Task added");
        setNewTask(emptyForm);
        setShowAddForm(false);
        onUpdate();
      } else {
        const d = await res.json();
        toast.error(d.error || "Failed to add task");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(taskId: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/opportunities/${opportunityId}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskName: editTask.taskName.trim(),
          status: editTask.status,
          ownerId: editTask.ownerId || null,
          notes: editTask.notes || null,
        }),
      });
      if (res.ok) {
        toast.success("Task updated");
        setEditingId(null);
        onUpdate();
      } else {
        const d = await res.json();
        toast.error(d.error || "Failed to update task");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/opportunities/${opportunityId}/tasks/${deleteId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Task deleted");
        onUpdate();
      }
    } catch {
      toast.error("Network error");
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  }

  async function handleStatusToggle(task: Task) {
    const nextStatus: TaskStatus =
      task.status === "NOT_STARTED" ? "ONGOING" : task.status === "ONGOING" ? "DONE" : "NOT_STARTED";
    try {
      const res = await fetch(`/api/opportunities/${opportunityId}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) onUpdate();
    } catch {
      toast.error("Failed to update status");
    }
  }

  const doneCount = tasks.filter((t) => t.status === "DONE").length;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-gray-400" />
          <span className="text-sm font-semibold text-gray-700">
            Tasks ({doneCount}/{tasks.length} completed)
          </span>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowAddForm(true)}
            className="btn-secondary text-xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </button>
        )}
      </div>

      {/* Add form */}
      {showAddForm && (
        <div>
          <TaskFormFields form={newTask} onChange={setNewTask} users={users} />
          <div className="flex gap-2 mt-2">
            <button onClick={handleAdd} disabled={saving || !newTask.taskName.trim()} className="btn-primary text-sm flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save Task"}
            </button>
            <button onClick={() => { setShowAddForm(false); setNewTask(emptyForm); }} className="btn-secondary text-sm">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Tasks */}
      {tasks.length === 0 && !showAddForm ? (
        <div className="py-8 text-center text-sm text-gray-400 border border-dashed border-gray-200 rounded-xl">
          No tasks yet. {canEdit && "Add a task to track progress."}
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <div key={task.id}>
              {editingId === task.id ? (
                <div>
                  <TaskFormFields form={editTask} onChange={setEditTask} users={users} />
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => handleEdit(task.id)} disabled={saving} className="btn-primary text-sm flex items-center gap-1.5">
                      <Save className="w-3.5 h-3.5" />
                      {saving ? "Saving..." : "Save"}
                    </button>
                    <button onClick={() => setEditingId(null)} className="btn-secondary text-sm">Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 p-3 bg-white border border-gray-100 rounded-xl hover:border-gray-200 transition-colors group">
                  {/* Status toggle */}
                  <button
                    onClick={() => canEdit && handleStatusToggle(task)}
                    disabled={!canEdit}
                    className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                      task.status === "DONE"
                        ? "bg-green-500 border-green-500 text-white"
                        : task.status === "ONGOING"
                        ? "border-blue-400 bg-blue-50"
                        : "border-gray-300"
                    } ${canEdit ? "cursor-pointer hover:border-green-400" : "cursor-default"}`}
                    title={`Click to cycle status: ${TASK_STATUS_LABELS[task.status]}`}
                  >
                    {task.status === "DONE" && <span className="text-xs">✓</span>}
                    {task.status === "ONGOING" && <span className="w-2 h-2 bg-blue-400 rounded-full" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-medium ${task.status === "DONE" ? "line-through text-gray-400" : "text-gray-900"}`}>
                        {task.taskName}
                      </p>
                      <TaskStatusBadge status={task.status} label={TASK_STATUS_LABELS[task.status]} />
                    </div>
                    {(task.notes || task.owner) && (
                      <div className="flex items-center gap-3 mt-1">
                        {task.owner && (
                          <div className="flex items-center gap-1">
                            <Avatar name={task.owner.name} size="sm" className="w-4 h-4 text-[9px]" />
                            <span className="text-xs text-gray-400">{task.owner.name}</span>
                          </div>
                        )}
                        {task.notes && <p className="text-xs text-gray-400 truncate">{task.notes}</p>}
                      </div>
                    )}
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => startEdit(task)}
                        className="p-1 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-pixellot-blue"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteId(task.id)}
                        className="p-1 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message="Are you sure you want to delete this task?"
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  );
}
