'use client'
import { useState } from 'react';
import { 
  useGetUserSellItemsQuery, 
  useDeleteSellItemMutation,
  useGetSoldItemDeliveryDetailsQuery,
  EWasteItem 
} from '../../_api_query/sellApi';
import SellForm from './SellForm';
import { 
  Trash2, 
  Edit, 
  Plus, 
  Info,
  X,
  IndianRupee,
  MapPin,
  Loader,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export default function SellPage() {
  const { data: sellItems, isLoading, error } = useGetUserSellItemsQuery();
  const [deleteSellItem] = useDeleteSellItemMutation();
  const [selectedItem, setSelectedItem] = useState<EWasteItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  // Add notification state to SellPage
  const [notification, setNotification] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    message: string;
  }>({
    visible: false,
    type: 'success', 
    message: ''
  });

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({
      visible: true,
      type,
      message
    });
    
    // Auto-hide the notification after 4 seconds
    setTimeout(() => {
      setNotification(prev => ({ ...prev, visible: false }));
    }, 4000);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await deleteSellItem(id).unwrap();
        showNotification('success', 'Item deleted successfully!');
      } catch (err) {
        console.error('Failed to delete item', err);
        showNotification('error', 'Failed to delete item');
      }
    }
  };

  const handleEdit = (item: EWasteItem) => {
    setSelectedItem(item);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setSelectedItem(null);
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

  const DeliveryAddressSection = ({ purchaseId }: { purchaseId?: string }) => {
    const { data: deliveryDetails, isLoading, error } = useGetSoldItemDeliveryDetailsQuery(
      purchaseId || '',
      { skip: !purchaseId }
    );

    if (isLoading) {
      return (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg flex items-center justify-center">
          <Loader className="text-blue-500 animate-spin mr-2" size={16} />
          <span className="text-sm text-gray-600">Loading delivery details...</span>
        </div>
      );
    }

    if (error || !deliveryDetails) {
      return (
        <div className="mt-4 p-3 bg-red-50 rounded-lg">
          <p className="text-sm text-red-600">Could not load delivery details</p>
        </div>
      );
    }

    return (
      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
        <div className="flex items-center mb-2">
          <MapPin className="text-blue-500 mr-2" size={16} />
          <h4 className="text-sm font-bold text-blue-600">Delivery Address:</h4>
        </div>
        <p className="text-sm text-gray-600">{deliveryDetails.deliveryAddress}</p>
        <a 
          href={deliveryDetails.googleMapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center text-blue-500 hover:text-blue-700 text-sm"
        >
          View on Google Maps
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-4 w-4 ml-1" 
            viewBox="0 0 20 20" 
            fill="currentColor"
          >
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
          </svg>
        </a>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Global Notification */}
        {notification.visible && (
          <div 
            className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[60] flex items-center ${
              notification.type === 'success' ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'
            } border-l-4 p-4 shadow-lg rounded-lg animate-fade-in-down min-w-[300px] max-w-md`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 className="text-green-600 mr-3 flex-shrink-0 h-6 w-6" />
            ) : (
              <AlertTriangle className="text-red-600 mr-3 flex-shrink-0 h-6 w-6" />
            )}
            <div className="flex-1">
              <p className={`text-sm font-medium ${
                notification.type === 'success' ? 'text-green-800' : 'text-red-800'
              }`}>
                {notification.message}
              </p>
            </div>
            <button
              onClick={() => setNotification(prev => ({ ...prev, visible: false }))}
              className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-extrabold text-gray-900 flex items-center">
            <IndianRupee className="mr-4 text-green-600 w-10 h-10" />
            My E-Waste Sales
          </h1>
          <button 
            onClick={() => {
              setSelectedItem(null);
              setIsFormOpen(true);
            }}
            className="flex items-center bg-green-500 text-white px-6 py-3 rounded-xl hover:bg-green-600 transition duration-300 ease-in-out transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <Plus className="mr-2 w-5 h-5" /> Add New Item
          </button>
        </div>

        {/* Sell Form Modal */}
        {isFormOpen && (
          <SellForm 
            initialData={selectedItem} 
            onClose={() => {
              setIsFormOpen(false);
              setSelectedItem(null);
            }}
          />
        )}

        {/* Items List */}
        {isLoading ? (
          <div className="text-center py-12 bg-white rounded-xl shadow-md">
            <Info className="mx-auto mb-4 text-blue-500 w-12 h-12" />
            <p className="text-xl text-gray-600">Loading your e-waste items...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12 bg-red-50 rounded-xl shadow-md">
            <p className="text-xl text-red-600">Failed to load items. Please try again.</p>
          </div>
        ) : sellItems?.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow-md">
            <Info className="mx-auto mb-4 text-gray-500 w-12 h-12" />
            <p className="text-xl text-gray-600">You haven't listed any e-waste items yet.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {sellItems?.map((item) => (
              <div 
                key={item._id} 
                className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition duration-300 ease-in-out transform hover:-translate-y-2"
              >
                {/* Item Image or Placeholder */}
                <div className="h-56 bg-gray-100 flex items-center justify-center overflow-hidden">
                  {item.images && item.images.length > 0 ? (
                    <img 
                      src={item.images[0]} 
                      alt={`${item.brand} ${item.model}`} 
                      className="w-full h-full object-cover transition duration-300 hover:scale-110"
                    />
                  ) : (
                    <div className="text-gray-400 text-lg">No Image</div>
                  )}
                </div>

                {/* Item Details */}
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{item.brand} {item.model}</h3>
                      <p className="text-sm text-gray-500 capitalize">{item.deviceType}</p>
                    </div>
                    {renderStatusBadge(item.status)}
                  </div>

                  {item.status === 'sold' && item.purchaseId && (
                    <DeliveryAddressSection purchaseId={item.purchaseId} />
                  )}

                  <div className="flex justify-between items-center mt-4">
                    <p className="text-2xl font-bold text-green-600">
                      ₹{item.estimatedPrice.toFixed(2)}
                    </p>
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => handleEdit(item)}
                        className="text-blue-500 hover:bg-blue-50 p-2 rounded-full transition duration-300 hover:scale-110"
                      >
                        <Edit size={24} />
                      </button>
                      <button 
                        onClick={() => item._id && handleDelete(item._id)}
                        className="text-red-500 hover:bg-red-50 p-2 rounded-full transition duration-300 hover:scale-110"
                      >
                        <Trash2 size={24} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}