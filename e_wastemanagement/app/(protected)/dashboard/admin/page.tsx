"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UsersIcon,
  TagIcon,
  BellIcon,
  SettingsIcon,
  LogOutIcon,
  SearchIcon,
  PlusIcon,
  ChevronDownIcon,
  ActivityIcon,
  BarChart2Icon,
} from "lucide-react";
import Link from "next/link";
import {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useToggleUserStatusMutation,
} from "../../../_api_query/userApi"; // Adjust the import path as needed
import { useGetCouponsQuery } from "../../../_api_query/couponApi"; // Import the coupon query hook

// User interface using the API types
interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "manager";
  isDisabled: boolean;
  createdAt: string;
  lastLogin?: Date;
}

export default function AdminDashboard() {
  // State Management
  const [activeSection, setActiveSection] = useState<"dashboard" | "users" | "coupons">("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<Partial<User> | null>(null);
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // RTK Query hooks
  const { data: usersResponse, isLoading, isError, refetch } = useGetUsersQuery();
  const { data: coupons, isLoading: isLoadingCoupons } = useGetCouponsQuery();
  const [createUser, { isLoading: isCreating, error: createError }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdating, error: updateError }] = useUpdateUserMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();
  const [toggleUserStatus, { isLoading: isTogglingStatus }] = useToggleUserStatusMutation();

  // Safely extract users from the response - handle null/undefined case
  const users: User[] = usersResponse?.data
    ? Array.isArray(usersResponse.data)
      ? usersResponse.data.map((user) => ({
          ...user,
          role: user.role as "user" | "admin" | "manager", // Ensure role matches the expected type
        }))
      : [usersResponse.data].map((user) => ({
          ...user,
          role: user.role as "user" | "admin" | "manager",
        }))
    : [];

  // Filter users based on search query
  const filteredUsers = users.filter((user) =>
    user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Show notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Get coupon statistics
  const activeCoupons = coupons?.filter((coupon) => coupon.status === "active") || [];
  const expiringSoonCoupons = coupons?.filter((coupon) => {
    if (coupon.status !== "active") return false;
    const expirationDate = new Date(coupon.expirationDate);
    const today = new Date();
    const daysUntilExpiration = Math.floor((expirationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiration <= 7;
  }) || [];

  // Find most popular coupon (highest usage)
  const popularCoupon = coupons?.length
    ? [...coupons].sort((a, b) => b.currentUsageCount - a.currentUsageCount)[0]
    : null;

  // User CRUD operations with validation
  const validateUser = (userData: Partial<User>, isNew = false) => {
    const errors: { [key: string]: string } = {};

    // Check for empty fields
    if (!userData.name?.trim()) {
      errors.name = "Name is required";
    }

    if (!userData.email?.trim()) {
      errors.email = "Email is required";
    } else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(userData.email)) {
      errors.email = "Invalid email format";
    } else if (isNew && users.some((user) => user.email?.toLowerCase() === userData.email?.toLowerCase())) {
      errors.email = "Email already exists";
    } else if (!isNew && currentUser?.id && users.some((user) => user.id !== currentUser.id && user.email?.toLowerCase() === userData.email?.toLowerCase())) {
      errors.email = "Email already exists";
    }

    return errors;
  };

  const handleAddUser = async (newUser: any) => {
    // Validate first
    const errors = validateUser(newUser, true);

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      await createUser({
        name: newUser.name?.trim(),
        email: newUser.email?.trim(),
        password: newUser.password || "defaultpassword123",
        role: newUser.role || "user",
      }).unwrap();

      setIsUserModalOpen(false);
      setValidationErrors({});
      setNotification({ type: "success", message: "User created successfully!" });
      refetch();
    } catch (error: any) {
      console.error("Failed to create user:", error);

      // Handle API errors
      if (error.data?.message?.includes("email")) {
        setValidationErrors({ email: "Email already exists" });
      } else if (error.status === 409) {
        setValidationErrors({ email: "Email already exists" });
      } else {
        setNotification({
          type: "error",
          message: error.data?.message || "Failed to create user. Please try again.",
        });
      }
    }
  };

  const handleUpdateUser = async (updatedUser: any) => {
    // Validate first
    const errors = validateUser(updatedUser);

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      await updateUser({
        id: updatedUser.id,
        name: updatedUser.name?.trim(),
        email: updatedUser.email?.trim(),
        role: updatedUser.role,
      }).unwrap();

      setIsUserModalOpen(false);
      setValidationErrors({});
      setNotification({ type: "success", message: "User updated successfully!" });
      refetch();
    } catch (error: any) {
      console.error("Failed to update user:", error);

      // Handle API errors
      if (error.data?.message?.includes("email")) {
        setValidationErrors({ email: "Email already exists" });
      } else if (error.status === 409) {
        setValidationErrors({ email: "Email already exists" });
      } else {
        setNotification({
          type: "error",
          message: error.data?.message || "Failed to update user. Please try again.",
        });
      }
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (confirm("Are you sure you want to delete this user?")) {
      try {
        await deleteUser(userId).unwrap();
        setNotification({ type: "success", message: "User deleted successfully!" });
        refetch();
      } catch (error: any) {
        console.error("Failed to delete user:", error);
        setNotification({
          type: "error",
          message: error.data?.message || "Failed to delete user. Please try again.",
        });
      }
    }
  };

  // Toggle user active status
  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const dataToSend = { id: userId, isDisabled: !currentStatus };
      console.log("Frontend sending:", dataToSend);

      const response = await toggleUserStatus(dataToSend).unwrap();
      console.log("Response received:", response);

      setNotification({
        type: "success",
        message: `User ${!currentStatus ? "deactivated" : "activated"} successfully!`,
      });
      refetch();
    } catch (error: any) {
      console.error("Failed to toggle user status:", error);
      setNotification({
        type: "error",
        message: error.data?.message || "Failed to update user status. Please try again.",
      });
    }
  };

  // Notification component
  const Notification = () => {
    if (!notification) return null;

    return (
      <div className="fixed top-4 right-4 z-50 max-w-md">
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className={`p-4 rounded-lg shadow-lg ${
            notification.type === "success" ? "bg-green-50 border-l-4 border-green-500" : "bg-red-50 border-l-4 border-red-500"
          }`}
        >
          <div className="flex">
            <div className="flex-shrink-0">
              {notification.type === "success" ? (
                <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
            <div className="ml-3">
              <p className={`text-sm font-medium ${notification.type === "success" ? "text-green-800" : "text-red-800"}`}>
                {notification.message}
              </p>
            </div>
            <div className="ml-auto pl-3">
              <div className="-mx-1.5 -my-1.5">
                <button
                  onClick={() => setNotification(null)}
                  className={`inline-flex rounded-md p-1.5 ${
                    notification.type === "success"
                      ? "text-green-500 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                      : "text-red-500 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  }`}
                >
                  <span className="sr-only">Dismiss</span>
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    );
  };

  // User Modal component
  const UserModal = () => {
  const [formData, setFormData] = useState<Partial<User>>({
    name: "",
    email: "",
    role: "user",
    isDisabled: false,
  });

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    if (currentUser) {
      setFormData(currentUser);
    } else {
      setFormData({
        name: "",
        email: "",
        role: "user",
        isDisabled: false,
      });
    }

    // Reset password fields
    setPassword("");
    setConfirmPassword("");

    // Reset validation errors
    setValidationErrors({});
    setPasswordError("");
  }, [currentUser, isUserModalOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? !(e.target as HTMLInputElement).checked : value,
    });

    // Clear validation error when field changes
    if (validationErrors[name]) {
      setValidationErrors({
        ...validationErrors,
        [name]: "",
      });
    }
  };

  const validatePasswords = () => {
    if (!currentUser?.id) {
      if (!password) {
        setPasswordError("Password is required");
        return false;
      } else if (password.length < 8) {
        setPasswordError("Password must be at least 8 characters");
        return false;
      } else if (password !== confirmPassword) {
        setPasswordError("Passwords do not match");
        return false;
      }
    }
    setPasswordError("");
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate passwords for new users
    const passwordsValid = validatePasswords();
    if (!passwordsValid && !currentUser?.id) {
      return;
    }

    if (currentUser?.id) {
      handleUpdateUser({ ...formData, id: currentUser.id });
    } else {
      handleAddUser({ ...formData, password });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-lg p-6 w-full max-w-md"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">
            {currentUser?.id ? "Edit User" : "Add New User"}
          </h2>
          <button
            onClick={() => setIsUserModalOpen(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                name="name"
                value={formData.name || ""}
                onChange={handleChange}
                className={`w-full px-3 py-2 border ${validationErrors.name ? "border-red-500" : "border-gray-300"} rounded-md`}
              />
              {validationErrors.name && (
                <p className="mt-1 text-xs text-red-600">{validationErrors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email || ""}
                onChange={handleChange}
                className={`w-full px-3 py-2 border ${validationErrors.email ? "border-red-500" : "border-gray-300"} rounded-md`}
              />
              {validationErrors.email && (
                <p className="mt-1 text-xs text-red-600">{validationErrors.email}</p>
              )}
            </div>

            {!currentUser?.id && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    name="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setPasswordError("");
                    }}
                    className={`w-full px-3 py-2 border ${passwordError ? "border-red-500" : "border-gray-300"} rounded-md`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setPasswordError("");
                    }}
                    className={`w-full px-3 py-2 border ${passwordError ? "border-red-500" : "border-gray-300"} rounded-md`}
                  />
                  {passwordError && (
                    <p className="mt-1 text-xs text-red-600">{passwordError}</p>
                  )}
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select
                name="role"
                value={formData.role || "user"}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="user">User</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isActive"
                name="isDisabled"
                checked={!formData.isDisabled}
                onChange={handleChange}
                className="h-4 w-4 text-blue-600 border-gray-300 rounded"
              />
              <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
                Active Account
              </label>
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setIsUserModalOpen(false)}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
              disabled={isCreating || isUpdating}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
              disabled={isCreating || isUpdating}
            >
              {isCreating || isUpdating
                ? "Processing..."
                : currentUser?.id ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

  // Dashboard overview section
  const DashboardOverview = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8"
    >
      <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-blue-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm">Total Users</p>
            <h3 className="text-2xl font-bold">{users.length}</h3>
            <p className="text-green-500 text-xs mt-1">↑ 12% from last month</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
            <UsersIcon className="text-blue-500" size={20} />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-green-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm">Active Users</p>
            <h3 className="text-2xl font-bold">{users.filter(u => !u.isDisabled).length}</h3>
            <p className="text-green-500 text-xs mt-1">↑ 8% from last month</p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <ActivityIcon className="text-green-500" size={20} />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-purple-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm">Active Coupons</p>
            <h3 className="text-2xl font-bold">{isLoadingCoupons ? "..." : activeCoupons.length}</h3>
            <p className="text-red-500 text-xs mt-1">↓ 3% from last month</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <TagIcon className="text-purple-500" size={20} />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-amber-500">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm">Redemption Rate</p>
            <h3 className="text-2xl font-bold">
              {isLoadingCoupons ? "..." : coupons && coupons.length ? 
                Math.round((coupons.reduce((sum, coupon) => sum + coupon.currentUsageCount, 0) / 
                coupons.reduce((sum, coupon) => sum + coupon.usageLimit, 0)) * 100) + "%" : 
                "0%"}
            </h3>
            <p className="text-green-500 text-xs mt-1">↑ 5% from last month</p>
          </div>
          <div className="bg-amber-100 p-3 rounded-full">
            <BarChart2Icon className="text-amber-500" size={20} />
          </div>
        </div>
      </div>
    </motion.div>
  );

  // Main content rendering based on active section
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="w-full text-center py-10">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading users...</p>
        </div>
      );
    }
    
    if (isError) {
      return (
        <div className="w-full bg-red-50 text-center py-10 rounded-xl">
          <p className="text-red-600">Error loading user data. Please try again later.</p>
          <button 
            onClick={() => refetch()} 
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md"
          >
            Retry
          </button>
        </div>
      );
    }
    
    switch (activeSection) {
      case 'dashboard':
        return (
          <div>
            <h1 className="text-2xl font-bold mb-6">Dashboard Overview</h1>
            <DashboardOverview />
            
            <div className="bg-white rounded-xl shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
              <div className="space-y-4">
                {[1, 2, 3].map((item, i) => (
                  <div key={`activity-${i}`} className="flex items-start">
                    <div className="bg-blue-100 p-2 rounded-full mr-3">
                      <ActivityIcon size={16} className="text-blue-600" />
                    </div>
                    <div>
                      <p className="text-gray-700">
                        {['New user registered', 'User updated', 'User status changed'][i]}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(Date.now() - i * 3600000).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Recent Users</h2>
                <button
                  onClick={() => setActiveSection('users')}
                  className="text-blue-600 text-sm hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {users && users.length > 0 ? (
                      users.slice(0, Math.min(3, users.length)).map(user => (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-10 w-10 flex-shrink-0 bg-gray-200 rounded-full flex items-center justify-center">
                                <span className="text-gray-600 font-medium">
                                  {user.name && user.name.split(' ').map(n => n[0]).join('')}
                                </span>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">{user.name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                              ${user.role === 'admin' 
                                ? 'bg-red-100 text-red-800' 
                                : user.role === 'manager' 
                                  ? 'bg-blue-100 text-blue-800' 
                                  : 'bg-green-100 text-green-800'
                              }
                            `}>
                              {user.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                              ${!user.isDisabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800' }
                            `}>
                              {!user.isDisabled ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                          No users found. Add some users to get started.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
        
      case 'users':
        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-2xl font-bold">User Management</h1>
              <button
                onClick={() => {
                  setCurrentUser(null);
                  setIsUserModalOpen(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
                disabled={isCreating}
              >
                <PlusIcon size={18} className="mr-2" />
                Add New User
              </button>
            </div>
    
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="p-5 border-b">
                <div className="flex items-center">
                  <div className="relative flex-grow">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <SearchIcon size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="text"
                      placeholder="Search users..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  
  
                  <div className="ml-4">
                    <select 
                      className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg"
                      onChange={(e) => setSearchQuery(e.target.value !== 'all' ? e.target.value : '')}
                    >
                      <option value="all">All Roles</option>
                      <option value="admin">Admin</option>
                      <option value="manager">Manager</option>
                      <option value="user">User</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined Date</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers && filteredUsers.length > 0 ? (
                      filteredUsers.map(user => (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-10 w-10 flex-shrink-0 bg-gray-200 rounded-full flex items-center justify-center">
                                <span className="text-gray-600 font-medium">
                                  {user.name ? user.name.split(' ').map(n => n[0]).join('') : ''}
                                </span>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">{user.name}</div>
                                <div className="text-xs text-gray-500">ID: {user.id ? user.id.slice(0, 8) : ''}...</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === 'admin' 
                              ? 'bg-red-100 text-red-800' 
                              : user.role === 'manager' 
                                ? 'bg-blue-100 text-blue-800' 
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {user.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div 
                                className={`h-3 w-3 rounded-full mr-2 ${!user.isDisabled ? 'bg-green-500' : 'bg-gray-400'}`}
                              ></div>
                              <span className="text-sm text-gray-500">
                                {!user.isDisabled ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleToggleUserStatus(user.id, user.isDisabled)}
                              disabled={isTogglingStatus}
                              className={`mr-3 px-2 py-1 rounded text-xs font-medium ${!user.isDisabled 
                                ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' 
                                : 'bg-green-100 text-green-800 hover:bg-green-200'
                              }`}
                            >
                              {isTogglingStatus ? 'Processing...' : !user.isDisabled ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              onClick={() => {
                                setCurrentUser(user);
                                setIsUserModalOpen(true);
                              }}
                              className="mr-3 text-blue-600 hover:text-blue-900"
                              disabled={isUpdating}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteUser(user.id)}
                              className="text-red-600 hover:text-red-900"
                              disabled={isDeleting}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-10 text-center">
                          <p className="text-gray-500">No users found matching your search.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              
              <div className="bg-gray-50 px-6 py-3 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Showing {filteredUsers.length} of {users.length} users
                </div>
                <div className="flex items-center space-x-2">
                  <button className="px-3 py-1 border border-gray-300 rounded-md text-sm">Previous</button>
                  <span className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm">1</span>
                  <button className="px-3 py-1 border border-gray-300 rounded-md text-sm">Next</button>
                </div>
              </div>
            </div>
          </div>
        );
      
      case 'coupons':
        return (
          <div className="w-full bg-white p-8 rounded-xl shadow-md">
            <h2 className="text-2xl font-bold mb-6">Coupon Management</h2>
            <p className="text-gray-600 mb-8">
              You're being redirected to the Coupon Management System...
            </p>
            
            <Link href="/coupon">
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200">
                Go to Coupon Management
              </button>
            </Link>
            
            <div className="mt-6 p-6 border border-gray-200 rounded-lg bg-gray-50">
              <h3 className="text-lg font-medium mb-3">Quick Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <p className="text-gray-500 text-sm">Active Coupons</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {isLoadingCoupons ? "Loading..." : activeCoupons.length}
                  </p>
                </div>
                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <p className="text-gray-500 text-sm">Expiring Soon</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {isLoadingCoupons ? "Loading..." : expiringSoonCoupons.length}
                  </p>
                </div>
                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <p className="text-gray-500 text-sm">Most Popular</p>
                  <p className="text-2xl font-bold text-green-600">
                    {isLoadingCoupons ? "Loading..." : popularCoupon ? popularCoupon.code : "None"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {notification && <Notification />}
      {isUserModalOpen && <UserModal />}
      
      {/* Top Navbar */}
      <div className="bg-white w-full shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold">Admin Dashboard</h1>
              <nav className="ml-10 flex items-center space-x-4">
                <button
                  onClick={() => setActiveSection('dashboard')}
                  className={`px-3 py-2 rounded-md ${activeSection === 'dashboard' 
                    ? 'bg-blue-50 text-blue-600' 
                    : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center">
                    <BarChart2Icon size={18} className="mr-2" />
                    Dashboard
                  </div>
                </button>
                
                <button
                  onClick={() => setActiveSection('users')}
                  className={`px-3 py-2 rounded-md ${activeSection === 'users' 
                    ? 'bg-blue-50 text-blue-600' 
                    : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center">
                    <UsersIcon size={18} className="mr-2" />
                    Users
                  </div>
                </button>
                
                <button
                  onClick={() => setActiveSection('coupons')}
                  className={`px-3 py-2 rounded-md ${activeSection === 'coupons' 
                    ? 'bg-blue-50 text-blue-600' 
                    : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center">
                    <TagIcon size={18} className="mr-2" />
                    Coupons
                  </div>
                </button>
                
                <Link href="/settings" passHref>
                  <button className="px-3 py-2 rounded-md text-gray-700 hover:bg-gray-100">
                    <div className="flex items-center">
                      <SettingsIcon size={18} className="mr-2" />
                      Settings
                    </div>
                  </button>
                </Link>
              </nav>
            </div>
            
            <button className="flex items-center px-3 py-2 rounded-md text-gray-700 hover:bg-gray-100">
              <LogOutIcon size={18} className="mr-2" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto p-8">
        {renderContent()}
      </div>
    </div>
  );
}