import React, { useState } from 'react';
import { RotateCcw, Shield, Store, UserCheck, UserPlus, UserX } from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type { AppUser, Role } from '../types/pantrix';

export const AdminSettingsPage: React.FC = () => {
  const {
    state,
    addUser,
    updateUser,
    toggleUserStatus,
    updateRestaurantDetails,
    resetDemoData,
    showToast,
  } = usePantrix();
  const { users, restaurant } = state;

  const [restForm, setRestForm] = useState(restaurant);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [userForm, setUserForm] = useState<{
    name: string;
    email: string;
    role: Role;
    shift: string;
  }>({
    name: '',
    email: '',
    role: 'KITCHEN_STAFF',
    shift: 'Morning Ops (08:00 - 16:00)',
  });

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSaveRestaurant = (e: React.FormEvent) => {
    e.preventDefault();
    updateRestaurantDetails(restForm);
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({
      name: '',
      email: '',
      role: 'KITCHEN_STAFF',
      shift: 'Morning Ops (08:00 - 16:00)',
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u: AppUser) => {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      email: u.email,
      role: u.role,
      shift: u.shift,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name.trim() || !userForm.email.trim()) {
      showToast('Name and email are required', 'danger');
      return;
    }
    const initials = userForm.name
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    if (editingUser) {
      updateUser({
        ...editingUser,
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        role: userForm.role,
        shift: userForm.shift.trim(),
        avatarInitials: initials || editingUser.avatarInitials,
      });
    } else {
      addUser({
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        role: userForm.role,
        shift: userForm.shift.trim(),
        avatarInitials: initials || 'PX',
        status: 'ACTIVE',
      });
    }
    setUserModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Users & Restaurant Settings
          </h1>
          <p className="text-sm text-[#7A726A]">
            Admin controls for staff accounts, role permissions, and restaurant profile.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-2xl border border-[#F5BDBD] bg-[#FDECEC] px-4 py-2 text-xs font-bold text-[#C43C3C] transition hover:bg-[#E05252] hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Demo Data
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* User Management */}
        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#FF8A3D]" />
              <h2 className="font-[Outfit] text-lg font-bold">Team & Roles ({users.length})</h2>
            </div>
            <button
              type="button"
              onClick={openAddUser}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF8A3D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#EE782B]"
            >
              <UserPlus className="h-4 w-4" />
              Add User
            </button>
          </div>

          <div className="space-y-3">
            {users.map((u) => (
              <div
                key={u.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                  u.status === 'ACTIVE'
                    ? 'border-[#F0E3D0] bg-[#FFFDF9]'
                    : 'border-[#E6E0D8] bg-[#F7F5F2] opacity-70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE7A3] font-[Outfit] text-xs font-bold text-[#292929]">
                    {u.avatarInitials}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#292929]">
                      {u.name}{' '}
                      <span className="ml-1.5 rounded-full bg-[#FFF0E5] px-2 py-0.5 text-[10px] font-bold text-[#D1641A]">
                        {u.role.replace('_', ' ')}
                      </span>
                    </p>
                    <p className="text-xs text-[#7A726A]">
                      {u.email} • {u.shift}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditUser(u)}
                    className="rounded-xl border border-[#EFE2D1] bg-white px-3 py-1.5 text-xs font-semibold text-[#292929] hover:bg-[#FFF9F1]"
                  >
                    Edit Role
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleUserStatus(u.id)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      u.status === 'ACTIVE'
                        ? 'bg-[#FDECEC] text-[#C43C3C] hover:bg-[#E05252] hover:text-white'
                        : 'bg-[#EAF7F0] text-[#287D50] hover:bg-[#38A169] hover:text-white'
                    }`}
                  >
                    {u.status === 'ACTIVE' ? (
                      <>
                        <UserX className="h-3.5 w-3.5" /> Deactivate
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-3.5 w-3.5" /> Activate
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Restaurant Details */}
        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Store className="h-5 w-5 text-[#FF8A3D]" />
            <h2 className="font-[Outfit] text-lg font-bold">Restaurant Details</h2>
          </div>
          <form onSubmit={handleSaveRestaurant} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Restaurant Name
              </label>
              <input
                type="text"
                value={restForm.name}
                onChange={(e) => setRestForm({ ...restForm, name: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Cuisine Type
              </label>
              <input
                type="text"
                value={restForm.cuisineType}
                onChange={(e) => setRestForm({ ...restForm, cuisineType: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Address</label>
              <input
                type="text"
                value={restForm.address}
                onChange={(e) => setRestForm({ ...restForm, address: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Phone</label>
                <input
                  type="text"
                  value={restForm.phone}
                  onChange={(e) => setRestForm({ ...restForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                  Daily Covers Target
                </label>
                <input
                  type="number"
                  value={restForm.dailyTargetCovers}
                  onChange={(e) =>
                    setRestForm({
                      ...restForm,
                      dailyTargetCovers: Number(e.target.value) || 100,
                    })
                  }
                  className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 w-full rounded-2xl bg-[#FF8A3D] py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#EE782B]"
            >
              Save Restaurant Profile
            </button>
          </form>
        </div>
      </div>

      {/* Add/Edit User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? `Edit ${editingUser.name}` : 'Add Team Member'}
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Full Name *</label>
            <input
              type="text"
              required
              autoFocus
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Email *</label>
            <input
              type="email"
              required
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Role</label>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value as Role })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              >
                <option value="ADMIN">Admin</option>
                <option value="MANAGER">Manager</option>
                <option value="KITCHEN_STAFF">Kitchen Staff</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Shift</label>
              <input
                type="text"
                value={userForm.shift}
                onChange={(e) => setUserForm({ ...userForm, shift: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="rounded-xl border border-[#E6DACB] px-4 py-2 text-sm font-semibold text-[#5A534C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#FF8A3D] px-5 py-2 text-sm font-semibold text-white"
            >
              {editingUser ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Demo Data?"
        message="This will restore all ingredients, batches, purchase orders, recipes, and daily plans back to the initial sample dataset."
        confirmLabel="Reset Everything"
        variant="warning"
      />
    </div>
  );
};
