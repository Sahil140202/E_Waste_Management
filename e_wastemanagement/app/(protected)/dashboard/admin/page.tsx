'use client';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  BarChart2Icon
} from 'lucide-react';
import Link from 'next/link';
import { 
  useGetUsersQuery, 
  useCreateUserMutation, 
  useUpdateUserMutation, 
  useDeleteUserMutation, 
  useToggleUserStatusMutation 
} from '../../../_api_query/userApi'; // Adjust the import path as needed
import { useGetCouponsQuery } from '../../../_api_query/couponApi'; // Import the coupon query hook
import { useCheckEmailQuery } from '../../../_api_query/authApi'; // Import the check email query hook

// User interface using the API types
interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'manager';
  isDisabled: boolean;
  createdAt: string;
  lastLogin?: Date;
}

interface Coupon {
  _id: string; // Ensure this property exists in the Coupon type
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  usageLimit: number;
  currentUsageCount: number;
  expirationDate: string;
  status: 'active' | 'inactive';
}

export default function AdminDashboard() {
  // State Management
  const [activeSection, setActiveSection] = useState<'dashboard' | 'users' | 'coupons'>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<Partial<User> | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const [emailToCheck, setEmailToCheck] = useState<string | null>(null);
  const [isCheckingEmail, setIsCheckingEmail] = useState<boolean>(false);
  
  // RTK Query hooks
  const { data: usersResponse, isLoading, isError, refetch } = useGetUsersQuery();
  const { data: coupons, isLoading: isLoadingCoupons } = useGetCouponsQuery();
  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();
  const [toggleUserStatus, { isLoading: isTogglingStatus }] = useToggleUserStatusMutation();
  
  // Email check query with skip option (only run when we have an email to check)
  const { data: emailCheckResponse, isFetching: isEmailCheckFetching } = 
    useCheckEmailQuery(emailToCheck || '', { skip: !emailToCheck || !isCheckingEmail });
  
  // Effect to handle email check response
  useEffect(() => {
    if (emailCheckResponse && isCheckingEmail) {
      setIsCheckingEmail(false);
      setEmailToCheck(null);
      
      if (emailCheckResponse.exists && !currentUser?.id) {
        // Only show error if this is a new user (not editing existing)
        setUserError("A user with this email already exists");
      } else if (emailCheckResponse.exists && currentUser?.id && emailCheckResponse.message?.includes('different user')) {
        // For existing user, only show error if the email belongs to a different user
        setUserError("This email is already used by another user");
      } else {
        // Email is available or belongs to current user (while editing), proceed with form submission
        if (!currentUser?.id) {
          // For new user
          handleAddUserSubmit();
        } else {
          // For existing user
          handleUpdateUserSubmit();
        }
      }
    }
  }, [emailCheckResponse]);
  
  // Safely extract users from the response - handle null/undefined case
  const users: User[] = usersResponse?.data ? 
    (Array.isArray(usersResponse.data) 
      ? usersResponse.data.map(user => ({
          ...user,
          role: user.role as 'user' | 'admin' | 'manager', // Ensure role matches the expected type
          lastLogin: user.lastLogin ? new Date(user.lastLogin) : undefined, // Convert lastLogin to Date
        }))
      : [usersResponse.data].map(user => ({
          ...user,
          role: user.role as 'user' | 'admin' | 'manager',
          lastLogin: user.lastLogin ? new Date(user.lastLogin) : undefined, // Convert lastLogin to Date
        })))
    : [];

  // Filter users based on search query
  const filteredUsers = users.filter(user => 
    user.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get coupon statistics
  const activeCoupons = coupons?.filter(coupon => coupon.status === 'active') || [];
  const expiringSoonCoupons = coupons?.filter(coupon => {
    if (coupon.status !== 'active') return false;
    const expirationDate = new Date(coupon.expirationDate);
    const today = new Date();
    const daysUntilExpiration = Math.floor((expirationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiration <= 7;
  }) || [];

  // Find most popular coupon (highest usage)
  const popularCoupon = coupons?.length ? 
    [...coupons].sort((a, b) => b.currentUsageCount - a.currentUsageCount)[0] : null;

  // Temporary storage for form data during email check
  let tempFormData: any = null;
  let tempPassword: string = '';

  // Separate check email function that starts the process
  const checkEmailAndProceed = (formData: any, password: string = '') => {
    // Store temporary data
    tempFormData = formData;
    tempPassword = password;
    
    // Start email check
    setEmailToCheck(formData.email);
    setIsCheckingEmail(true);
  };

  // Handling form submission after email check (for new users)
  const handleAddUserSubmit = async () => {
    if (!tempFormData) return;
    
    try {
      setUserError(null); // Clear any previous errors
      await createUser({
        name: tempFormData.name,
        email: tempFormData.email,
        password: tempPassword || 'defaultpassword123', // You might want to handle this differently
        role: tempFormData.role || 'user'
      }).unwrap();
      
      setIsUserModalOpen(false);
      refetch(); // Refresh the user list
    } catch (error: any) {
      console.error('Failed to create user:', error);
      // Still handle API errors in case the backend validation fails
      if (error?.data?.message?.includes('email') || 
          error?.message?.includes('email') || 
          error?.data?.includes('email')) {
        setUserError("A user with this email already exists");
      } else {
        setUserError("Failed to create user. Please try again.");
      }
    }
  };
  
  // Handling form submission after email check (for existing users)
  const handleUpdateUserSubmit = async () => {
    if (!tempFormData || !currentUser?.id) return;
    
    try {
      setUserError(null); // Clear any previous errors
      await updateUser({
        id: currentUser.id,
        name: tempFormData.name,
        email: tempFormData.email,
        role: tempFormData.role
      }).unwrap();
      
      setIsUserModalOpen(false);
      refetch(); // Refresh the user list
    } catch (error: any) {
      console.error('Failed to update user:', error);
      // Still handle API errors in case the backend validation fails
      if (error?.data?.message?.includes('email') || 
          error?.message?.includes('email') || 
          error?.data?.includes('email')) {
        setUserError("A user with this email already exists");
      } else {
        setUserError("Failed to update user. Please try again.");
      }
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (confirm('Are you sure you want to delete this user?')) {
      try {
        await deleteUser(userId).unwrap();
        refetch(); // Refresh the user list
      } catch (error) {
        console.error('Failed to delete user:', error);
        // Handle error (show notification, etc.)
      }
    }
  };

  // Toggle user active status
  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const dataToSend = { id: userId, isDisabled: !currentStatus };
      console.log("Frontend sending:", dataToSend); // Ensure the correct ID is being sent
      
      const response = await toggleUserStatus(dataToSend).unwrap();
      console.log("Response received:", response);
      
      refetch(); // Refresh the user list
    } catch (error) {
      console.error('Failed to toggle user status:', error);
    }
  };

  // User Modal component
  const UserModal = ({ error }: { error?: string | null }) => {
    const [formData, setFormData] = useState<Partial<User>>(
      currentUser || {
        name: '',
        email: '',
        role: 'user',
        isDisabled: false,
      }
    );

    const [password, setPassword] = useState('');
    const [emailDebounceTimer, setEmailDebounceTimer] = useState<NodeJS.Timeout | null>(null);
    const [isEmailAvailable, setIsEmailAvailable] = useState<boolean | null>(null);
    const [isEmailValidating, setIsEmailValidating] = useState<boolean>(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value, type } = e.target;
      
      setFormData({
        ...formData,
        [name]: type === 'checkbox' ? !(e.target as HTMLInputElement).checked : value
      });
      
      // Special handling for email field to provide real-time validation
      if (name === 'email' && value) {
        setIsEmailAvailable(null); // Reset validation state
        setIsEmailValidating(true);
        
        // Clear existing timer
        if (emailDebounceTimer) {
          clearTimeout(emailDebounceTimer);
        }
        
        // Set new timer for debounce
        const timer = setTimeout(() => {
          // Skip validation if email hasn't changed from original (when editing)
          if (currentUser?.email === value) {
            setIsEmailValidating(false);
            setIsEmailAvailable(true);
            return;
          }
          
          // Validate email format
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            setIsEmailValidating(false);
            setIsEmailAvailable(false);
            return;
          }
          
          // Check if email exists in the system
          setEmailToCheck(value);
          setIsCheckingEmail(true);
          
          // Set up a listener for the response
          const checkInterval = setInterval(() => {
            if (emailCheckResponse) {
              clearInterval(checkInterval);
              setIsEmailValidating(false);
              setIsEmailAvailable(!emailCheckResponse.exists);
              setIsCheckingEmail(false);
              setEmailToCheck(null);
            }
          }, 300);
          
          // Clear interval after 5 seconds if no response
          setTimeout(() => {
            clearInterval(checkInterval);
            setIsEmailValidating(false);
          }, 5000);
          
        }, 500); // 500ms debounce
        
        setEmailDebounceTimer(timer);
      }
    };

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      
      // Additional client-side validation
      if (!formData.name || !formData.email) {
        setUserError("Name and email are required fields");
        return;
      }
      
      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setUserError("Please enter a valid email address");
        return;
      }
      
      // If we're in the middle of checking an email, wait for it to complete
      if (isEmailValidating) {
        setUserError("Please wait while we validate the email address");
        return;
      }
      
      // If we already know the email is not available, don't proceed
      if (isEmailAvailable === false && formData.email !== currentUser?.email) {
        setUserError("This email address is already in use");
        return;
      }
      
      // Start the submission process by checking the email
      checkEmailAndProceed(formData, password);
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
              {currentUser?.id ? 'Edit User' : 'Add New User'}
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
                  value={formData.name || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email || ''}
                    onChange={handleChange}
                    className={`w-full px-3 py-2 border rounded-md ${
                      isEmailAvailable === true 
                        ? 'border-green-500 bg-green-50' 
                        : isEmailAvailable === false 
                          ? 'border-red-500 bg-red-50' 
                          : 'border-gray-300'
                    }`}
                    required
                  />
                  {isEmailValidating && (
                    <div className="absolute right-3 top-2">
                      <div className="animate-spin h-5 w-5 border-2 border-blue-500 rounded-full border-t-transparent"></div>
                    </div>
                  )}
                  {isEmailAvailable === true && !isEmailValidating && (
                    <div className="absolute right-3 top-2 text-green-500">✓</div>
                  )}
                </div>
                {isEmailAvailable === false && !isEmailValidating && (
                  <p className="mt-1 text-xs text-red-500">
                    {formData.email === currentUser?.email 
                      ? "You haven't changed the email" 
                      : "This email is already in use"}
                  </p>
                )}
                {isEmailAvailable === true && !isEmailValidating && (
                  <p className="mt-1 text-xs text-green-500">
                    {formData.email === currentUser?.email 
                      ? "Current email" 
                      : "This email is available"}
                  </p>
                )}
              </div>
              
              {!currentUser?.id && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    required={!currentUser?.id}
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  name="role"
                  value={formData.role || 'user'}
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
              
              {error && (
                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}
            </div>
            
            <div className="mt-6 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
                disabled={isCreating || isUpdating || isEmailCheckFetching}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:bg-blue-300"
                disabled={isCreating || isUpdating || isEmailCheckFetching || isEmailValidating || isEmailAvailable === false}
              >
                {isCreating || isUpdating || isEmailCheckFetching
                  ? 'Processing...' 
                  : currentUser?.id ? 'Update' : 'Create'
                }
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
                                                          )))
                                                        : (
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
                                                      setUserError(null);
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
                                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                                                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                                                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                                        </tr>
                                                      </thead>
                                                      <tbody className="bg-white divide-y divide-gray-200">
                                                        {filteredUsers.length > 0 ? (
                                                          filteredUsers.map(user => (
                                                            <tr key={user.id} className="hover:bg-gray-50">
                                                              <td className="px-6 py-4 whitespace-nowrap">
                                                                <div className="flex items-center">
                                                                  <div className="h-10 w-10 flex-shrink-0 bg-gray-200 rounded-full flex items-center justify-center">
                                                                    <span className="text-gray-600 font-medium">
                                                                      {user.name && user.name.split(' ').map(n => n[0]).join('') || 'NA'}
                                                                    </span>
                                                                  </div>
                                                                  <div className="ml-4">
                                                                    <div className="text-sm font-medium text-gray-900">{user.name}</div>
                                                                    <div className="text-sm text-gray-500">
                                                                      {user.lastLogin && `Last login: ${new Date(user.lastLogin).toLocaleDateString()}`}
                                                                    </div>
                                                                  </div>
                                                                </div>
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                                                              <td className="px-6 py-4 whitespace-nowrap">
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
                                                              <td className="px-6 py-4 whitespace-nowrap">
                                                                <div className={`flex items-center ${!isTogglingStatus || 'opacity-50'}`}>
                                                                  <div
                                                                    onClick={() => handleToggleUserStatus(user.id, user.isDisabled)}
                                                                    className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                                                                      !user.isDisabled ? 'bg-green-500' : 'bg-gray-200'
                                                                    }`}
                                                                  >
                                                                    <span
                                                                      className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${
                                                                        !user.isDisabled ? 'translate-x-5' : 'translate-x-0'
                                                                      }`}
                                                                    />
                                                                  </div>
                                                                  <span className="ml-2 text-sm">
                                                                    {!user.isDisabled ? 'Active' : 'Inactive'}
                                                                  </span>
                                                                </div>
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                                {new Date(user.createdAt).toLocaleDateString()}
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                                <button
                                                                  onClick={() => {
                                                                    setCurrentUser(user);
                                                                    setUserError(null);
                                                                    setIsUserModalOpen(true);
                                                                  }}
                                                                  className="text-blue-600 hover:text-blue-900 mr-4"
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
                                                          )))
                                                        : (
                                                          <tr>
                                                            <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                                                              No matching users found. Try adjusting your search criteria.
                                                            </td>
                                                          </tr>
                                                        )}
                                                      </tbody>
                                                    </table>
                                                  </div>
                                                </div>
                                              </div>
                                            );
                                            
                                          case 'coupons':
                                            return (
                                              <div>
                                                <h1 className="text-2xl font-bold mb-6">Coupon Management</h1>
                                                
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                                                  <div className="bg-white p-6 rounded-xl shadow-md">
                                                    <div className="flex justify-between items-center mb-4">
                                                      <h2 className="text-lg font-semibold">Active Coupons</h2>
                                                      <div className="bg-green-100 p-2 rounded-full">
                                                        <TagIcon className="text-green-500" size={16} />
                                                      </div>
                                                    </div>
                                                    <div className="text-3xl font-bold text-gray-800">
                                                      {isLoadingCoupons ? "..." : activeCoupons.length}
                                                    </div>
                                                    <div className="mt-2 text-sm text-gray-500">
                                                      From total {isLoadingCoupons ? "..." : coupons?.length || 0} coupons
                                                    </div>
                                                  </div>
                                                  
                                                  <div className="bg-white p-6 rounded-xl shadow-md">
                                                    <div className="flex justify-between items-center mb-4">
                                                      <h2 className="text-lg font-semibold">Expiring Soon</h2>
                                                      <div className="bg-amber-100 p-2 rounded-full">
                                                        <BellIcon className="text-amber-500" size={16} />
                                                      </div>
                                                    </div>
                                                    <div className="text-3xl font-bold text-gray-800">
                                                      {isLoadingCoupons ? "..." : expiringSoonCoupons.length}
                                                    </div>
                                                    <div className="mt-2 text-sm text-gray-500">
                                                      Expiring within next 7 days
                                                    </div>
                                                  </div>
                                                  
                                                  <div className="bg-white p-6 rounded-xl shadow-md">
                                                    <div className="flex justify-between items-center mb-4">
                                                      <h2 className="text-lg font-semibold">Most Popular</h2>
                                                      <div className="bg-purple-100 p-2 rounded-full">
                                                        <BarChart2Icon className="text-purple-500" size={16} />
                                                      </div>
                                                    </div>
                                                    <div className="text-xl font-bold text-gray-800 truncate">
                                                      {isLoadingCoupons ? "..." : popularCoupon ? popularCoupon.code : "N/A"}
                                                    </div>
                                                    <div className="mt-2 text-sm text-gray-500">
                                                      {isLoadingCoupons ? "..." : popularCoupon 
                                                        ? `${popularCoupon.currentUsageCount}/${popularCoupon.usageLimit} used` 
                                                        : "No data available"}
                                                    </div>
                                                  </div>
                                                </div>
                                                
                                                <div className="bg-white rounded-xl shadow-md overflow-hidden mb-8">
                                                  <div className="p-6 border-b">
                                                    <h2 className="text-xl font-semibold">Coupon List</h2>
                                                    <p className="text-gray-500 text-sm mt-1">Manage all your discount coupons</p>
                                                  </div>
                                                  
                                                  <div className="p-6">
                                                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center">
                                                      <PlusIcon size={18} className="mr-2" />
                                                      Add New Coupon
                                                    </button>
                                                  </div>
                                                  
                                                  <div className="overflow-x-auto">
                                                    {isLoadingCoupons ? (
                                                      <div className="text-center py-10">
                                                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
                                                        <p className="mt-4 text-gray-600">Loading coupons...</p>
                                                      </div>
                                                    ) : coupons && coupons.length > 0 ? (
                                                      <table className="min-w-full divide-y divide-gray-200">
                                                        <thead className="bg-gray-50">
                                                          <tr>
                                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount</th>
                                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usage</th>
                                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expires</th>
                                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                                          </tr>
                                                        </thead>
                                                        <tbody className="bg-white divide-y divide-gray-200">
                                                          {coupons.map(coupon => (
                                                            <tr key={coupon._id} className="hover:bg-gray-50">
                                                              <td className="px-6 py-4 whitespace-nowrap">
                                                                <div className="flex items-center">
                                                                  <div className="bg-gray-100 p-2 rounded mr-3">
                                                                    <TagIcon size={16} className="text-gray-600" />
                                                                  </div>
                                                                  <span className="font-medium">{coupon.code}</span>
                                                                </div>
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap">
                                                                {coupon.discountType === 'percentage' 
                                                                  ? `${coupon.discountValue}%` 
                                                                  : `$${coupon.discountValue.toFixed(2)}`}
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap">
                                                                <div className="w-full bg-gray-200 rounded-full h-2.5">
                                                                  <div 
                                                                    className="bg-blue-600 h-2.5 rounded-full" 
                                                                    style={{ width: `${(coupon.currentUsageCount / coupon.usageLimit) * 100}%` }}
                                                                  ></div>
                                                                </div>
                                                                <div className="text-xs text-gray-500 mt-1">
                                                                  {coupon.currentUsageCount}/{coupon.usageLimit} used
                                                                </div>
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                                {new Date(coupon.expirationDate).toLocaleDateString()}
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap">
                                                                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                                  ${coupon.status === 'active' 
                                                                    ? 'bg-green-100 text-green-800' 
                                                                    : 'bg-gray-100 text-gray-800'
                                                                  }
                                                                `}>
                                                                  {coupon.status === 'active' ? 'Active' : 'Inactive'}
                                                                </span>
                                                              </td>
                                                              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                                <button className="text-blue-600 hover:text-blue-900 mr-4">
                                                                  Edit
                                                                </button>
                                                                <button className="text-red-600 hover:text-red-900">
                                                                  Delete
                                                                </button>
                                                              </td>
                                                            </tr>
                                                          ))}
                                                        </tbody>
                                                      </table>
                                                    ) : (
                                                      <div className="text-center py-10">
                                                        <p className="text-gray-500">No coupons found. Create your first coupon!</p>
                                                      </div>
                                                    )}
                                                  </div>
                                                </div>
                                              </div>
                                            );
                                        }
                                      };
                                    
                                      // Render navbar and main content
                                      return (
                                        <div className="flex flex-col h-screen bg-gray-100">
                                          {/* Navbar */}
                                          <header className="bg-white shadow-sm z-10">
                                            <div className="p-4 flex items-center justify-between">
                                              <div className="flex items-center">
                                                <h1 className="text-xl font-bold hidden md:block">Admin Dashboard</h1>
                                                <span className="text-xl font-bold md:hidden">AD</span>
                                              </div>
                                              <nav className="flex space-x-4">
                                                <Link 
                                                  href="#" 
                                                  onClick={() => setActiveSection('dashboard')}
                                                  className={`flex items-center py-3 px-4 ${
                                                    activeSection === 'dashboard' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
                                                  }`}
                                                >
                                                  <div className="mr-3 md:mr-4">
                                                    <BarChart2Icon size={20} />
                                                  </div>
                                                  <span className="hidden md:block">Dashboard</span>
                                                </Link>
                                                
                                                <Link 
                                                  href="#" 
                                                  onClick={() => setActiveSection('users')}
                                                  className={`flex items-center py-3 px-4 ${
                                                    activeSection === 'users' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
                                                  }`}
                                                >
                                                  <div className="mr-3 md:mr-4">
                                                    <UsersIcon size={20} />
                                                  </div>
                                                  <span className="hidden md:block">Users</span>
                                                </Link>
                                                
                                                <Link 
                                                  href="#" 
                                                  onClick={() => setActiveSection('coupons')}
                                                  className={`flex items-center py-3 px-4 ${
                                                    activeSection === 'coupons' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
                                                  }`}
                                                >
                                                  <div className="mr-3 md:mr-4">
                                                    <TagIcon size={20} />
                                                  </div>
                                                  <span className="hidden md:block">Coupons</span>
                                                </Link>
                                                
                                                <Link 
                                                  href="#"
                                                  className="flex items-center py-3 px-4 text-gray-600 hover:bg-gray-50"
                                                >
                                                  <div className="mr-3 md:mr-4">
                                                    <SettingsIcon size={20} />
                                                  </div>
                                                  <span className="hidden md:block">Settings</span>
                                                </Link>
                                                
                                                <Link 
                                                  href="#"
                                                  className="flex items-center py-3 px-4 text-gray-600 hover:bg-gray-50"
                                                >
                                                  <div className="mr-3 md:mr-4">
                                                    <LogOutIcon size={20} />
                                                  </div>
                                                  <span className="hidden md:block">Logout</span>
                                                </Link>
                                              </nav>
                                              <div className="relative">
                                                <button className="flex items-center focus:outline-none">
                                                  <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium mr-2">
                                                    A
                                                  </div>
                                                  <span className="hidden md:block font-medium">Admin User</span>
                                                  <ChevronDownIcon size={16} className="ml-2 text-gray-500" />
                                                </button>
                                              </div>
                                            </div>
                                          </header>
                                          
                                          {/* Main content */}
                                          <main className="flex-1 overflow-y-auto p-4 md:p-6">
                                            <div className="container mx-auto">
                                              {renderContent()}
                                            </div>
                                          </main>
                                          
                                          {/* User Modal */}
                                          <AnimatePresence>
                                            {isUserModalOpen && (
                                              <UserModal error={userError} />
                                            )}
                                          </AnimatePresence>
                                        </div>
                                      );
                                    }