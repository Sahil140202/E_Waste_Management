'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UsersIcon, 
  DollarSignIcon, 
  TruckIcon, 
  TagIcon, 
  StarIcon, 
  GlobeIcon,
  MenuIcon,
  HomeIcon,
  XIcon,
  PlusIcon,
  EditIcon,
  TrashIcon
} from 'lucide-react';

// Redux Toolkit Query Imports
import { 
  useGetCouponsQuery, 
  useCreateCouponMutation, 
  useUpdateCouponMutation, 
  useDeleteCouponMutation 
} from '../../_api_query/couponApi';

// Interfaces
interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  isActive: boolean;
  department?: string;
  lastLogin?: Date;
}

interface Transaction {
  _id: string;
  userId: string;
  amount: number;
  date: Date;
  status: 'completed' | 'pending' | 'failed';
}

interface Pickup {
  _id: string;
  userId: string;
  address: string;
  date: Date;
  status: 'scheduled' | 'in-progress' | 'completed';
}

interface Coupon {
  _id?: string;
  code: string;
  discountType: string;
  discountValue: number;
  expirationDate: Date;
  usageLimit?: number;
  currentUsageCount?: number;
  status: 'active' | 'disabled';
  createdBy: string;
}

interface Review {
  _id: string;
  userId: string;
  rating: number;
  comment: string;
  date: Date;
}

export default function AdminDashboard() {
  // State Management
  const [activeSection, setActiveSection] = useState<'users' | 'transactions' | 'pickups' | 'coupons' | 'reviews' | 'multilingual'>('users');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Coupon Management States
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [currentCoupon, setCurrentCoupon] = useState<Partial<Coupon>>({});
  const [isEditMode, setIsEditMode] = useState(false);

  // Redux Toolkit Query Hooks
  const { data: coupons = [], isLoading: isCouponsLoading } = useGetCouponsQuery();
  const [createCoupon] = useCreateCouponMutation();
  const [updateCoupon] = useUpdateCouponMutation();
  const [deleteCoupon] = useDeleteCouponMutation();

  // Placeholder data (would be replaced with actual API calls)
  const [users] = useState<User[]>([
    { 
      _id: '1', 
      name: 'John Doe', 
      email: 'john@example.com', 
      role: 'user', 
      isActive: true,
      department: 'Sales',
      lastLogin: new Date()
    },
    { 
      _id: '2', 
      name: 'Admin User', 
      email: 'admin@example.com', 
      role: 'admin', 
      isActive: true,
      department: 'IT',
      lastLogin: new Date()
    }
  ]);

  // Coupon Management Handlers
  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditMode && currentCoupon._id) {
        // Update existing coupon
        await updateCoupon({ 
          id: currentCoupon._id, 
          updatedCoupon: currentCoupon 
        }).unwrap();
      } else {
        // Create new coupon
        await createCoupon(currentCoupon).unwrap();
      }
      setIsCouponModalOpen(false);
      setCurrentCoupon({});
    } catch (error) {
      console.error('Coupon operation failed:', error);
      // TODO: Add error handling UI
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await deleteCoupon(id).unwrap();
    } catch (error) {
      console.error('Coupon deletion failed:', error);
      // TODO: Add error handling UI
    }
  };

  // Coupon Management Modal
  const CouponModal = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white p-8 rounded-2xl w-full max-w-lg shadow-2xl"
      >
        <h2 className="text-2xl font-bold mb-6 text-gray-800">
          {isEditMode ? 'Edit Coupon' : 'Create New Coupon'}
        </h2>
        <form onSubmit={handleCouponSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Coupon Code</label>
              <input
                type="text"
                value={currentCoupon.code || ''}
                onChange={(e) => setCurrentCoupon(prev => ({ ...prev, code: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Discount Type</label>
              <select
                value={currentCoupon.discountType || ''}
                onChange={(e) => setCurrentCoupon(prev => ({ ...prev, discountType: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select Discount Type</option>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Discount Value</label>
              <input
                type="number"
                value={currentCoupon.discountValue || ''}
                onChange={(e) => setCurrentCoupon(prev => ({ ...prev, discountValue: Number(e.target.value) }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Expiration Date</label>
              <input
                type="date"
                value={currentCoupon.expirationDate ? new Date(currentCoupon.expirationDate).toISOString().split('T')[0] : ''}
                onChange={(e) => setCurrentCoupon(prev => ({ ...prev, expirationDate: new Date(e.target.value) }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={currentCoupon.status || 'active'}
                onChange={(e) => setCurrentCoupon(prev => ({ ...prev, status: e.target.value as 'active' | 'disabled' }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end space-x-3 mt-6">
            <button
              type="button"
              onClick={() => setIsCouponModalOpen(false)}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              {isEditMode ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );

  // Render Sections
  const renderSection = () => {
    switch (activeSection) {
      case 'users':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg"
          >
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-6 text-gray-800">User Management</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-100">
                    <tr className="text-gray-600">
                      <th className="p-3 text-left">Name</th>
                      <th className="p-3 text-left">Email</th>
                      <th className="p-3 text-left">Role</th>
                      <th className="p-3 text-left">Department</th>
                      <th className="p-3 text-left">Last Login</th>
                      <th className="p-3 text-left">Status</th>
                      <th className="p-3 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user._id} className="border-b hover:bg-gray-50">
                        <td className="p-3">{user.name}</td>
                        <td className="p-3">{user.email}</td>
                        <td className="p-3">
                          <span className={`
                            px-2 py-1 rounded-full text-xs
                            ${user.role === 'admin' ? 'bg-blue-200 text-blue-800' : 'bg-green-200 text-green-800'}
                          `}>
                            {user.role}
                          </span>
                        </td>
                        <td className="p-3">{user.department}</td>
                        <td className="p-3">{user.lastLogin?.toLocaleString()}</td>
                        <td className="p-3">
                          <span className={`
                            px-2 py-1 rounded-full text-xs
                            ${user.isActive ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}
                          `}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="p-3">
                          <button className="bg-blue-500 text-white px-2 py-1 rounded mr-2">Edit</button>
                          <button className="bg-red-500 text-white px-2 py-1 rounded">Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        );
      
      case 'coupons':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg"
          >
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Coupon Management</h2>
                <button 
                  onClick={() => {
                    setCurrentCoupon({});
                    setIsEditMode(false);
                    setIsCouponModalOpen(true);
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center hover:bg-blue-700"
                >
                  <PlusIcon className="mr-2" /> Create Coupon
                </button>
              </div>
              {isCouponsLoading ? (
                <div className="text-center py-4">Loading coupons...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-100">
                      <tr className="text-gray-600">
                        <th className="p-3 text-left">Code</th>
                        <th className="p-3 text-left">Discount Type</th>
                        <th className="p-3 text-left">Value</th>
                        <th className="p-3 text-left">Expiration</th>
                        <th className="p-3 text-left">Status</th>
                        <th className="p-3 text-left">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coupons.map(coupon => (
                        <tr key={coupon._id} className="border-b hover:bg-gray-50">
                          <td className="p-3">{coupon.code}</td>
                          <td className="p-3">{coupon.discountType}</td>
                          <td className="p-3">
                            {coupon.discountType === 'percentage' 
                              ? `${coupon.discountValue}%` 
                              : `$${coupon.discountValue}`}
                          </td>
                          <td className="p-3">{new Date(coupon.expirationDate).toLocaleDateString()}</td>
                          <td className="p-3">
                            <span className={`
                              px-2 py-1 rounded-full text-xs
                              ${coupon.status === 'active' 
                                ? 'bg-green-200 text-green-800' 
                                : 'bg-red-200 text-red-800'}
                            `}>
                              {coupon.status}
                            </span>
                          </td>
                          <td className="p-3">
                            <button 
                              onClick={() => {
                                setCurrentCoupon(coupon);
                                setIsEditMode(true);
                                setIsCouponModalOpen(true);
                              }}
                              className="bg-blue-500 text-white px-2 py-1 rounded mr-2"
                            >
                              <EditIcon size={16} />
                            </button>
                            <button 
                              onClick={() => handleDeleteCoupon(coupon._id!)}
                              className="bg-red-500 text-white px-2 py-1 rounded"
                            >
                              <TrashIcon size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            {isCouponModalOpen && <CouponModal />}
          </motion.div>
        );
      
      // Other sections remain similar to previous implementation
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar and Main Content remain similar to previous implementation */}
      <div className="fixed md:relative z-40 w-64 bg-gray-900 text-gray-200 h-full shadow-2xl">
        {/* Sidebar content */}
        <nav className="p-4">
          {[
            { icon: <UsersIcon />, label: 'Users', section: 'users' },
            { icon: <TagIcon />, label: 'Coupons', section: 'coupons' },
            // Other navigation items
          ].map(item => (
            <button
              key={item.label}
              onClick={() => setActiveSection(item.section as any)}
              className={`
                w-full text-left p-3 rounded flex items-center space-x-3 mb-2
                ${activeSection === item.section 
                  ? 'bg-blue-700 text-white' 
                  : 'hover:bg-gray-800 text-gray-400'}
              `}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 p-8 overflow-y-auto">
        {renderSection()}
      </main>
    </div>
  );
}