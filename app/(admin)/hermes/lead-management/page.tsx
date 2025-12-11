"use client";

import {
  addPotentialCustomer,
  deletePotentialCustomer,
  getAllPotentialCustomers,
  updatePotentialCustomer,
} from "@/lib/supabase/db";
import type { PotentialCustomer } from "@/lib/supabase/types";
import { Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useState } from "react";
import { useSidebar } from "../context/SidebarContext";
import AppSidebar from "../layout/AppSidebar";
import Backdrop from "../layout/Backdrop";

export default function LeadManagementPage() {
  const [customers, setCustomers] = useState<PotentialCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<PotentialCustomer | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    background: "",
    reason: "",
    is_template: false,
  });
  const [saving, setSaving] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  useEffect(() => {
    loadCustomers();
  }, []);

  async function loadCustomers() {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllPotentialCustomers();
      setCustomers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load customers");
      posthog.captureException(err, {
        route: 'lead-management',
        routeGroup: 'admin',
      })
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setEditingCustomer(null);
    setFormData({ name: "", background: "", reason: "", is_template: false });
    setIsModalOpen(true);
  }

  function openEditModal(customer: PotentialCustomer) {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      background: customer.background ?? "",
      reason: customer.reason ?? "",
      is_template: customer.is_template,
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingCustomer(null);
    setFormData({ name: "", background: "", reason: "", is_template: false });
  }

  async function handleSave() {
    if (!formData.name.trim()) return;

    try {
      setSaving(true);
      setError(null);

      if (editingCustomer) {
        const updated = await updatePotentialCustomer(editingCustomer.id, {
          name: formData.name.trim(),
          background: formData.background.trim() ?? null,
          reason: formData.reason.trim() ?? null,
          is_template: formData.is_template,
        });
        setCustomers((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
      } else {
        const created = await addPotentialCustomer({
          name: formData.name.trim(),
          background: formData.background.trim() ?? null,
          reason: formData.reason.trim() ?? null,
          is_template: formData.is_template,
        });
        setCustomers((prev) => [created, ...prev]);
      }

      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save customer");
      posthog.captureException(err, {
        action: editingCustomer ? 'edit potential customer' : 'add potential customer',
        route: 'lead-management',
        routeGroup: 'admin',
        formData,
      })
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(customerId: string) {
    try {
      setDeleting(true);
      setError(null);
      await deletePotentialCustomer(customerId);
      setCustomers((prev) => prev.filter((c) => c.id !== customerId));
      setDeleteConfirm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete customer");
      posthog.captureException(err, {
        action: 'delete potential customer',
        route: 'lead-management',
        routeGroup: 'admin',
        customerId
      })
    } finally {
      setDeleting(false);
    }
  }

  const templateCustomers = customers.filter((c) => c.is_template);
  const regularCustomers = customers.filter((c) => !c.is_template);

  // Dynamic class for main content margin based on sidebar state
  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
    ? "lg:ml-[290px]"
    : "lg:ml-[90px]";

  return (
    <>
      <AppSidebar />
      <Backdrop />
      <div className={`p-4 mx-auto max-w-screen-2xl md:p-6 motion-reduce:transition-none transition-colors duration-400 max-w-(--breakpoint-2xl) ${mainContentMargin}`}>
        {/* Header */}
        <div className="flex flex-col gap-4 mb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
              Lead Management
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage potential customers that users can reveal
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-600 dark:bg-red-900/20 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
          </div>
        )}

        {/* Empty State */}
        {!loading && customers.length === 0 && (
          <div className="rounded-xl border border-gray-200 bg-white p-12 text-center dark:border-gray-800 dark:bg-white/[0.03]">
            <Users className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">
              No potential customers yet
            </h3>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Add potential customers that users can reveal.
            </p>
            <button
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <Plus className="h-4 w-4" />
              Add First Customer
            </button>
          </div>
        )}

        {/* Customer Lists */}
        {!loading && customers.length > 0 && (
          <div className="space-y-8">
            {/* Regular Customers */}
            <div>
              <h2 className="mb-4 text-lg font-medium text-gray-800 dark:text-white/90">
                Potential Customers ({regularCustomers.length})
              </h2>
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Background
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Reason
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Created
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {regularCustomers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="transition hover:bg-gray-50 dark:hover:bg-gray-800/30"
                      >
                        <td className="px-4 py-4 text-sm font-medium text-gray-900 dark:text-white">
                          {customer.name}
                        </td>
                        <td className="max-w-xs truncate px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                          {customer.background ?? "—"}
                        </td>
                        <td className="max-w-xs truncate px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                          {customer.reason ?? "—"}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                          {new Date(customer.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditModal(customer)}
                              className="rounded p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-brand-500 dark:hover:bg-gray-800"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(customer.id)}
                              className="rounded p-1.5 text-gray-500 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {regularCustomers.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                        >
                          No regular customers yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Template Customers */}
            {templateCustomers.length > 0 && (
              <div>
                <h2 className="mb-4 text-lg font-medium text-gray-800 dark:text-white/90">
                  Template Customers ({templateCustomers.length})
                </h2>
                <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
                  Templates are not shown to users. They serve as examples or drafts.
                </p>
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          Name
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          Background
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          Reason
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                      {templateCustomers.map((customer) => (
                        <tr
                          key={customer.id}
                          className="transition hover:bg-gray-50 dark:hover:bg-gray-800/30"
                        >
                          <td className="px-4 py-4 text-sm font-medium text-gray-900 dark:text-white">
                            {customer.name}
                            <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                              Template
                            </span>
                          </td>
                          <td className="max-w-xs truncate px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                            {customer.background ?? "—"}
                          </td>
                          <td className="max-w-xs truncate px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                            {customer.reason ?? "—"}
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEditModal(customer)}
                                className="rounded p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-brand-500 dark:hover:bg-gray-800"
                                title="Edit"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(customer.id)}
                                className="rounded p-1.5 text-gray-500 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Add/Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingCustomer ? "Edit Customer" : "Add New Customer"}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {editingCustomer
                  ? "Update customer information"
                  : "Add a new potential customer that users can reveal"}
              </p>

              <div className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                    placeholder="Customer name"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Background
                  </label>
                  <textarea
                    value={formData.background}
                    onChange={(e) =>
                      setFormData({ ...formData, background: e.target.value })
                    }
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                    placeholder="Brief background about the customer"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Reason (why they&apos;re a good lead)
                  </label>
                  <textarea
                    value={formData.reason}
                    onChange={(e) =>
                      setFormData({ ...formData, reason: e.target.value })
                    }
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                    placeholder="What makes this customer a good prospect?"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_template"
                    checked={formData.is_template}
                    onChange={(e) =>
                      setFormData({ ...formData, is_template: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                  />
                  <label
                    htmlFor="is_template"
                    className="text-sm text-gray-700 dark:text-gray-300"
                  >
                    Mark as template (won&apos;t be shown to users)
                  </label>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !formData.name.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingCustomer ? "Save Changes" : "Add Customer"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Delete Customer?
              </h2>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Are you sure you want to delete this customer? This action cannot
                be undone.
              </p>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  disabled={deleting}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  disabled={deleting}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-50"
                >
                  {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
