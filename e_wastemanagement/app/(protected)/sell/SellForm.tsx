'use client';

import { useState, useRef } from 'react';
import { 
  useCreateSellItemMutation, 
  useUpdateSellItemMutation,
  EWasteItem 
} from '../../_api_query/sellApi';
import { useUploadImagesMutation } from '../../_api_query/uploadApi';
import { 
  Smartphone, 
  Laptop, 
  Tablet, 
  Gamepad,
  Monitor,
  Loader,
  Recycle,
  X,
  Cable,
  IndianRupee,
  CheckCircle2,
  AlertTriangle,
  Upload
} from "lucide-react";

interface SellFormProps {
  initialData?: EWasteItem | null;
  onClose?: () => void;
}

export default function SellForm({ initialData, onClose }: SellFormProps) {
  const [createSellItem, { isLoading: isCreating }] = useCreateSellItemMutation();
  const [updateSellItem, { isLoading: isUpdating }] = useUpdateSellItemMutation();
  const [uploadImages, { isLoading: isUploading }] = useUploadImagesMutation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deviceType, setDeviceType] = useState(initialData?.deviceType || "smartphone");
  const [condition, setCondition] = useState(initialData?.condition || "good");
  const [formData, setFormData] = useState({
    brand: initialData?.brand || '',
    model: initialData?.model || '',
    weight: initialData?.weight ? initialData.weight.toString() : '',
    images: initialData?.images || []
  });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>(initialData?.images || []);
  const [price, setPrice] = useState<string | null>(initialData?.estimatedPrice ? `₹${initialData.estimatedPrice.toFixed(2)}` : null);
  const [uploading, setUploading] = useState(false);

  // Add notification state
  const [notification, setNotification] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    message: string;
  }>({
    visible: false,
    type: 'success', 
    message: ''
  });

  // Enhanced device type configuration
  const deviceTypes = [
    {
      type: "smartphone",
      icon: Smartphone,
      label: "Smartphone",
      description: "Mobile phones, iPhones, Android devices"
    },
    {
      type: "laptop",
      icon: Laptop,
      label: "Laptop",
      description: "Portable computers, MacBooks, Windows laptops"
    },
    {
      type: "tablet",
      icon: Tablet,
      label: "Tablet",
      description: "iPad, Android tablets, Surface devices"
    },
    {
      type: "gaming",
      icon: Gamepad,
      label: "Gaming Device",
      description: "Gaming consoles, high-end gaming PCs"
    },
    {
      type: "monitor",
      icon: Monitor,
      label: "Monitor",
      description: "Displays, screens, LCD/LED panels"
    },
    {
      type: "electrical-wire",
      icon: Cable,
      label: "Electrical Wire",
      description: "Cables, wires, electrical scrap"
    }
  ];

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      
      // Store the actual files for later upload
      setImageFiles(prev => [...prev, ...files]);
      
      // Create temporary preview URLs
      const newPreviewUrls = files.map(file => URL.createObjectURL(file));
      setImagePreviewUrls(prev => [...prev, ...newPreviewUrls]);
    }
  };

  const handleRemoveImagePreview = (indexToRemove: number) => {
    // Release the object URL to avoid memory leaks
    URL.revokeObjectURL(imagePreviewUrls[indexToRemove]);
    
    // Remove the preview URL and the file
    setImagePreviewUrls(prev => prev.filter((_, index) => index !== indexToRemove));
    setImageFiles(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleRemoveExistingImage = (urlToRemove: string) => {
    // For existing images from the server
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter(url => url !== urlToRemove)
    }));
  };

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

  // Function to upload images to server and get permanent URLs
  const uploadImagesToServer = async () => {
    if (imageFiles.length === 0) {
      return formData.images; // Return existing images if no new ones
    }

    setUploading(true);
    
    try {
      // Create a FormData object to send files
      const uploadFormData = new FormData();
      
      // Append each file to FormData
      imageFiles.forEach((file) => {
        uploadFormData.append('images', file);
      });
      
      // Use RTK Query mutation to upload files
      const uploadResult = await uploadImages(uploadFormData).unwrap();
      
      // Combine existing image URLs with newly uploaded ones
      const allImageUrls = [...formData.images, ...uploadResult.imageUrls];
      
      setUploading(false);
      return allImageUrls;
    } catch (error) {
      console.error('Image upload error:', error);
      setUploading(false);
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // First upload the images and get permanent URLs
      const imageUrls = await uploadImagesToServer();
      
      const submitData = {
        deviceType,
        condition,
        brand: formData.brand,
        model: formData.model,
        weight: parseFloat(formData.weight),
        images: imageUrls
      };

      let result;
      if (initialData?._id) {
        result = await updateSellItem({ 
          id: initialData._id, 
          updatedItem: submitData 
        }).unwrap();
        showNotification('success', `Your ${formData.brand} ${formData.model} has been updated successfully!`);
      } else {
        result = await createSellItem(submitData).unwrap();
        showNotification('success', `Your ${formData.brand} ${formData.model} has been added for sale!`);
      }

      setPrice(`₹${result.estimatedPrice.toFixed(2)}`);
      
      // Clear temporary object URLs
      imagePreviewUrls.forEach(url => {
        if (!formData.images.includes(url)) {
          URL.revokeObjectURL(url);
        }
      });
      
      // Don't close the form immediately so the user can see the notification
      setTimeout(() => {
        if (onClose) onClose();
      }, 2000);
    } catch (err) {
      console.error('Failed to submit item', err);
      showNotification('error', 'Failed to submit item. Please try again.');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      onClick={(e) => {
        // Close the form if clicking outside the form
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {/* Notification */}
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

      <div 
        className="relative w-full max-w-sm mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside the form
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 text-gray-500 hover:text-gray-800 bg-white/80 rounded-full p-2 shadow-md"
          aria-label="Close Form"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center">
              {initialData?._id ? 'Edit' : 'Add'} E-Waste Item
              <Recycle className="ml-3 text-green-600" />
            </h2>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Device Type Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Device Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {deviceTypes.map(({ type, icon: Icon, label, description }) => (
                  <button
                    type="button"
                    key={type}
                    onClick={() => setDeviceType(type as any)}
                    className={`p-2 rounded-lg flex flex-col items-center justify-center text-center transition duration-300 ${
                      deviceType === type 
                        ? 'bg-green-500 text-white' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <Icon className="w-6 h-6 mb-1" />
                    <span className="text-xs font-semibold">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Condition Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Condition
              </label>
              <div className="grid grid-cols-4 gap-2">
                {['new', 'good', 'fair', 'poor'].map((conditionType) => (
                  <button
                    type="button"
                    key={conditionType}
                    onClick={() => setCondition(conditionType as any)}
                    className={`p-2 rounded-lg capitalize transition duration-300 ${
                      condition === conditionType 
                        ? 'bg-green-500 text-white' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {conditionType}
                  </button>
                ))}
              </div>
            </div>

            {/* Brand and Model Inputs */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="brand" className="block text-sm font-medium text-gray-700 mb-2">
                  Brand
                </label>
                <input
                  type="text"
                  id="brand"
                  name="brand"
                  value={formData.brand}
                  onChange={handleFormChange}
                  required
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Enter brand"
                />
              </div>
              <div>
                <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-2">
                  Model
                </label>
                <input
                  type="text"
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleFormChange}
                  required
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Enter model"
                />
              </div>
            </div>

            {/* Weight Input */}
            <div>
              <label htmlFor="weight" className="block text-sm font-medium text-gray-700 mb-2">
                Weight (grams)
              </label>
              <input
                type="number"
                id="weight"
                name="weight"
                value={formData.weight}
                onChange={handleFormChange}
                required
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Enter device weight"
              />
            </div>

            {/* Image Upload */}
            <div>
              <label htmlFor="images" className="block text-sm font-medium text-gray-700 mb-2">
                Upload Images
              </label>
              <div className="border border-dashed border-gray-300 rounded-lg p-4 text-center hover:bg-gray-50 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <Upload className="mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">Click to select images or drag and drop</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  id="images"
                  name="images"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
              
              {/* Image Preview Section */}
              {(imagePreviewUrls.length > 0 || formData.images.length > 0) && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Image Previews</h4>
                  <div className="grid grid-cols-4 gap-2">
                    {/* New image previews */}
                    {imagePreviewUrls.filter(url => !formData.images.includes(url)).map((url, index) => (
                      <div key={`new-${index}`} className="relative">
                        <img 
                          src={url} 
                          alt={`Upload preview ${index + 1}`} 
                          className="w-full h-16 object-cover rounded-lg" 
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImagePreview(
                            imagePreviewUrls.findIndex(previewUrl => previewUrl === url)
                          )}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 text-xs"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    
                    {/* Existing images from server */}
                    {formData.images.map((url, index) => (
                      <div key={`existing-${index}`} className="relative">
                        <img 
                          src={url} 
                          alt={`Existing image ${index + 1}`} 
                          className="w-full h-16 object-cover rounded-lg" 
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveExistingImage(url)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 text-xs"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isCreating || isUpdating || isUploading || uploading}
              className="w-full bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50"
            >
              {isCreating || isUpdating || isUploading || uploading ? (
                <div className="flex items-center justify-center">
                  <Loader className="mr-2 animate-spin" />
                  {isUploading || uploading ? 'Uploading Images...' : 'Submitting...'}
                </div>
              ) : (
                'Submit Item'
              )}
            </button>

            {/* Price Display */}
            {price && (
              <div className="mt-4 text-center bg-green-50 p-3 rounded-lg">
                <p className="text-lg font-bold text-green-600 flex items-center justify-center">
                  <IndianRupee className="mr-2" /> Estimated Price: {price}
                </p>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}