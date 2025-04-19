// BuyForm.tsx
// Fix the percentage discount display in getDiscountText function

'use client';

import { useState, useEffect } from 'react';
import { X, ShoppingCart, CreditCard, Tag } from 'lucide-react';
import { EWasteItem } from './page';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useValidateCouponMutation } from '@/app/_api_query/couponApi'; // Adjust the import path as needed

interface BuyFormProps {
  item: EWasteItem;
  onClose: () => void;
  onCompletePurchase: (itemId: string, buyerDetails: any) => Promise<void>;
}

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

interface CouponValidationResponse {
  valid: boolean;
  discount?: number;
  discountType?: 'percentage' | 'fixed';
  message?: string;
  discountValue?: number; // Store the original percentage or fixed value
}

interface CheckoutFormProps {
  formData: any;
  item: EWasteItem;
  onClose: () => void;
  couponDiscount: number;
  onCompletePurchase: (itemId: string, buyerDetails: any) => Promise<void>;
}

const CheckoutForm = ({
  formData,
  item,
  onClose,
  couponDiscount,
  onCompletePurchase
}: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Calculate final amount after coupon discount
  const calculateFinalAmount = () => {
    const subtotal = item.estimatedPrice * formData.quantity;
    return subtotal - couponDiscount;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      // Stripe.js has not loaded yet
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');

    try {
      // Calculate final amount
      const finalAmount = calculateFinalAmount();
      
      // Create a payment intent on the server
      const response = await fetch('/api/payment/create-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: finalAmount * 100, // Convert to cents
          currency: 'inr',
          metadata: {
            itemId: item._id,
            itemName: `${item.brand} ${item.model}`,
            quantity: formData.quantity,
            customerName: formData.name,
            customerEmail: formData.email,
            couponCode: formData.couponCode || 'none',
            discountApplied: couponDiscount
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
            totalPrice: finalAmount,
            discountApplied: couponDiscount,
            couponCode: formData.couponCode || null,
            customerInfo: {
              name: formData.name,
              email: formData.email,
              phone: formData.phone,
              address: formData.address
            }
          }),
        });

        // Call onCompletePurchase function
        if (item._id) {
          await onCompletePurchase(item._id, {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          address: formData.address
        });
        alert('Payment successful! Your order has been placed.');
        } else {
          throw new Error('Item ID is undefined');
        }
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
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[60vh] overflow-y-auto">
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
          <div className="w-5 h-5 border-t-2 border-b-2 border-white rounded-full animate-spin mr-2"></div>
        ) : (
          <CreditCard size={20} />
        )}
        <span>Pay ₹{calculateFinalAmount().toFixed(2)}</span>
      </button>
    </form>
  );
};

export default function BuyForm({ item, onClose, onCompletePurchase }: BuyFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    quantity: 1,
    couponCode: ''
  });
  const [step, setStep] = useState<'details' | 'payment'>('details');
  const [couponStatus, setCouponStatus] = useState<{
    isValid: boolean;
    message: string;
    isChecking: boolean;
    discount: number;
    discountType?: 'percentage' | 'fixed';
    discountValue?: number;
    originalValue?: number; // Store the original discount value (e.g., 10% or ₹500)
  }>({
    isValid: false,
    message: '',
    isChecking: false,
    discount: 0
  });

  const [validateCoupon] = useValidateCouponMutation();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear coupon validation when coupon code changes
    if (name === 'couponCode') {
      setCouponStatus({
        isValid: false,
        message: '',
        isChecking: false,
        discount: 0
      });
    }
  };

  const validateCouponHandler = async () => {
    if (!formData.couponCode.trim()) {
      setCouponStatus({
        isValid: false,
        message: 'Please enter a coupon code',
        isChecking: false,
        discount: 0
      });
      return;
    }

    setCouponStatus(prev => ({ ...prev, isChecking: true, message: '' }));

    try {
      const response = await validateCoupon({ code: formData.couponCode, amount: item.estimatedPrice * formData.quantity });

      if ('data' in response && response.data) {
        const data = response.data;
        if (data.valid) {
          const originalAmount = item.estimatedPrice * formData.quantity;
          let discountAmount = data.discount;

          // Make sure the discount doesn't exceed the total amount
          if ((discountAmount ?? 0) > originalAmount) {
            discountAmount = originalAmount;
          }

          setCouponStatus({
            isValid: true,
            message: 'Coupon applied successfully!',
            isChecking: false,
            discount: discountAmount ?? 0,
            discountType: data.discountType,
            originalValue: data.discountValue // Store the original value from API response
          });
        } else {
          setCouponStatus({
            isValid: false,
            message: data.message || 'Invalid coupon code',
            isChecking: false,
            discount: 0
          });
        }
      } else {
        setCouponStatus({
          isValid: false,
          message: 'Error validating coupon',
          isChecking: false,
          discount: 0
        });
      }
    } catch (error) {
      setCouponStatus({
        isValid: false,
        message: 'Error validating coupon',
        isChecking: false,
        discount: 0
      });
    }
  };

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone || !formData.address) {
      alert('Please fill all required fields');
      return;
    }
    setStep('payment');
  };

  // Calculate total after discount
  const calculateTotal = () => {
    const subtotal = item.estimatedPrice * formData.quantity;
    return subtotal - couponStatus.discount;
  };

  // Format discount text based on type
  const getDiscountText = () => {
    if (!couponStatus.isValid) return '';
    
    if (couponStatus.discountType === 'percentage') {
      // Use the original percentage value from the API
      return `(${couponStatus.originalValue || 0}% off)`;
    }
    return `(₹${couponStatus.discount.toFixed(2)} off)`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative max-h-[80vh] overflow-y-auto">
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

              {/* Coupon Field */}
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    name="couponCode"
                    placeholder="Enter coupon code"
                    value={formData.couponCode}
                    onChange={handleInputChange}
                    className="flex-1 p-3 border border-gray-200 rounded-lg text-gray-800"
                  />
                  <button
                    type="button"
                    onClick={validateCouponHandler}
                    disabled={couponStatus.isChecking}
                    className="px-4 py-2 bg-gray-100 text-gray-800 border border-gray-200 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center space-x-1"
                  >
                      {couponStatus.isChecking ? (
                        <div className="w-4 h-4 border-t-2 border-b-2 border-gray-600 rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <Tag size={16} />
                          <span>Apply</span>
                        </>
                      )}
                    </button>
                  </div>
                  
                  {couponStatus.message && (
                    <div className={`text-sm ${couponStatus.isValid ? 'text-green-600' : 'text-red-500'}`}>
                      {couponStatus.message}
                    </div>
                  )}
      
                  {couponStatus.isValid && (
                    <div className="bg-green-50 border border-green-100 rounded-lg p-3 text-sm text-green-800">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-2">
                          <Tag size={16} />
                          <span>Discount {getDiscountText()}</span>
                        </div>
                        <span>- ₹{couponStatus.discount.toFixed(2)}</span>
                      </div>
                      <div className="border-t border-green-100 mt-2 pt-2 flex justify-between font-medium">
                        <span>Final Price:</span>
                        <span>₹{calculateTotal().toFixed(2)}</span>
                      </div>
                    </div>
                  )}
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
                  
                  {couponStatus.isValid && (
                    <div className="flex justify-between mb-1">
                      <p className="text-sm text-green-600">Coupon Discount {getDiscountText()}</p>
                      <p className="text-sm font-medium text-green-600">- ₹{couponStatus.discount.toFixed(2)}</p>
                    </div>
                  )}
                  
                  <div className="border-t border-gray-200 my-2"></div>
                  <div className="flex justify-between font-medium">
                    <p>Total</p>
                    <p>₹{calculateTotal().toFixed(2)}</p>
                  </div>
                </div>
                
                {/* Stripe Elements */}
                <Elements stripe={stripePromise}>
                  <CheckoutForm 
                    formData={formData} 
                    item={item} 
                    onClose={onClose} 
                    couponDiscount={couponStatus.discount}
                    onCompletePurchase={onCompletePurchase}
                  />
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