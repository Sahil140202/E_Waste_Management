'use client';

import { useState } from 'react';
import { 
  useGetUserSellItemsQuery, 
  useDeleteSellItemMutation,
  EWasteItem 
} from './../_api_query/sellApi';
import SellForm from './SellForm';
import { 
  Trash2, 
  Edit, 
  Plus, 
  DollarSign, 
  Info 
} from 'lucide-react';

export default function SellPage() {
  const { data: sellItems, isLoading, error } = useGetUserSellItemsQuery();
  const [deleteSellItem] = useDeleteSellItemMutation();
  const [selectedItem, setSelectedItem] = useState<EWasteItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await deleteSellItem(id).unwrap();
      } catch (err) {
        console.error('Failed to delete item', err);
        alert('Failed to delete item');
      }
    }
  };

  const handleEdit = (item: EWasteItem) => {
    setSelectedItem(item);
    setIsFormOpen(true);
  };

  const renderStatusBadge = (status: string) => {
    const statusColors = {
      pending: 'bg-yellow-100 text-yellow-800',
      listed: 'bg-green-100 text-green-800',
      sold: 'bg-blue-100 text-blue-800',
      removed: 'bg-red-100 text-red-800'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status as keyof typeof statusColors]}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center">
          <DollarSign className="mr-3 text-green-600" />
          My E-Waste Sales
        </h1>
        <button 
          onClick={() => {
            setSelectedItem(null);
            setIsFormOpen(true);
          }}
          className="flex items-center bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition"
        >
          <Plus className="mr-2" /> Add New Item
        </button>
      </div>

      {/* Sell Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 w-full max-w-md relative">
            <button 
              onClick={() => setIsFormOpen(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-800"
            >
              ✕
            </button>
            <SellForm 
              initialData={selectedItem} 
              onClose={() => setIsFormOpen(false)} 
            />
          </div>
        </div>
      )}

      {/* Items List */}
      {isLoading ? (
        <div className="text-center py-8">
          <Info className="mx-auto mb-4 text-blue-500" />
          <p>Loading your e-waste items...</p>
        </div>
      ) : error ? (
        <div className="text-center py-8 text-red-500">
          Failed to load items. Please try again.
        </div>
      ) : sellItems?.length === 0 ? (
        <div className="text-center py-8">
          <Info className="mx-auto mb-4 text-gray-500" />
          <p>You haven't listed any e-waste items yet.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sellItems?.map((item) => (
            <div 
              key={item._id} 
              className="bg-white shadow-md rounded-xl overflow-hidden hover:shadow-lg transition"
            >
              {/* Item Image or Placeholder */}
              <div className="h-48 bg-gray-100 flex items-center justify-center">
                {item.images && item.images.length > 0 ? (
                  <img 
                    src={item.images[0]} 
                    alt={`${item.brand} ${item.model}`} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-gray-400">No Image</div>
                )}
              </div>

              {/* Item Details */}
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-lg font-bold">{item.brand} {item.model}</h3>
                    <p className="text-sm text-gray-500">{item.deviceType}</p>
                  </div>
                  {renderStatusBadge(item.status)}
                </div>

                <div className="flex justify-between items-center mt-4">
                  <p className="text-xl font-bold text-green-600">
                    ${item.estimatedPrice.toFixed(2)}
                  </p>
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => handleEdit(item)}
                      className="text-blue-500 hover:bg-blue-50 p-2 rounded-full"
                    >
                      <Edit size={20} />
                    </button>
                    <button 
                      onClick={() => item._id && handleDelete(item._id)}
                      className="text-red-500 hover:bg-red-50 p-2 rounded-full"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}