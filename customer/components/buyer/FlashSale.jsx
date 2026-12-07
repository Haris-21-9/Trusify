import React, { useState, useEffect } from 'react';
import { ProductCard } from './ProductCard.jsx';
import './FlashSale.css';

export const FlashSale = ({ products, onProductClick }) => {
  const [timeLeft, setTimeLeft] = useState({ hours: 10, minutes: 45, seconds: 30 });

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        let { hours, minutes, seconds } = prev;
        seconds--;
        if (seconds < 0) {
          seconds = 59;
          minutes--;
        }
        if (minutes < 0) {
          minutes = 59;
          hours--;
        }
        if (hours < 0) {
          hours = 23;
        }
        return { hours, minutes, seconds };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (val) => val.toString().padStart(2, '0');

  return (
    <div className="container mx-auto px-4 max-w-[1188px] mt-6">
      <h2 className="text-xl font-normal text-text_dark mb-4">Flash Sale</h2>

      <div className="bg-white p-4 rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-6">
            <span className="text-primary font-medium text-sm">On Sale Now</span>
            <div className="flex items-center gap-1">
              <span className="text-xs font-medium text-text_dark">Ending in</span>
              <div className="flex items-center gap-1 ml-2">
                <span className="bg-[#f85606] text-white text-xs p-1.5 rounded-sm font-bold min-w-[30px] text-center">
                  {formatTime(timeLeft.hours)}
                </span>
                <span className="text-primary">:</span>
                <span className="bg-[#f85606] text-white text-xs p-1.5 rounded-sm font-bold min-w-[30px] text-center">
                  {formatTime(timeLeft.minutes)}
                </span>
                <span className="text-primary">:</span>
                <span className="bg-[#f85606] text-white text-xs p-1.5 rounded-sm font-bold min-w-[30px] text-center">
                  {formatTime(timeLeft.seconds)}
                </span>
              </div>
            </div>
          </div>
          <button className="border border-primary text-primary text-xs font-medium px-4 py-1.5 rounded hover:bg-orange-50 transition-colors uppercase">
            Shop More
          </button>
        </div>

        <div className="flex overflow-x-auto gap-4 pb-2 scrollbar-hide">
          {products
            .filter((p) => p.isFlashSale)
            .map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="flash"
                onClick={onProductClick}
              />
            ))}
        </div>
      </div>
    </div>
  );
};
