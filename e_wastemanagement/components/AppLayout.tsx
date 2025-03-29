// components/AppLayout.tsx
"use client";

import React from 'react';
import Sidebar from './sidebar';

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Sidebar />
      <main className="lg:ml-64 transition-all duration-300 min-h-screen">
        {children}
      </main>
    </div>
  );
};

export default AppLayout;