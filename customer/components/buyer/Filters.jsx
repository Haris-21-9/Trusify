import React from 'react';
import { Star, Filter, RotateCcw } from 'lucide-react';
import './Filters.css';

export const Filters = ({ filters, setFilters, categories }) => {
  const handleChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setFilters({
      category: '',
      minPrice: 0,
      maxPrice: 1000,
      minRating: 0,
    });
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm mb-6 mt-6">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
        <h3 className="font-medium flex items-center gap-2 text-text_dark">
          <Filter size={16} /> Filters
        </h3>
        <button
          onClick={handleReset}
          className="text-xs text-primary flex items-center gap-1 hover:underline"
        >
          <RotateCcw size={12} /> Reset
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">Category</label>
          <select
            className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none focus:border-primary"
            value={filters.category}
            onChange={(e) => handleChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">Price Range</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none focus:border-primary"
              placeholder="Min"
              min="0"
              value={filters.minPrice || ''}
              onChange={(e) => handleChange('minPrice', Number(e.target.value))}
            />
            <span className="text-gray-400">-</span>
            <input
              type="number"
              className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none focus:border-primary"
              placeholder="Max"
              min="0"
              value={filters.maxPrice === 1000 ? '' : filters.maxPrice}
              onChange={(e) => handleChange('maxPrice', Number(e.target.value))}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">Min Rating</label>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => handleChange('minRating', star === filters.minRating ? 0 : star)}
                className={`transition-colors ${
                  star <= filters.minRating ? 'text-yellow_star' : 'text-gray-300'
                }`}
              >
                <Star size={20} fill="currentColor" stroke="none" />
              </button>
            ))}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">
            {filters.minRating > 0 ? `${filters.minRating} Stars & Up` : 'Any Rating'}
          </div>
        </div>

        <div className="flex items-end justify-end">
          <span className="text-xs text-gray-400">Showing filtered results</span>
        </div>
      </div>
    </div>
  );
};
