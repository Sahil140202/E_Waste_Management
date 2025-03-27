'use client';

import { useState, useEffect } from 'react';
import { 
  useCreateSellItemMutation, 
  useUpdateSellItemMutation,
  EWasteItem 
} from './../_api_query/sellApi';
import { 
  Smartphone, 
  Laptop, 
  Tablet, 
  DollarSign, 
  Loader,
  Sparkles,
  Recycle,
  ChevronDown
} from "lucide-react";

interface SellFormProps {
  initialData?: EWasteItem | null;
  onClose?: () => void;
}

export default function SellForm({ initialData, onClose }: SellFormProps) {
  const [createSellItem, { isLoading: isCreating }] = useCreateSellItemMutation();
  const [updateSellItem, { isLoading: isUpdating }] = useUpdateSellItemMutation();

  const [deviceType, setDeviceType] = useState(initialData?.deviceType || "smartphone");
  const [condition, setCondition] = useState(initialData?.condition || "good");
  const [formData, setFormData] = useState({
    brand: initialData?.brand || '',
    model: initialData?.model || '',
    weight: initialData?.weight ? initialData.weight.toString() : '',
    images: initialData?.images || []
  });
  const [price, setPrice] = useState<string | null>(initialData?.estimatedPrice ? `$${initialData.estimatedPrice.toFixed(2)}` : null);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files).map(file => URL.createObjectURL(file));
      setFormData(prev => ({
        ...prev,
        images: [...prev.images, ...filesArray]
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const submitData = {
      deviceType,
      condition,
      brand: formData.brand,
      model: formData.model,
      weight: parseFloat(formData.weight),
      images: formData.images
    };

    try {
      let result;
      if (initialData?._id) {
        // Update existing item
        result = await updateSellItem({ 
          id: initialData._id, 
          updatedItem: submitData 
        }).unwrap();
      } else {
        // Create new item
        result = await createSellItem(submitData).unwrap();
      }

      setPrice(`$${result.estimatedPrice.toFixed(2)}`);
      
      // Optional: Close form after successful submission
      if (onClose) onClose();
    } catch (err) {
      console.error('Failed to submit item', err);
      alert('Failed to submit item. Please try again.');
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-2xl">
      <div className="p-6">
        <h2 className="text-2xl font-bold mb-4">
          {initialData?._id ? 'Edit E-Waste Item' : 'Add New E-Waste Item'}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Device Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Device Type
            </label>
            <select 
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value as "smartphone" | "laptop" | "tablet" | "desktop" | "other")}
              className="w-full p-3 border rounded-lg"
            >
              <option value="smartphone">Smartphone</option>
              <option value="laptop">Laptop</option>
              <option value="tablet">Tablet</option>
              <option value="desktop">Desktop</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Condition Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Condition
            </label>
            <select 
              value={condition}
              onChange={(e) => setCondition(e.target.value as "new" | "good" | "fair" | "poor")}
              className="w-full p-3 border rounded-lg"
            >
              <option value="new">New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="poor">Poor</option>
            </select>
          </div>

          {/* Brand Input */}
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
              className="w-full p-3 border rounded-lg"
              placeholder="Enter device brand"
            />
          </div>

          {/* Model Input */}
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
              className="w-full p-3 border rounded-lg"
              placeholder="Enter device model"
            />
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
              className="w-full p-3 border rounded-lg"
              placeholder="Enter device weight"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label htmlFor="images" className="block text-sm font-medium text-gray-700 mb-2">
              Upload Images
            </label>
            <input
              type="file"
              id="images"
              name="images"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              className="w-full p-3 border rounded-lg"
            />
            {formData.images.length > 0 && (
              <div className="mt-2 flex space-x-2">
                {formData.images.map((image, index) => (
                  <img 
                    key={index} 
                    src={image} 
                    alt={`Upload preview ${index + 1}`} 
                    className="w-20 h-20 object-cover rounded"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isCreating || isUpdating}
            className="w-full bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition"
          >
            {isCreating || isUpdating ? 'Submitting...' : 'Submit Item'}
          </button>

          {/* Price Display */}
          {price && (
            <div className="mt-4 text-center">
              <p className="text-xl font-bold text-green-600">
                Estimated Price: {price}
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}