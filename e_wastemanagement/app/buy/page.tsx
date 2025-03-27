'use client';

import { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Laptop, 
  Tablet, 
  Filter,
  Search,
  ShoppingCart,
  ChevronDown,
  Tag
} from "lucide-react";

interface EWasteItem {
  _id: string;
  deviceType: string;
  brand: string;
  model: string;
  condition: string;
  estimatedPrice: number;
  weight: number;
  images: string[];
  createdAt: Date;
}

export default function BuyPage() {
  const [items, setItems] = useState<EWasteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deviceTypeFilter, setDeviceTypeFilter] = useState("All");
  const [conditionFilter, setConditionFilter] = useState("All");
  const [priceRange, setPriceRange] = useState({ min: 0, max: 1000 });
  const [searchTerm, setSearchTerm] = useState("");
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    fetchEWasteItems();
  }, [deviceTypeFilter, conditionFilter, priceRange, searchTerm]);

  const fetchEWasteItems = async () => {
    try {
      setIsLoading(true);
      const queryParams = new URLSearchParams({
        deviceType: deviceTypeFilter === "All" ? "" : deviceTypeFilter,
        condition: conditionFilter === "All" ? "" : conditionFilter,
        minPrice: priceRange.min.toString(),
        maxPrice: priceRange.max.toString(),
        search: searchTerm
      });

      const response = await fetch(`/api/buy?${queryParams}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch e-waste items');
      }

      const data = await response.json();
      setItems(data.items);
      setIsLoading(false);
    } catch (err) {
      console.error(err);
      setIsLoading(false);
    }
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case "Smartphone":
        return <Smartphone className="text-blue-500" size={24} />;
      case "Laptop":
        return <Laptop className="text-purple-500" size={24} />;
      case "Tablet":
        return <Tablet className="text-teal-500" size={24} />;
      default:
        return <Smartphone className="text-blue-500" size={24} />;
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case "Like New":
        return "bg-green-100 text-green-800 border-green-200";
      case "Good":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Broken":
        return "bg-amber-100 text-amber-800 border-amber-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      <div 
        className={`w-full max-w-5xl bg-white rounded-2xl shadow-xl overflow-hidden transition-all duration-700 ${
          isVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform translate-y-8"
        }`}
      >
        {/* Header Section */}
        <div className="relative bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white overflow-hidden">
          <div className="flex items-center mb-2">
            <div className="bg-white bg-opacity-20 p-2 rounded-full mr-3">
              <ShoppingCart size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold">Buy Refurbished E-Waste</h1>
          </div>
          <p className="text-sm text-white text-opacity-90">
            Find affordable, eco-friendly electronic devices. Help reduce e-waste!
          </p>
        </div>

        {/* Filters Section */}
        <div className="p-6 bg-gray-50 border-b border-gray-100">
          <form onSubmit={(e) => { e.preventDefault(); fetchEWasteItems(); }} className="flex space-x-4">
            {/* Device Type Filter */}
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Filter size={20} className="text-gray-400" />
              </div>
              <select 
                className="w-full pl-10 p-3 border border-gray-200 rounded-lg bg-white shadow-sm appearance-none text-gray-900 font-medium"
                value={deviceTypeFilter}
                onChange={(e) => setDeviceTypeFilter(e.target.value)}
              >
                <option value="All">All Devices</option>
                <option value="Smartphone">Smartphone</option>
                <option value="Laptop">Laptop</option>
                <option value="Tablet">Tablet</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <ChevronDown size={18} className="text-gray-400" />
              </div>
            </div>

            {/* Condition Filter */}
            <div className="flex-1 relative">
              <select 
                className="w-full p-3 border border-gray-200 rounded-lg bg-white shadow-sm appearance-none text-gray-900 font-medium"
                value={conditionFilter}
                onChange={(e) => setConditionFilter(e.target.value)}
              >
                <option value="All">All Conditions</option>
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Broken">Broken</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <ChevronDown size={18} className="text-gray-400" />
              </div>
            </div>

            {/* Search Input */}
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={20} className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search by brand or model"
                className="w-full pl-10 p-3 border border-gray-200 rounded-lg bg-white shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </form>
        </div>

        {/* Items Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            <div className="col-span-full text-center py-10">
              <p className="text-gray-500">Loading devices...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="col-span-full text-center py-10">
              <p className="text-gray-500">No devices found matching your filters.</p>
            </div>
          ) : (
            items.map((item) => (
              <div 
                key={item._id} 
                className="bg-white border border-gray-100 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden"
              >
                {/* Device Image Placeholder */}
                <div className="w-full h-48 bg-gray-100 flex items-center justify-center">
                  {getDeviceIcon(item.deviceType)}
                </div>

                <div className="p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-bold">{item.brand} {item.model}</h3>
                    <span 
                      className={`px-2 py-1 rounded-full text-xs font-medium ${getConditionColor(item.condition)}`}
                    >
                      {item.condition}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center">
                      <Tag size={16} className="text-green-500 mr-2" />
                      <span className="text-xl font-bold text-green-600">
                        ${item.estimatedPrice.toFixed(2)}
                      </span>
                    </div>
                    <button 
                      className="bg-purple-500 text-white px-3 py-2 rounded-lg hover:bg-purple-600 transition-colors"
                      onClick={() => {/* Add to cart or details page logic */}}
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}