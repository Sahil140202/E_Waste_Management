"use client";

import React, { useState } from 'react';
import { 
  Truck, 
  IndianRupee, 
  Globe,
  ShieldCheck,
  TrendingUp, 
  Activity,
  Zap,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { useRouter } from 'next/navigation';
import { useGetUserSellItemsQuery } from '../../_api_query/sellApi';
import { useGetUserPurchasesQuery } from '../../_api_query/purchaseApi';

// Environmental Impact Data - Keeping as static/mock data as requested
const environmentalImpactData = [
  { category: 'E-Waste Diverted', value: 2750, unit: 'kg' },
  { category: 'Carbon Saved', value: 1540, unit: 'kg CO2' },
  { category: 'Recycled Devices', value: 356, unit: 'Units' }
];

const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const router = useRouter();

  // Fetch data from the APIs
  const { data: sellItems, isLoading: sellItemsLoading } = useGetUserSellItemsQuery();
  const { data: purchasesData, isLoading: purchasesLoading } = useGetUserPurchasesQuery({
    limit: 10,
    page: 1
  });

  // Calculate dashboard stats from API data
  const calculateStats = () => {
    if (!sellItems || sellItemsLoading || !purchasesData || purchasesLoading) {
      return {
        totalOrders: 0,
        totalEarnings: 0
      };
    }

    const totalOrders = (purchasesData?.totalCount || 0) + (sellItems?.length || 0);
    const totalEarnings = sellItems.reduce((sum, item) => sum + (item.estimatedPrice || 0), 0);

    return {
      totalOrders,
      totalEarnings
    };
  };

  // Generate earnings trend data from sold items
  const generateEarningsTrendData = () => {
    if (!sellItems || sellItemsLoading) {
      return [];
    }

    // Group items by month and calculate earnings
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    // Create a map for the last 6 months
    const monthsMap: Record<string, { month: string; earnings: number; orders: number }> = {};
    for (let i = 0; i < 6; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthKey = date.toLocaleDateString('en-US', { month: 'short' });
      monthsMap[monthKey] = { month: monthKey, earnings: 0, orders: 0 };
    }
    
    // Fill the map with data from API
    sellItems.forEach(item => {
      if (!item.createdAt) return;
      
      const createdAt = new Date(item.createdAt);
      if (createdAt >= sixMonthsAgo) {
        const monthKey = createdAt.toLocaleDateString('en-US', { month: 'short' });
        if (monthsMap[monthKey]) {
          monthsMap[monthKey].earnings += item.estimatedPrice || 0;
          monthsMap[monthKey].orders += 1;
        }
      }
    });
    
    // Convert map to array and sort by month
    return Object.values(monthsMap).reverse();
  };

  // Generate recent listings data
  const getRecentListings = () => {
    if (!sellItems || sellItemsLoading) {
      return [];
    }

    // Create a new array with the items we need before sorting
    const itemsCopy = [...sellItems].map(item => ({
      _id: item._id || '',
      createdAt: item.createdAt,
      status: item.status,
      brand: item.brand,
      model: item.model,
      deviceType: item.deviceType,
      estimatedPrice: item.estimatedPrice,
      purchaseId: item.purchaseId
    }));

    // Now sort the copy
    return itemsCopy
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB.getTime() - dateA.getTime();
      })
      .slice(0, 3)
      .map(item => ({
        id: item._id,
        date: item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString(),
        status: item.status,
        items: [`${item.brand} ${item.model} (${item.deviceType})`],
        estimatedValue: item.estimatedPrice,
        location: item.purchaseId ? 'Scheduled Pickup' : 'Pending Listing'
      }));
  };

  const stats = calculateStats();
  const earningsData = generateEarningsTrendData();
  const recentListings = getRecentListings();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 flex justify-between items-center"
        >
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              E-Waste Dashboard
            </h1>
            <p className="text-gray-600">
              Sustainable electronics recycling management
            </p>
          </div>
        </motion.header>

        {/* Navigation Tabs */}
        <div className="flex mb-6 bg-white rounded-full shadow-md p-1">
          {[
            { id: 'overview', label: 'Overview', icon: Globe },
            { id: 'environmental', label: 'Environmental Impact', icon: ShieldCheck }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center px-6 py-2 rounded-full transition-all
                ${activeTab === id 
                  ? 'bg-green-500 text-white' 
                  : 'text-gray-600 hover:bg-gray-100'
                }
              `}
            >
              <Icon className="mr-2 w-5 h-5" />
              {label}
            </button>
          ))}
        </div>

        {/* Conditional Rendering Based on Active Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Stats Cards */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ staggerChildren: 0.1 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8"
            >
              {[ 
                { 
                  icon: Truck, 
                  title: "Total Orders", 
                  value: stats.totalOrders,
                  color: "bg-blue-100 text-blue-600"
                },
                { 
                  icon: IndianRupee, 
                  title: "Total Earnings", 
                  value: `₹${stats.totalEarnings.toFixed(2)}`,
                  color: "bg-green-100 text-green-600"
                }
              ].map(({ icon: Icon, title, value, color }) => (
                <motion.div
                  key={title}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className={`${color} p-6 rounded-2xl shadow-md flex items-center justify-between hover:shadow-xl transition-all`}
                >
                  <div>
                    <h3 className="text-sm font-medium mb-2">{title}</h3>
                    <p className="text-2xl font-bold">{value}</p>
                  </div>
                  <Icon className="w-10 h-10 opacity-70" />
                </motion.div>
              ))}
            </motion.div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Earnings Chart */}
              <motion.div
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="lg:col-span-2 bg-white rounded-2xl shadow-lg p-6"
              >
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold flex items-center">
                    <TrendingUp className="mr-2 text-green-500" />
                    Earnings Trend (₹)
                  </h2>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <Zap className="w-4 h-4" />
                    <span>Last 6 Months</span>
                  </div>
                </div>
                <div className="h-[300px]">
                  {sellItemsLoading ? (
                    <div className="flex justify-center items-center h-full">
                      <p>Loading earnings data...</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={earningsData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#f8f9fa', 
                            border: '1px solid #e9ecef',
                            borderRadius: '8px'
                          }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="earnings" 
                          stroke="#10b981" 
                          strokeWidth={3}
                          dot={{ r: 6 }}
                          activeDot={{ r: 8 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </motion.div>

              {/* Recent Listings */}
              <motion.div
                initial={{ x: 50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-2xl shadow-lg p-6"
              >
                <h2 className="text-xl font-semibold flex items-center mb-4">
                  <Activity className="mr-2 text-blue-500" />
                  Recent Listings
                </h2>
                {sellItemsLoading ? (
                  <div className="flex justify-center items-center h-32">
                    <p>Loading recent items...</p>
                  </div>
                ) : recentListings.length > 0 ? (
                  <div className="space-y-4">
                    {recentListings.map((listing) => (
                      <motion.div
                        key={listing.id}
                        whileHover={{ scale: 1.02 }}
                        className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex justify-between items-center"
                      >
                        <div>
                          <p className="font-medium text-gray-800">
                            {listing.items.join(', ')}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(listing.date).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-semibold text-gray-700">
                            ₹{listing.estimatedValue?.toFixed(2) || '0.00'}
                          </span>
                          <span 
                            className={`px-2 py-1 rounded-full text-xs font-bold 
                              ${listing.status === 'pending' 
                                ? 'bg-yellow-100 text-yellow-600' 
                                : listing.status === 'listed'
                                ? 'bg-blue-100 text-blue-600'
                                : listing.status === 'sold' 
                                ? 'bg-green-100 text-green-600'
                                : 'bg-gray-100 text-gray-600'
                              }
                            `}
                          >
                            {listing.status}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="flex justify-center items-center h-32 bg-gray-50 rounded-xl">
                    <p className="text-gray-500">No items found</p>
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}

        {activeTab === 'environmental' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-6 flex items-center">
              <ShieldCheck className="mr-3 text-green-500" /> 
              Environmental Impact
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {environmentalImpactData.map((impact) => (
                <motion.div
                  key={impact.category}
                  whileHover={{ scale: 1.05 }}
                  className="bg-green-50 p-6 rounded-2xl text-center"
                >
                  <div className="text-4xl font-bold text-green-600 mb-2">
                    {impact.value}
                  </div>
                  <div className="text-sm text-green-800">
                    {impact.category}
                  </div>
                  <div className="text-xs text-green-600">
                    {impact.unit}
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="mt-8">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={environmentalImpactData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;