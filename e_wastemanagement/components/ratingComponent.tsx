// RatingComponent.tsx
'use client'
import { useState } from 'react';
import { Star } from 'lucide-react';

interface RatingComponentProps {
  itemId: string;
  onRatingSubmitted: (rating: number) => void;
}

const RatingComponent: React.FC<RatingComponentProps> = ({ itemId, onRatingSubmitted }) => {
  const [rating, setRating] = useState<number | null>(null);

  const handleSubmit = () => {
    if (rating !== null) {
      onRatingSubmitted(rating);
    }
  };

  return (
    <div className="mt-4">
      <div className="flex items-center">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            size={24}
            className={`cursor-pointer ${(rating ?? 0) > index ? 'fill-yellow-500' : 'fill-gray-300'}`}
            onClick={() => setRating(index + 1)}
          />
        ))}
      </div>
      <button
        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors mt-2"
        onClick={handleSubmit}
      >
        Submit Rating
      </button>
    </div>
  );
};

export default RatingComponent;