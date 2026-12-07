import React, { useState, useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { MOCK_PRODUCTS } from './constants.js';
import './Hero.css';

export const Hero = ({ categories }) => {
  const [activeCategory, setActiveCategory] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % 3);
    }, 5000);
    const quickShortcuts = [
    { label: 'Mart', color: 'text-green-600' },
    { label: 'Fashion', color: 'text-pink-600' },
    { label: 'Beauty', color: 'text-purple-600' },
    { label: 'Home & Decor', color: 'text-orange-600' },
    { label: 'Free Shipping', color: 'text-blue-600' },
    { label: 'Everyday Low Price', color: 'text-red-500' },
  ];

  const marqueeSet = [...quickShortcuts, ...quickShortcuts];

  return () => clearInterval(timer);
  }, []);

  const banners = MOCK_PRODUCTS.slice(0, 5).map(p => ({
    ...p,
    image: p.image.replace('w=500', 'w=1200') // Get higher resolution for banner
  }));

  const quickShortcuts = [
    { label: 'Mart', color: 'text-green-600' },
    { label: 'Fashion', color: 'text-pink-600' },
    { label: 'Beauty', color: 'text-purple-600' },
    { label: 'Home & Decor', color: 'text-orange-600' },
    { label: 'Free Shipping', color: 'text-blue-600' },
    { label: 'Everyday Low Price', color: 'text-red-500' },
  ];

  const marqueeSet = [...quickShortcuts, ...quickShortcuts];

  return (
    <div className="container mx-auto px-4 max-w-[1188px] mt-4">
      <div className="flex bg-white rounded-lg overflow-hidden shadow-sm h-[344px]">
        <div className="w-1/5 hidden md:block relative border-r border-gray-100">
          <ul className="py-2 h-full overflow-y-auto custom-scrollbar">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="px-3 py-1.5 hover:bg-gray-100 cursor-pointer group flex items-center justify-between text-xs text-text_light hover:text-primary transition-colors"
                onMouseEnter={() => setActiveCategory(cat.id)}
                onMouseLeave={() => setActiveCategory(null)}
              >
                <span className="flex items-center gap-2">
                  <span className="opacity-70">{cat.name}</span>
                </span>
                <ChevronRight size={12} className="opacity-0 group-hover:opacity-100" />

                {activeCategory === cat.id && (
                  <div className="absolute top-0 left-full w-[200px] h-full bg-white shadow-lg border-l border-gray-100 z-20 p-4">
                    <h4 className="font-bold text-sm mb-2 text-black">{cat.name}</h4>
                    <ul className="space-y-2">
                      {cat.subCategories?.map((sub) => (
                        <li key={sub} className="text-xs hover:text-primary cursor-pointer">
                          {sub}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="w-full md:w-4/5 relative bg-gray-200 group overflow-hidden">
          <div 
            className="flex transition-transform duration-500 ease-in-out h-full"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {banners.map((banner, idx) => (
              <div key={idx} className="w-full h-full flex-shrink-0 relative bg-gray-100">
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/70 to-transparent p-6 text-white">
                  <h3 className="text-2xl font-bold mb-2">{banner.title}</h3>
                  <p className="text-lg font-medium">From ${banner.price}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
            {banners.map((_, idx) => (
              <button
                key={idx}
                className={`w-2 h-2 rounded-full transition-colors ${
                  currentSlide === idx ? 'bg-white' : 'bg-white/50 hover:bg-white/75'
                }`}
                onClick={() => setCurrentSlide(idx)}
              />
            ))}
          </div>
          
          <button 
            className="absolute top-1/2 left-4 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length)}
          >
            <ChevronRight size={20} className="rotate-180" />
          </button>
          
          <button 
            className="absolute top-1/2 right-4 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => setCurrentSlide((prev) => (prev + 1) % banners.length)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="mt-4 bg-white rounded-lg py-4 shadow-sm hero-marquee-viewport">
        <div className="hero-marquee-track">
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              className="hero-marquee-group"
              aria-hidden={copyIdx === 1}
            >
              {marqueeSet.map((item, i) => (
                <div
                  key={`${copyIdx}-${i}`}
                  className="flex items-center gap-2 cursor-pointer hover:shadow-md px-4 py-1.5 rounded-full transition-shadow min-w-max bg-gray-50/70"
                >
                  <div
                    className={`w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center ${item.color} font-bold text-xs`}
                  >
                    {item.label[0]}
                  </div>
                  <span className="text-xs font-medium">{item.label}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
