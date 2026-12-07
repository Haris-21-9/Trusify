import React from 'react';
import { Star } from 'lucide-react';
import './ProductCard.css';

export const ProductCard = ({ product, onClick, variant = 'grid' }) => {
  return (
    <div
      className={`bg-white hover:shadow-lg transition-shadow duration-300 cursor-pointer overflow-hidden ${
        variant === 'grid' ? 'h-full flex flex-col' : 'w-48 flex-shrink-0'
      }`}
      onClick={() => onClick(product)}
    >
      <div className="relative aspect-square bg-gray-100">
        <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
        {product.discount && (
          <div className="absolute top-2 right-2 bg-yellow_star text-white text-xs px-1.5 py-0.5 rounded-sm">
            -{product.discount}%
          </div>
        )}
      </div>

      <div className="p-2 flex flex-col flex-grow">
        <h3 className="text-sm text-text_dark leading-tight line-clamp-2 mb-2 h-9">{product.title}</h3>

        <div className="mt-auto">
          <div className="text-primary text-lg font-medium">${product.price.toFixed(2)}</div>

          {product.originalPrice && (
            <div className="text-xs text-text_light line-through">
              ${product.originalPrice.toFixed(2)}
            </div>
          )}

          <div className="flex items-center mt-1">
            <div className="flex text-yellow_star">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={10}
                  fill={i < Math.floor(product.rating) ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth={i < Math.floor(product.rating) ? 0 : 1.5}
                />
              ))}
            </div>
            <span className="text-[10px] text-text_light ml-1">({product.reviews})</span>
          </div>
        </div>
      </div>
    </div>
  );
};
