// app/not-found.tsx
import React from 'react';
import { Construction } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-gray-50">
      <div className="text-center max-w-2xl mx-auto p-8 bg-white rounded-lg shadow-md">
        <Construction size={64} className="mx-auto mb-6 text-amber-500" />
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Page Not Found</h1>
        <p className="text-lg text-gray-600 mb-6">
          This page might be under development or doesn't exist. We're working on expanding our platform with new features.
        </p>
        <Link 
          href="/dashboard" 
          className="inline-block px-6 py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 transition-colors"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}