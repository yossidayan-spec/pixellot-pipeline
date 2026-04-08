"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useAuth } from "@/context/AuthContext";
import { useSearchParams } from "next/navigation";
import { RoleBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatDate } from "@/lib/utils";
import { ROLE_LABELS } from "@/types";
import type { Role, UserWithCounts } from "@/types";
import {
  Plus, Trash2, Edit, Upload, Download, CheckCircle,
  XCircle, Users, Cloud, FileSpreadsheet, X
} from "lucide-react";
import toast from "react-hot-toast";
import { useDropzone } from "react-dropzone";

type Tab = "users" | "upload";

// Export the wrapped page as default
export default function AdminPage() {
  return (
    <Suspense fallback={<div className="animate-pulse space-y-4"><div className="h-10 bg-gray-100 rounded-xl w-64" /><div className="card h-64 bg-gray-100" /></div>}>
      <AdminPageInner />
    </Suspense>
  );
}

interface UserFormData {
  name: string;
  email: string;
  password: string;
  role: Role;
  seeAllOpportunities: boolean;
}

const emptyUserForm: UserFormData = {
  name: "",
  email: "",
  password: "",
  role: "USER",
  seeAllOpportunities: false,
};

interface UserFormFieldsProps {
  userForm: UserFormData;
  setUserForm: (form: UserFormData) => void;
  isEdit?: boolean;
}

function UserFormFields({ userForm, setUserForm, isEdit = false }: UserFormFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Full Name *</label>
          <input
            type="text"
            value={userForm.name}
            onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
            className="input-field"
            placeholder="John Smith"
            required
          />
        </div>
        <div>
          <label className="label">Role *</label>
          <select
            value={userForm.role}
            onChange={(e) => setUserForm({ ...userForm, role: e.target.value as Role })}
            className="input-field"
          >
            {(Object.entries(ROLE_LABELS) as [Role, string][]).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      {!isEdit && (
        <div>
          <label className="label">Email *</label>
          <input
            type="email"
            value={userForm.email}
            onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            className="input-field"
            placeholder="name@pixellot.tv"
            required
          />
        </div>
      )}

      <div>
        <label className="label">{isEdit ? "New Password (leave blank to keep current)" : "Password *"}</label>
        <input
          type="password"
          value={userForm.password}
          onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
          className="input-field"
          placeholder="Min 8 characters, 1 uppercase, 1 number"
          required={!isEdit}
        />
      </div>

      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
        <input
          type="checkbox"
          id="seeAll"
          checked={userForm.seeAllOpportunities}
          onChange={(e) => setUserForm({ ...userForm, seeAllOpportunities: e.target.checked })}
          className="w-4 h-4 rounded text-pixellot-blue"
        />
        <label htmlFor="seeAll" className="text-sm text-gray-700">
          Can see all opportunities (not just assigned)
        </label>
      </div>
    </div>
  );
}

function AdminPageInner() {
  const { user } = useAuth();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<Tab>(
    searchParams.get("tab") === "upload" ? "upload" : "users"
  );
  const [users, setUsers] = useState<UserWithCounts[]>([]);
  const [loading, setLoading] = useState(true);

  // User CRUD
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithCounts | null>(null);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<UserFormData>(emptyUserForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Upload
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ added: number; skipped: number; total: number } | null>(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.data);
      }
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Create user
  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`User ${data.data.name} created`);
        setShowCreateModal(false);
        setUserForm(emptyUserForm);
        fetchUsers();
      } else {
        toast.error(data.error || "Failed to create user");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  }

  // Edit user
  function openEditModal(u: UserWithCounts) {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      email: u.email,
      password: "",
      role: u.role,
      seeAllOpportunities: u.seeAllOpportunities,
    });
    setShowEditModal(true);
  }

  async function handleEditUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name: userForm.name,
        role: userForm.role,
        seeAllOpportunities: userForm.seeAllOpportunities,
      };
      if (userForm.password) body.password = userForm.password;

      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("User updated");
        setShowEditModal(false);
        setEditingUser(null);
        fetchUsers();
      } else {
        toast.error(data.error || "Failed to update");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  }

  // Delete user
  async function handleDeleteUser() {
    if (!deleteUserId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/users/${deleteUserId}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("User deleted");
        fetchUsers();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to delete");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setDeleting(false);
      setDeleteUserId(null);
    }
  }

  // Upload dropzone
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
    },
    maxFiles: 1,
    onDrop: (accepted) => { if (accepted[0]) setUploadFile(accepted[0]); },
  });

  async function handleUpload() {
    if (!uploadFile) return;
    setUploading(true);
    setUploadResult(null);
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      const res = await fetch("/api/opportunities/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok) {
        setUploadResult(data.data);
        toast.success(data.message);
        setUploadFile(null);
      } else {
        toast.error(data.error || "Upload failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownloadTemplate() {
    setDownloadingTemplate(true);
    try {
      const res = await fetch("/api/opportunities/upload");
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "pixellot-opportunities-template.xlsx";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download template");
    } finally {
      setDownloadingTemplate(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Tab Header */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "users"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Users className="w-4 h-4" />
            User Management
          </button>
          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab("upload")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === "upload"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Cloud className="w-4 h-4" />
              Upload Data
            </button>
          )}
        </div>

        {activeTab === "users" && (
          <button
            onClick={() => { setUserForm(emptyUserForm); setShowCreateModal(true); }}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            New User
          </button>
        )}
      </div>

      {/* Users Tab */}
      {activeTab === "users" && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                  <th className="px-4 py-3 text-left font-medium">User</th>
                  <th className="px-4 py-3 text-left font-medium">Role</th>
                  <th className="px-4 py-3 text-center font-medium">See All Opps</th>
                  <th className="px-4 py-3 text-center font-medium">Status</th>
                  <th className="px-4 py-3 text-center font-medium">Opportunities</th>
                  <th className="px-4 py-3 text-left font-medium">Created</th>
                  <th className="px-4 py-3 text-center font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(4)].map((_, i) => (
                    <tr key={i} className="border-t border-gray-50">
                      {[...Array(7)].map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-gray-100 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-sm">
                      No users found
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.name} size="sm" />
                          <div>
                            <p className="font-medium text-gray-900">{u.name}</p>
                            <p className="text-xs text-gray-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <RoleBadge role={u.role} label={ROLE_LABELS[u.role]} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        {u.seeAllOpportunities ? (
                          <CheckCircle className="w-5 h-5 text-green-500 mx-auto" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          u.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-600"
                        }`}>
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-500">
                        {(u._count?.salesOpportunities || 0) + (u._count?.csOpportunities || 0)}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-1.5 rounded-lg hover:bg-blue-100 text-gray-400 hover:text-pixellot-blue transition-colors"
                            title="Edit user"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteUserId(u.id)}
                            disabled={u.id === user?.id}
                            className="p-1.5 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            title={u.id === user?.id ? "Cannot delete yourself" : "Delete user"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Tab (Super Admin only) */}
      {activeTab === "upload" && isSuperAdmin && (
        <div className="space-y-5">
          {/* Template download */}
          <div className="card p-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Download Template</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Download the Excel template to prepare your opportunities data for upload.
                </p>
              </div>
              <button
                onClick={handleDownloadTemplate}
                disabled={downloadingTemplate}
                className="btn-secondary flex items-center gap-2 text-sm flex-shrink-0"
              >
                <Download className="w-4 h-4" />
                {downloadingTemplate ? "Downloading..." : "Download Template"}
              </button>
            </div>
          </div>

          {/* Upload area */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-1">Upload Opportunities</h3>
            <p className="text-sm text-gray-500 mb-4">
              Upload an Excel file to add new opportunities. Existing opportunities (matched by name) will not be modified.
            </p>

            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
                isDragActive
                  ? "border-pixellot-blue bg-blue-50"
                  : uploadFile
                  ? "border-green-400 bg-green-50"
                  : "border-gray-300 hover:border-pixellot-blue hover:bg-gray-50"
              }`}
            >
              <input {...getInputProps()} />
              <FileSpreadsheet className={`w-10 h-10 mx-auto mb-3 ${uploadFile ? "text-green-500" : "text-gray-400"}`} />
              {uploadFile ? (
                <div>
                  <p className="text-sm font-medium text-green-700">{uploadFile.name}</p>
                  <p className="text-xs text-green-500 mt-0.5">
                    {(uploadFile.size / 1024).toFixed(1)} KB · Ready to upload
                  </p>
                  <button
                    onClick={(e) => { e.stopPropagation(); setUploadFile(null); }}
                    className="mt-2 text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 mx-auto"
                  >
                    <X className="w-3 h-3" /> Remove
                  </button>
                </div>
              ) : isDragActive ? (
                <p className="text-sm font-medium text-pixellot-blue">Drop the file here</p>
              ) : (
                <div>
                  <p className="text-sm font-medium text-gray-700">Drop your Excel file here</p>
                  <p className="text-xs text-gray-400 mt-1">or click to browse (.xlsx, .xls)</p>
                </div>
              )}
            </div>

            {uploadFile && (
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {uploading ? "Uploading..." : "Upload & Import"}
              </button>
            )}

            {/* Upload result */}
            {uploadResult && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl">
                <h4 className="text-sm font-semibold text-green-800 mb-2">Import Complete</h4>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-2xl font-bold text-green-700">{uploadResult.added}</p>
                    <p className="text-xs text-green-600">Added</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-amber-600">{uploadResult.skipped}</p>
                    <p className="text-xs text-amber-600">Skipped (existing)</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-600">{uploadResult.total}</p>
                    <p className="text-xs text-gray-500">Total in file</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Rules */}
          <div className="card p-6 bg-amber-50 border-amber-200">
            <h3 className="text-sm font-semibold text-amber-800 mb-2">Upload Rules</h3>
            <ul className="text-sm text-amber-700 space-y-1">
              <li>• Only NEW opportunities will be added. Existing ones are NOT modified.</li>
              <li>• Matching is done by opportunity name (case-insensitive).</li>
              <li>• The &quot;Opportunity Name&quot; column is required.</li>
              <li>• Maximum file size: 10MB.</li>
              <li>• Download the template above to see the correct column format.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New User"
        size="lg"
        footer={
          <>
            <button onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleCreateUser} disabled={saving} className="btn-primary">
              {saving ? "Creating..." : "Create User"}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateUser}>
          <UserFormFields userForm={userForm} setUserForm={setUserForm} isEdit={false} />
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => { setShowEditModal(false); setEditingUser(null); }}
        title={`Edit User: ${editingUser?.name}`}
        size="lg"
        footer={
          <>
            <button onClick={() => setShowEditModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleEditUser} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        {editingUser && (
          <form onSubmit={handleEditUser}>
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500">Email: <span className="font-medium text-gray-700">{editingUser.email}</span></p>
            </div>
            <UserFormFields userForm={userForm} setUserForm={setUserForm} isEdit={true} />
          </form>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteUserId}
        onClose={() => setDeleteUserId(null)}
        onConfirm={handleDeleteUser}
        title="Delete User"
        message="Are you sure you want to delete this user? Their assigned opportunities will become unassigned."
        confirmLabel="Delete User"
        loading={deleting}
      />
    </div>
  );
}
