'use client';

import { useState, useEffect } from 'react';
import { X, ShoppingCart, CreditCard } from 'lucide-react';
import { EWasteItem } from './page';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';

interface BuyFormProps {
  item: EWasteItem;
  onClose: () => void;
}

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

const CheckoutForm = ({ 
  formData, 
  item, 
  onClose 
}: { 
  formData: any; 
  item: EWasteItem; 
  onClose: () => void;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      // Stripe.js has not loaded yet
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');

    try {
      // Create a payment intent on the server
      const response = await fetch('/api/payment/create-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: item.estimatedPrice * formData.quantity * 100, // Convert to cents
          currency: 'inr',
          metadata: {
            itemId: item._id,
            itemName: `${item.brand} ${item.model}`,
            quantity: formData.quantity,
            customerName: formData.name,
            customerEmail: formData.email
          }
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create payment intent');
      }

      // Use the CardElement to complete the payment
      const cardElement = elements.getElement(CardElement);
      
      if (!cardElement) {
        throw new Error('Card element not found');
      }

      const { error, paymentIntent } = await stripe.confirmCardPayment(
        data.clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: formData.name,
              email: formData.email,
              phone: formData.phone,
              address: {
                line1: formData.address,
                country: 'IN', // Adjust based on your targeted countries
              },
            },
          },
        }
      );

      if (error) {
        throw new Error(error.message || 'Payment failed');
      }

      if (paymentIntent.status === 'succeeded') {
        // Save the purchase details
        await fetch('/api/payment/complete-purchase', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id,
            itemId: item._id,
            quantity: formData.quantity,
            totalPrice: item.estimatedPrice * formData.quantity,
            customerInfo: {
              name: formData.name,
              email: formData.email,
              phone: formData.phone,
              address: formData.address
            }
          }),
        });

        alert('Payment successful! Your order has been placed.');
        onClose();
      }
    } catch (error) {
      console.error('Payment error:', error);
      setErrorMessage(error instanceof Error ? error.message : 'An error occurred during payment');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-3 border border-gray-200 rounded-lg bg-white">
        <CardElement 
          options={{
            style: {
              base: {
                fontSize: '16px',
                color: '#424770',
                '::placeholder': {
                  color: '#aab7c4',
                },
              },
              invalid: {
                color: '#9e2146',
              },
            },
          }}
        />
      </div>
      
      {errorMessage && (
        <div className="text-red-500 text-sm">{errorMessage}</div>
      )}
      
      <button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full bg-purple-600 text-white p-3 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2 disabled:bg-purple-300"
      >
        {isProcessing ? (
          <>
            <div className="w-5 h-5 border-t-2 border-b-2 border-white rounded-full animate-spin mr-2"></div>
            <span>Processing...</span>
          </>
        ) : (
          <>
            <CreditCard size={20} />
            <span>Pay ₹{(item.estimatedPrice * formData.quantity).toFixed(2)}</span>
          </>
        )}
      </button>
    </form>
  );
};

export default function BuyForm({ item, onClose }: BuyFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    quantity: 1
  });
  const [step, setStep] = useState<'details' | 'payment'>('details');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone || !formData.address) {
      alert('Please fill all required fields');
      return;
    }
    setStep('payment');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative">
        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 text-gray-600 hover:text-gray-800 transition-colors"
        >
          <X size={24} />
        </button>

        {/* Header */}
        <div className="bg-purple-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center space-x-3">
            <ShoppingCart size={24} />
            <h2 className="text-xl font-bold">Purchase {item.brand} {item.model}</h2>
          </div>
          <p className="text-sm text-purple-100 mt-2">
            {step === 'details' ? 'Enter your details' : 'Complete payment'}
          </p>
        </div>

        <div className="p-6">
          {step === 'details' ? (
            /* Step 1: Customer Information Form */
            <form onSubmit={handleDetailsSubmit} className="space-y-4">
              {/* Item Details */}
              <div className="bg-gray-50 p-4 rounded-lg flex justify-between items-center">
                <div>
                  <p className="font-semibold text-gray-800">{item.brand} {item.model}</p>
                  <p className="text-sm text-gray-700">Condition: {item.condition}</p>
                </div>
                <span className="text-xl font-bold text-green-600">
                  ₹{item.estimatedPrice.toFixed(2)}
                </span>
              </div>

              {/* Personal Information */}
              <div className="grid grid-cols-1 gap-4">
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  required
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-200 rounded-lg text-gray-800"
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-200 rounded-lg text-gray-800"
                />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  required
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-200 rounded-lg text-gray-800"
                />
                <textarea
                  name="address"
                  placeholder="Delivery Address"
                  required
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-200 rounded-lg text-gray-800"
                  rows={3}
                />
              </div>

              {/* Quantity and Total */}
              <div className="flex items-center space-x-4 text-gray-800">
                <label className="font-medium">Quantity:</label>
                <input
                  type="number"
                  name="quantity"
                  min={1}
                  max={5}
                  value={formData.quantity}
                  onChange={handleInputChange}
                  className="w-20 p-2 border border-gray-200 rounded-lg text-center text-gray-800"
                />
                <span className="font-bold">
                  Total: ₹{(item.estimatedPrice * formData.quantity).toFixed(2)}
                </span>
              </div>

              {/* Continue Button */}
              <button
                type="submit"
                className="w-full bg-purple-600 text-white p-3 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2"
              >
                <span>Continue to Payment</span>
              </button>
            </form>
          ) : (
            /* Step 2: Payment Form */
            <div className="space-y-4">
              {/* Order Summary */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-800 mb-2">Order Summary</h3>
                <div className="flex justify-between mb-1">
                  <p className="text-sm text-gray-600">{item.brand} {item.model} x {formData.quantity}</p>
                  <p className="text-sm font-medium">₹{(item.estimatedPrice * formData.quantity).toFixed(2)}</p>
                </div>
                <div className="border-t border-gray-200 my-2"></div>
                <div className="flex justify-between font-medium">
                  <p>Total</p>
                  <p>₹{(item.estimatedPrice * formData.quantity).toFixed(2)}</p>
                </div>
              </div>
              
              {/* Stripe Elements */}
              <Elements stripe={stripePromise}>
                <CheckoutForm formData={formData} item={item} onClose={onClose} />
              </Elements>
              
              {/* Back Button */}
              <button
                onClick={() => setStep('details')}
                className="w-full text-gray-600 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-sm"
              >
                Back to details
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}