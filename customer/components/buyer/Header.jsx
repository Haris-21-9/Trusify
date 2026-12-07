import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, ShoppingCart, User, Globe, ChevronDown, Heart } from 'lucide-react';
import { MOCK_PRODUCTS } from './constants.js';
import './Header.css';

export const Header = ({ cart, onCartClick, onLogoClick, searchQuery, setSearchQuery, isCartAnimating = false }) => {
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  const suggestions = useMemo(() => {
    if (!searchQuery || searchQuery.length < 2) return [];

    const query = searchQuery.toLowerCase();
    const matches = new Set();

    MOCK_PRODUCTS.forEach((p) => {
      if (p.category.toLowerCase().includes(query)) matches.add(p.category);
    });
    MOCK_PRODUCTS.forEach((p) => {
      if (p.title.toLowerCase().includes(query)) matches.add(p.title);
    });

    return Array.from(matches).slice(0, 5);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion);
    setShowSuggestions(false);
  };

  return (
    <div className="sticky top-0 z-50">
      <div className="bg-[#f5f5f5] text-sm text-text_dark py-2 hidden md:block border-b border-gray-200">
        <div className="container mx-auto px-4 flex justify-between items-center max-w-[1188px]">
          <div className="flex space-x-6">
            <a href="#" className="hover:text-primary transition-colors text-primary uppercase">
              Save More on App
            </a>
            <a href="#" className="hover:text-primary transition-colors uppercase">
              Sell on Trusify
            </a>
            <a href="#" className="hover:text-primary transition-colors uppercase">
              Help & Support
            </a>
            <a href="#" className="hover:text-primary transition-colors uppercase font-semibold text-[#f85606]">
              Upgrade Pro
            </a>
            <a href="#" className="hover:text-primary transition-colors uppercase">
              Track my Order
            </a>
            <a href="#" className="hover:text-primary transition-colors uppercase">
              Trusify Affiliate Program
            </a>
          </div>
          <div className="flex space-x-6 items-center">
            <a href="#" className="hover:text-primary transition-colors">
              Login
            </a>
            <a href="#" className="hover:text-primary transition-colors">
              Sign Up
            </a>
            <a href="#" className="hover:text-primary transition-colors flex items-center">
              <Globe size={14} className="mr-1" /> EN <ChevronDown size={12} className="ml-1" />
            </a>
          </div>
        </div>
      </div>

      <div className="bg-white py-4 shadow-sm">
        <div className="container mx-auto px-4 max-w-[1188px] flex items-center justify-between gap-8">
          <div className="cursor-pointer flex-shrink-0" onClick={onLogoClick}>
            <div className="flex items-end">
              <span className="text-3xl font-bold text-[#f85606] tracking-tighter">Trusify</span>
            </div>
          </div>

          <div className="flex-grow max-w-2xl relative" ref={searchRef}>
            <div className="flex w-full relative">
              <input
                type="text"
                className="w-full bg-[#f5f5f5] px-4 py-3 rounded-l-md text-sm outline-none focus:ring-1 focus:ring-primary"
                placeholder="Search in Trusify"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
              />
              <button className="bg-[#f85606] px-5 rounded-r-md flex items-center justify-center hover:bg-orange-600 transition-colors">
                <Search className="text-white" size={20} />
              </button>
            </div>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 w-full bg-white shadow-lg rounded-b-md z-50 border border-gray-100">
                <ul>
                  {suggestions.map((s, i) => (
                    <li
                      key={i}
                      className="px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm text-text_dark flex items-center gap-2"
                      onClick={() => handleSuggestionClick(s)}
                    >
                      <Search size={14} className="text-gray-400" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-6 flex-shrink-0">
            <div className="flex items-center space-x-2 text-text_dark cursor-pointer hover:bg-gray-100 p-2 rounded">
              <User size={24} />
              <span className="text-xs font-medium hidden lg:block">
                Login
              </span>
            </div>
            <div className="relative cursor-pointer hover:bg-gray-100 p-2 rounded">
              <Heart size={24} />
            </div>
            <div
              className={`relative cursor-pointer hover:bg-gray-100 p-2 rounded transition-transform ${
                isCartAnimating ? 'animate-bump' : ''
              }`}
              onClick={onCartClick}
            >
              <ShoppingCart size={28} className={isCartAnimating ? 'text-primary' : 'text-text_dark'} />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-[#f85606] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white">
                  {cartCount}
                </span>
              )}
            </div>
            <a href="#" className="hidden lg:block w-32">
              <img src="https://picsum.photos/seed/bannerad/190/45" alt="ad" className="rounded" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
