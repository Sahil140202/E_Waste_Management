'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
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

// Interfaces for different management sections
interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  isActive: boolean;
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
  startDate: Date;
  expirationDate: Date;
  usageLimit: number;
  currentUsageCount: number;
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
  // State management for different sections
  const [activeSection, setActiveSection] = useState<'users' | 'transactions' | 'pickups' | 'coupons' | 'reviews' | 'multilingual'>('users');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Placeholder data states
  const [users, setUsers] = useState<User[]>([
    { _id: '1', name: 'John Doe', email: 'john@example.com', role: 'user', isActive: true },
    { _id: '2', name: 'Admin User', email: 'admin@example.com', role: 'admin', isActive: true }
  ]);

  const [transactions, setTransactions] = useState<Transaction[]>([
    { _id: '1', userId: '1', amount: 500, date: new Date(), status: 'completed' }
  ]);

  const [pickups, setPickups] = useState<Pickup[]>([
    { _id: '1', userId: '1', address: '123 Green St', date: new Date(), status: 'scheduled' }
  ]);

  const [coupons, setCoupons] = useState<Coupon[]>([
    { _id: '1', code: 'EWASTE10', discountType: 'percentage', discountValue: 10, startDate: new Date(), expirationDate: new Date(2024, 11, 31), usageLimit: 100, currentUsageCount: 0, status: 'active', createdBy: 'admin' }
  ]);

  const [reviews, setReviews] = useState<Review[]>([
    { _id: '1', userId: '1', rating: 4, comment: 'Great service!', date: new Date() }
  ]);

  // Coupon management states
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [currentCoupon, setCurrentCoupon] = useState<Partial<Coupon>>({});
  const [isEditMode, setIsEditMode] = useState(false);

  // Fetch coupons (mock implementation)
  const fetchCoupons = async () => {
    // In a real implementation, this would be an API call
    // setCoupons(fetchedCoupons);
  };

  // Create or update coupon
  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Implement actual API logic here
      if (isEditMode) {
        // Update existing coupon
        setCoupons(prev => 
          prev.map(coupon => 
            coupon._id === currentCoupon._id ? { ...coupon, ...currentCoupon } : coupon
          )
        );
      } else {
        // Create new coupon
        setCoupons(prev => [...prev, { 
          ...currentCoupon as Coupon, 
          _id: `${prev.length + 1}`, 
          startDate: new Date(),
          currentUsageCount: 0 
        }]);
      }
      setIsCouponModalOpen(false);
      setCurrentCoupon({});
    } catch (error) {
      console.error('Coupon operation failed:', error);
    }
  };

  // Delete coupon
  const handleDeleteCoupon = (id: string) => {
    setCoupons(prev => prev.filter(coupon => coupon._id !== id));
  };

  // Coupon Management Modal
  const CouponModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg w-96">
        <h2 className="text-xl font-bold mb-4">
          {isEditMode ? 'Edit Coupon' : 'Create New Coupon'}
        </h2>
        <form onSubmit={handleCouponSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Coupon Code</label>
            <input
              type="text"
              value={currentCoupon.code || ''}
              onChange={(e) => setCurrentCoupon(prev => ({ ...prev, code: e.target.value }))}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Discount Type</label>
            <select
              value={currentCoupon.discountType || ''}
              onChange={(e) => setCurrentCoupon(prev => ({ ...prev, discountType: e.target.value }))}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
              required
            >
              <option value="">Select Discount Type</option>
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Discount Value</label>
            <input
              type="number"
              value={currentCoupon.discountValue || ''}
              onChange={(e) => setCurrentCoupon(prev => ({ ...prev, discountValue: Number(e.target.value) }))}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
            <input
              type="date"
              value={currentCoupon.expirationDate ? new Date(currentCoupon.expirationDate).toISOString().split('T')[0] : ''}
              onChange={(e) => setCurrentCoupon(prev => ({ ...prev, expirationDate: new Date(e.target.value) }))}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Usage Limit</label>
            <input
              type="number"
              value={currentCoupon.usageLimit || ''}
              onChange={(e) => setCurrentCoupon(prev => ({ ...prev, usageLimit: Number(e.target.value) }))}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Status</label>
            <select
              value={currentCoupon.status || 'active'}
              onChange={(e) => setCurrentCoupon(prev => ({ ...prev, status: e.target.value as 'active' | 'disabled' }))}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
            >
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsCouponModalOpen(false)}
              className="bg-gray-200 text-gray-800 px-4 py-2 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-teal-500 text-white px-4 py-2 rounded"
            >
              {isEditMode ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // Render sections based on active section
  const renderSection = () => {
    switch (activeSection) {
      case 'users':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-teal-800">User Management</h2>
            <table className="w-full bg-white shadow-md rounded-lg overflow-hidden">
              <thead className="bg-teal-100">
                <tr>
                  <th className="p-3 text-left">Name</th>
                  <th className="p-3 text-left">Email</th>
                  <th className="p-3 text-left">Role</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user._id} className="border-b hover:bg-teal-50">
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
        );
      
      case 'transactions':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-teal-800">Transaction Management</h2>
            <table className="w-full bg-white shadow-md rounded-lg overflow-hidden">
              <thead className="bg-teal-100">
                <tr>
                  <th className="p-3 text-left">User ID</th>
                  <th className="p-3 text-left">Amount</th>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(transaction => (
                  <tr key={transaction._id} className="border-b hover:bg-teal-50">
                    <td className="p-3">{transaction.userId}</td>
                    <td className="p-3">${transaction.amount}</td>
                    <td className="p-3">{transaction.date.toLocaleDateString()}</td>
                    <td className="p-3">
                      <span className={`
                        px-2 py-1 rounded-full text-xs
                        ${
                          transaction.status === 'completed' 
                            ? 'bg-green-200 text-green-800' 
                            : transaction.status === 'pending'
                            ? 'bg-yellow-200 text-yellow-800'
                            : 'bg-red-200 text-red-800'
                        }
                      `}>
                        {transaction.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      
      case 'pickups':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-teal-800">Pickup Management</h2>
            <table className="w-full bg-white shadow-md rounded-lg overflow-hidden">
              <thead className="bg-teal-100">
                <tr>
                  <th className="p-3 text-left">User ID</th>
                  <th className="p-3 text-left">Address</th>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pickups.map(pickup => (
                  <tr key={pickup._id} className="border-b hover:bg-teal-50">
                    <td className="p-3">{pickup.userId}</td>
                    <td className="p-3">{pickup.address}</td>
                    <td className="p-3">{pickup.date.toLocaleDateString()}</td>
                    <td className="p-3">
                      <span className={`
                        px-2 py-1 rounded-full text-xs
                        ${
                          pickup.status === 'scheduled' 
                            ? 'bg-blue-200 text-blue-800' 
                            : pickup.status === 'in-progress'
                            ? 'bg-yellow-200 text-yellow-800'
                            : 'bg-green-200 text-green-800'
                        }
                      `}>
                        {pickup.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <button className="bg-blue-500 text-white px-2 py-1 rounded">Update</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      
      case 'coupons':
        return (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-teal-800">Coupon Management</h2>
              <button 
                onClick={() => {
                  setCurrentCoupon({});
                  setIsEditMode(false);
                  setIsCouponModalOpen(true);
                }}
                className="bg-teal-500 text-white px-4 py-2 rounded flex items-center"
              >
                <PlusIcon className="mr-2" /> Create Coupon
              </button>
            </div>
            <table className="w-full bg-white shadow-md rounded-lg overflow-hidden">
              <thead className="bg-teal-100">
                <tr>
                  <th className="p-3 text-left">Code</th>
                  <th className="p-3 text-left">Discount Type</th>
                  <th className="p-3 text-left">Value</th>
                  <th className="p-3 text-left">Expiry Date</th>
                  <th className="p-3 text-left">Usage</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map(coupon => (
                  <tr key={coupon._id} className="border-b hover:bg-teal-50">
                    <td className="p-3">{coupon.code}</td>
                    <td className="p-3">{coupon.discountType}</td>
                    <td className="p-3">
                      {coupon.discountType === 'percentage' 
                        ? `${coupon.discountValue}%` 
                        : `$${coupon.discountValue}`}
                    </td>
                    <td className="p-3">{new Date(coupon.expirationDate).toLocaleDateString()}</td>
                    <td className="p-3">{coupon.currentUsageCount} / {coupon.usageLimit}</td>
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
            {isCouponModalOpen && <CouponModal />}
          </div>
        );
      
      case 'reviews':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-teal-800">Reviews Management</h2>
            <table className="w-full bg-white shadow-md rounded-lg overflow-hidden">
              <thead className="bg-teal-100">
                <tr>
                  <th className="p-3 text-left">User ID</th>
                  <th className="p-3 text-left">Rating</th>
                  <th className="p-3 text-left">Comment</th>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map(review => (
                  <tr key={review._id} className="border-b hover:bg-teal-50">
                    <td className="p-3">{review.userId}</td>
                    <td className="p-3">
                      <div className="flex items-center">
                        {[...Array(review.rating)].map((_, i) => (
                          <StarIcon key={i} size={16} className="text-yellow-500 fill-current" />
                        ))}
                      </div>
                    </td>
                    <td className="p-3">{review.comment}</td>
                    <td className="p-3">{review.date.toLocaleDateString()}</td>
                    <td className="p-3">
                      <button className="bg-red-500 text-white px-2 py-1 rounded">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      
      case 'multilingual':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-teal-800">Multilingual Support</h2>
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-teal-700 mb-2">Select Default Language</label>
                  <select className="w-full p-2 border rounded border-teal-300">
                    <option>English</option>
                    <option>Spanish</option>
                    <option>French</option>
                    <option>Chinese</option>
                  </select>
                </div>
                <div>
                  <label className="block text-teal-700 mb-2">Available Languages</label>
                  <div className="flex flex-wrap gap-2">
                    {['English', 'Spanish', 'French', 'Chinese', 'Arabic', 'Hindi'].map(lang => (
                      <label key={lang} className="inline-flex items-center">
                        <input 
                          type="checkbox" 
                          className="form-checkbox text-teal-600"
                        />
                        <span className="ml-2">{lang}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <h3 className="text-xl font-semibold text-teal-700 mb-4">Translation Management</h3>
                <button className="bg-teal-500 text-white px-4 py-2 rounded hover:bg-teal-600">
                  Manage Translations
                </button>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-teal-100 to-teal-200">
      {/* Mobile Sidebar Toggle */}
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="fixed top-4 left-4 z-50 md:hidden bg-teal-600 text-white p-2 rounded-full"
      >
        {isSidebarOpen ? <XIcon /> : <MenuIcon />}
      </button>

      {/* Sidebar */}
      <motion.div 
        initial={{ x: '-100%' }}
        animate={{ 
          x: isSidebarOpen || window.innerWidth >= 768 ? 0 : '-100%',
          transition: { type: 'tween' }
        }}
        className="fixed md:relative z-40 w-64 bg-teal-800 text-white h-full shadow-lg"
      >
        <div className="p-6 flex items-center space-x-3 border-b border-teal-700">
          <HomeIcon size={30} />
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        </div>
        <nav className="p-4">
          {[
            { icon: <UsersIcon />, label: 'Users', section: 'users' },
            { icon: <DollarSignIcon />, label: 'Transactions', section: 'transactions' },
            { icon: <TruckIcon />, label: 'Pickups', section: 'pickups' },
            { icon: <TagIcon />, label: 'Coupons', section: 'coupons' },
            { icon: <StarIcon />, label: 'Reviews', section: 'reviews' },
            { icon: <GlobeIcon />, label: 'Multilingual', section: 'multilingual' }
          ].map(item => (
            <button
              key={item.label}
              onClick={() => {
                setActiveSection(item.section as any);
                setIsSidebarOpen(false);
              }}
              className={`
                w-full text-left p-3 rounded flex items-center space-x-3 mb-2
                ${activeSection === item.section 
                  ? 'bg-teal-600 text-white' 
                  : 'hover:bg-teal-700 text-teal-200'}
              `}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Main Content Area */}
      <main className="flex-1 p-8 overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {renderSection()}
        </motion.div>
      </main>
    </div>
  );
}