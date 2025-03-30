'use client';

import { useState, useEffect } from 'react';
import BuyForm from './buyForm';
import { 
  Smartphone, 
  Laptop, 
  Tablet, 
  ShoppingCart,
  Tag,
  Star,
  StarHalf,
  Info
} from "lucide-react";
import { useGetBuyItemsQuery, useUpdateBuyItemMutation } from '@/app/_api_query/buyApi';
import { useSubmitRatingMutation, useGetItemRatingsQuery } from '@/app/_api_query/ratingApi';
import { jwtDecode } from 'jwt-decode';

export interface EWasteItem {
  _id: string | undefined; // Allow undefined to match the imported type
  deviceType: string;
  brand: string;
  model: string;
  condition: string;
  estimatedPrice: number;
  weight: number;
  images: string[];
  status: string;
  userId?: string;
  buyerId?: string;
  sellerName?: string; // Name of the seller (optional)
  createdAt: Date;
  updatedAt?: Date;
  averageRating?: number;
  totalRatings?: number;
  purchaseDetails?: {
    deliveryAddress: string;
    googleMapsLink: string;
    // Other purchase details as needed
  };
}

// Star Rating Component for display
const StarRating = ({ rating }: { rating: number }) => {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
  
  return (
    <div className="flex items-center">
      {[...Array(fullStars)].map((_, i) => (
        <Star key={`full-${i}`} className="text-yellow-500 fill-yellow-500" size={16} />
      ))}
      {halfStar && <StarHalf className="text-yellow-500 fill-yellow-500" size={16} />}
      {[...Array(emptyStars)].map((_, i) => (
        <Star key={`empty-${i}`} className="text-gray-300" size={16} />
      ))}
      <span className="ml-1 text-sm text-gray-600">({rating.toFixed(1)})</span>
    </div>
  );
};

// User Rating Input Component
const RatingInput = ({ itemId, onRatingSubmit }: { itemId: string, onRatingSubmit: () => void }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [submitRating, { isLoading }] = useSubmitRatingMutation();

  // Extract user ID from JWT in cookies when component mounts
  useEffect(() => {
    const getCookieValue = (name: string) => {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      return match ? match[2] : null;
    };

    // Try to get token from cookies - check both possible cookie names
    const token = getCookieValue('token') || getCookieValue('accessToken') || localStorage.getItem('accessToken');
    
    if (token) {
      try {
        const decoded = jwtDecode<any>(token);
        // Extract user ID from the decoded token - adjust based on your JWT structure
        setUserId(decoded.sub || decoded.id || decoded.userId || decoded._id);
      } catch (error) {
        console.error("Error decoding JWT:", error);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userId) {
      // Handle not logged in case
      alert("Please log in to submit a rating");
      return;
    }
    
    try {
      await submitRating({
        itemId,
        userId,
        rating,
        comment: comment.trim() || undefined
      }).unwrap();
      
      // Reset form
      setRating(0);
      setComment("");
      setShowForm(false);
      onRatingSubmit();
    } catch (error) {
      console.error("Failed to submit rating:", error);
    }
  };

  return (
    <div className="mt-2">
      {!userId ? (
        <div className="text-sm text-gray-600">
          <a href="/auth" className="text-purple-600 hover:text-purple-800 underline">Log in</a> to rate this item
        </div>
      ) : !showForm ? (
        <button 
          onClick={() => setShowForm(true)}
          className="text-sm text-purple-600 hover:text-purple-800 underline"
        >
          Rate this item
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={20}
                className={`cursor-pointer ${
                  (hoverRating || rating) >= star
                    ? "text-yellow-500 fill-yellow-500"
                    : "text-gray-300"
                }`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
              />
            ))}
          </div>
          
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add a comment (optional)"
            className="w-full p-2 text-sm border border-gray-200 rounded"
            rows={2}
          />
          
          <div className="flex space-x-2">
            <button
              type="submit"
              disabled={rating === 0 || isLoading}
              className="px-3 py-1 text-sm bg-purple-500 text-white rounded hover:bg-purple-600 disabled:bg-gray-300"
            >
              {isLoading ? "Submitting..." : "Submit"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1 text-sm border border-gray-200 rounded hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

// Item Rating Display Component
const ItemRatings = ({ itemId }: { itemId: string }) => {
  const { data, isLoading, refetch } = useGetItemRatingsQuery(itemId);
  
  if (isLoading) {
    return <div className="text-sm text-gray-500">Loading ratings...</div>;
  }
  
  if (!data) {
    return <div className="text-sm text-gray-500">No ratings available</div>;
  }
  
  return (
    <div className="mt-2">
      <div className="flex items-center">
        <StarRating rating={data.averageRating || 0} />
        <span className="ml-2 text-sm text-gray-600">
          ({data.totalRatings || 0} {data.totalRatings === 1 ? 'review' : 'reviews'})
        </span>
      </div>
      <RatingInput itemId={itemId} onRatingSubmit={refetch} />
    </div>
  );
};

export default function BuyPage() {
  const [deviceTypeFilter, setDeviceTypeFilter] = useState("All");
  const [conditionFilter, setConditionFilter] = useState("All");
  const [priceRange, setPriceRange] = useState({ min: 0, max: 100000 }); // Increased max for realistic price range
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<EWasteItem | null>(null);
  const [updateBuyItem] = useUpdateBuyItemMutation();
  const [userId, setUserId] = useState<string | null>(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  // Get the user ID on component mount
  useEffect(() => {
    const getCookieValue = (name: string) => {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      return match ? match[2] : null;
    };

    const token = getCookieValue('token') || getCookieValue('accessToken') || localStorage.getItem('accessToken');
    
    if (token) {
      try {
        const decoded = jwtDecode<any>(token);
        setUserId(decoded.sub || decoded.id || decoded.userId || decoded._id);
      } catch (error) {
        console.error("Error decoding JWT:", error);
      }
    }
  }, []);

  // Prepare query parameters for the API
  const queryParams = {
    deviceType: deviceTypeFilter !== "All" ? deviceTypeFilter : undefined,
    condition: conditionFilter !== "All" ? conditionFilter : undefined,
    minPrice: priceRange.min,
    maxPrice: priceRange.max,
    search: searchTerm || undefined,
    page: currentPage,
    limit: 12,
    // Filter to only show items with status "listed", excluding user's own items
    status: "listed",
    excludeUserId: userId || undefined
  };

  // Fetch items using the RTK Query hook
  const { data, isLoading, isFetching, refetch } = useGetBuyItemsQuery(queryParams);
  
  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [deviceTypeFilter, conditionFilter, priceRange, searchTerm]);

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType.toLowerCase()) {
      case "smartphone":
        return <Smartphone className="text-blue-500" size={48} />;
      case "laptop":
        return <Laptop className="text-purple-500" size={48} />;
      case "tablet":
        return <Tablet className="text-teal-500" size={48} />;
      default:
        return <Smartphone className="text-blue-500" size={48} />;
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition.toLowerCase()) {
      case "like new":
      case "new":
        return "bg-green-100 text-green-800 border-green-200";
      case "good":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "fair":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "broken":
      case "poor":
        return "bg-amber-100 text-amber-800 border-amber-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleBuyClick = (item: EWasteItem) => {
    if (!item._id) {
      console.error("Item ID is undefined");
      return;
    }
    
    // Check if user is logged in
    if (!userId) {
      alert("Please log in to purchase items");
      // Redirect to login page or show login modal
      return;
    }
    
    // Check if user is trying to buy their own item
    if (item.userId === userId) {
      alert("You cannot purchase your own listed items");
      return;
    }
    
    setSelectedItem(item);
  };

  const handleCloseBuyForm = () => {
    setSelectedItem(null);
  };

  const handleCompletePurchase = async (itemId: string, buyerDetails: any) => {
    try {
      await updateBuyItem({
        id: itemId,
        updates: {
          status: 'sold',
          buyerId: userId ?? undefined,
          purchaseDetails: {
            deliveryAddress: buyerDetails.address,
            googleMapsLink: buyerDetails.googleMapsLink || `https://maps.google.com/?q=${encodeURIComponent(buyerDetails.address)}`,
            purchaseDate: new Date().toISOString(),
            contactNumber: buyerDetails.contactNumber,
            // Add any other purchase details
          }
        }
      }).unwrap();
      
      // Show success message
      setShowSuccessMessage(true);
      // Hide success message after 5 seconds
      setTimeout(() => setShowSuccessMessage(false), 5000);
      
      // Close the modal and refresh the data
      setSelectedItem(null);
      refetch();
    } catch (error) {
      console.error('Failed to complete purchase:', error);
      alert('Failed to complete purchase. Please try again.');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
          <div className="flex items-center mb-2">
            <div className="bg-white bg-opacity-20 p-2 rounded-full mr-3">
              <ShoppingCart size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold">Buy Refurbished E-Waste</h1>
          </div>
          <p className="text-sm text-white text-opacity-90">
            Browse and buy affordable, eco-friendly electronic devices from other users. Help reduce e-waste!
          </p>
        </div>

        {/* Success Message */}
        {showSuccessMessage && (
          <div className="bg-green-100 border-l-4 border-green-500 p-4 mb-4 text-green-700">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm">Item purchased successfully! The seller will contact you soon with delivery details.</p>
              </div>
            </div>
          </div>
        )}

        {/* Filters Section */}
        <div className="p-6 bg-gray-50 border-b border-gray-100">
          <form className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Device Type Filter */}
            <div className="relative">
              <select 
                className="w-full p-3 border border-gray-200 rounded-lg bg-white shadow-sm appearance-none text-gray-800 font-medium"
                value={deviceTypeFilter}
                onChange={(e) => setDeviceTypeFilter(e.target.value)}
              >
                <option value="All">All Devices</option>
                <option value="Smartphone">Smartphone</option>
                <option value="Laptop">Laptop</option>
                <option value="Tablet">Tablet</option>
                <option value="Desktop">Desktop</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Condition Filter */}
            <div className="relative">
              <select 
                className="w-full p-3 border border-gray-200 rounded-lg bg-white shadow-sm appearance-none text-gray-800 font-medium"
                value={conditionFilter}
                onChange={(e) => setConditionFilter(e.target.value)}
              >
                <option value="All">All Conditions</option>
                <option value="New">Like New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Broken/Poor</option>
              </select>
            </div>

            {/* Price Range Filters */}
            <div className="relative">
              <input
                type="number"
                placeholder="Min Price"
                className="w-full p-3 border border-gray-200 rounded-lg bg-white shadow-sm text-gray-800"
                value={priceRange.min}
                onChange={(e) => setPriceRange(prev => ({...prev, min: Number(e.target.value)}))}
                min={0}
                max={100000}
              />
            </div>
            <div className="relative">
              <input
                type="number"
                placeholder="Max Price"
                className="w-full p-3 border border-gray-200 rounded-lg bg-white shadow-sm text-gray-800"
                value={priceRange.max}
                onChange={(e) => setPriceRange(prev => ({...prev, max: Number(e.target.value)}))}
                min={0}
                max={100000}
              />
            </div>

            {/* Search Input */}
            <div className="col-span-full relative">
              <input
                type="text"
                placeholder="Search by brand, model, device type, or condition"
                className="w-full p-3 border border-gray-200 rounded-lg bg-white shadow-sm text-gray-800"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </form>
        </div>

        {/* Items Grid */}
        <div className="p-6">
          {isLoading || isFetching ? (
            <div className="text-center py-10">
              <p className="text-gray-700 text-xl">Loading devices...</p>
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl p-6">
              <Info className="mx-auto mb-4 text-gray-400 w-12 h-12" />
              <p className="text-gray-700 text-xl mb-2">No devices found matching your filters.</p>
              <p className="text-gray-600">Try adjusting your search criteria or check back later for new listings.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                {data.items.map((item) => (
                  <div 
                    key={item._id} 
                    className="bg-white border border-gray-100 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden transform hover:scale-105"
                  >
                    {/* Device Image */}
                    <div className="w-full h-56 bg-gray-100 flex items-center justify-center relative">
                      {item.images && item.images.length > 0 ? (
                        <img 
                          src={item.images[0]} 
                          alt={`${item.brand} ${item.model}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        getDeviceIcon(item.deviceType)
                      )}
                      
                      {/* Status Badge */}
                      {item.status === 'sold' && (
                        <div className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                          SOLD OUT
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-bold text-gray-800">{item.brand} {item.model}</h3>
                        <span 
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getConditionColor(item.condition)}`}
                        >
                          {item.condition}
                        </span>
                      </div>
                      
                      {/* Device Type */}
                      <p className="text-sm text-gray-600 mb-2">
                        <span className="capitalize">{item.deviceType}</span>
                        {item.weight && ` • ${item.weight} kg`}
                      </p>

                      {/* Seller Info (if available) */}
                      {item.sellerName && (
                        <p className="text-sm text-gray-500 mb-2">
                          Listed by: {item.sellerName}
                        </p>
                      )}

                      {/* Rating Display Section */}
                      {item._id && <ItemRatings itemId={item._id} />}

                      <div className="flex justify-between items-center mt-3">
                        <div className="flex items-center">
                          <Tag size={16} className="text-green-500 mr-2" />
                          <span className="text-xl font-bold text-green-600">
                          ₹{item.estimatedPrice.toFixed(2)}
                          </span>
                        </div>
                        <button 
                          className={`px-3 py-2 rounded-lg transition-colors ${
                            item.status === 'sold' 
                              ? 'bg-gray-300 text-gray-600 cursor-not-allowed' 
                              : 'bg-purple-500 text-white hover:bg-purple-600'
                          }`}
                          onClick={() => item._id && handleBuyClick(item as EWasteItem)}
                          disabled={item.status === 'sold' || item.userId === userId}
                        >
                          {item.status === 'sold' 
                            ? 'Sold Out' 
                            : item.userId === userId 
                              ? 'Your Listing' 
                              : 'Buy Now'
                          }
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {data.totalPages > 1 && (
                <div className="flex justify-center items-center space-x-4 mt-6">
                  <button 
                    onClick={() => setCurrentPage(prev => prev - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center px-4 py-2 bg-purple-500 text-white rounded-lg disabled:opacity-50 hover:bg-purple-600 transition-colors"
                  >
                    Previous
                  </button>
                  
                  <span className="text-gray-700">
                    Page {data.page} of {data.totalPages}
                  </span>
                  
                  <button 
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    disabled={currentPage === data.totalPages}
                    className="flex items-center px-4 py-2 bg-purple-500 text-white rounded-lg disabled:opacity-50 hover:bg-purple-600 transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Buy Form Modal */}
        {selectedItem && (
          <BuyForm 
            item={selectedItem} 
            onClose={handleCloseBuyForm}
            onCompletePurchase={handleCompletePurchase}
          />
        )}
      </div>
    </div>
  );
}