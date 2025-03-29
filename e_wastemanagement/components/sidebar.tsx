// components/Sidebar.tsx
"use client";

import React, { useState } from 'react';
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
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { name: 'Dashboard', icon: Home, href: '/dashboard' },
    { name: 'Buy', icon: ShoppingCart, href: '/buy' },
    { name: 'Sell', icon: TrendingUp, href: '/sell' },
    { name: 'Admin', icon: Shield, href: '/dashboard/admin' },
    { name: 'Manage Coupons', icon: Gift, href: '/coupon' },
    { name: 'Reports', icon: FileText, href: '/reports' },
    { name: 'Analytics', icon: BarChart2, href: '/analytics' },
    { name: 'Profile', icon: User, href: '/profile' },
    { name: 'Settings', icon: Settings, href: '/settings' },
    { name: 'Help', icon: HelpCircle, href: '/help' },
  ];

  const handleLogout = () => {
    // Clear both token and accessToken cookies
    Cookies.remove('token');
    Cookies.remove('accessToken');
    
    // Clear any other potential auth-related cookies
    Cookies.remove('refreshToken');
    Cookies.remove('userId');
    
    // Redirect to landing page
    router.push('/');
  };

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
            {navItems.map((item) => {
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