// components/Sidebar.tsx
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import {
  Home,
  ShoppingCart,
  TrendingUp,
  Shield,
  Gift,
  LogOut,
  Menu,
  X,
  User,
  Settings,
  HelpCircle,
  FileText,
  BarChart2
} from 'lucide-react';

const Sidebar: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const decodeJWT = (token: string) => {
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split('')
            .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        );
        return JSON.parse(jsonPayload);
      } catch (error) {
        console.error('Error decoding JWT token:', error);
        return null;
      }
    };

    // Get the accessToken from cookies
    const token = Cookies.get('accessToken');
    
    if (token) {
      const payload = decodeJWT(token);
      if (payload && payload.role) {
        console.log('User role from token:', payload.role); // Debug log
        setUserRole(payload.role);
      } else {
        console.error('No role found in token payload:', payload);
        setUserRole(null);
      }
    } else {
      console.warn('No access token found in cookies');
      setUserRole(null);
    }
    
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const role = localStorage.getItem('userRole');
    setUserRole(role);
  }, []);

  const navItems = [
    { name: 'Dashboard', icon: Home, href: '/dashboard', roles: ['user', 'admin'] },
    { name: 'Buy', icon: ShoppingCart, href: '/buy', roles: ['user', 'admin'] },
    { name: 'Sell', icon: TrendingUp, href: '/sell', roles: ['user', 'admin'] },
    { name: 'Admin', icon: Shield, href: '/dashboard/admin', roles: ['admin'] },
    { name: 'Manage Coupons', icon: Gift, href: '/coupon', roles: ['admin'] },
    //{ name: 'Reports', icon: FileText, href: '/reports', roles: ['user', 'admin'] },
    { name: 'My Purchases', icon: FileText, href: '/purchase', roles: ['user', 'admin'] },
    //{ name: 'Analytics', icon: BarChart2, href: '/analytics', roles: ['user', 'admin'] },
    { name: 'Profile', icon: User, href: '/profile', roles: ['user', 'admin'] },
    //{ name: 'Settings', icon: Settings, href: '/settings', roles: ['user', 'admin'] },
    //{ name: 'Help', icon: HelpCircle, href: '/help', roles: ['user', 'admin'] },
  ];

  const handleLogout = async () => {
    try {
      // Call the server-side API to clear cookies
      await fetch('/api/auth/logout', {
        method: 'GET',
        credentials: 'include'
      });
  
      // Clear cookies client-side as well (for instant feedback)
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
      Cookies.remove('userId');
      localStorage.removeItem('userRole');
  
      // Redirect to landing page
      router.push('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };
  
  // Filter navigation items based on user role
  const filteredNavItems = navItems.filter(item => {
    // If we don't know the role yet (still loading) or no role is required, show the item
    if (isLoading || !item.roles || item.roles.length === 0) {
      return true;
    }
    
    // Only show the item if the user has the required role
    return userRole && item.roles.includes(userRole);
  });

  // Debug logs
  // console.log('Current user role:', userRole);
  // console.log('Filtered nav items:', filteredNavItems.map(item => item.name));

  return (
    <>
      {/* Mobile Navigation Toggle */}
      <div className="block lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="bg-green-500 text-white p-2 rounded-full shadow-lg"
        >
          {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar - Desktop & Mobile */}
      <div
        className={`fixed inset-y-0 left-0 z-40 transition-all duration-300 lg:translate-x-0 
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} 
          ${isCollapsed ? 'w-20' : 'w-64'}
          bg-white shadow-xl flex flex-col`}
      >
        {/* Logo & Toggle */}
        <div className={`p-4 border-b border-gray-100 flex ${isCollapsed ? 'justify-center' : 'justify-between'} items-center`}>
          {!isCollapsed && <h2 className="font-bold text-xl text-green-600">E-Waste App</h2>}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:block text-gray-500 hover:text-gray-700"
          >
            <Menu size={20} />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto py-4">
          <nav className="px-2 space-y-1">
            {filteredNavItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center py-3 px-3 rounded-lg transition-colors
                    ${isActive 
                      ? 'bg-green-50 text-green-600' 
                      : 'hover:bg-gray-50 text-gray-700'} 
                    ${isCollapsed ? 'justify-center' : 'justify-start'}
                  `}
                >
                  <item.icon size={20} />
                  {!isCollapsed && <span className="ml-3">{item.name}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* For debugging - show current user role */}
        {!isCollapsed && (
          <div className="px-4 py-2 text-sm text-gray-500">
            Role: {userRole || 'Unknown'}
          </div>
        )}

        {/* Logout Button */}
        <div className={`p-4 border-t border-gray-100 ${isCollapsed ? 'flex justify-center' : ''}`}>
          <button
            onClick={handleLogout}
            className={`flex items-center text-red-500 hover:bg-red-50 py-3 rounded-lg w-full transition-colors
              ${isCollapsed ? 'justify-center px-3' : 'px-3'}`}
          >
            <LogOut size={20} />
            {!isCollapsed && <span className="ml-3">Logout</span>}
          </button>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/30 lg:hidden z-30"
          onClick={() => setIsMobileOpen(false)} 
        />
      )}
    </>
  );
};

export default Sidebar;