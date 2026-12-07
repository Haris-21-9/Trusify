import React from 'react';
import './Footer.css';

export const Footer = () => {
  return (
    <footer className="bg-white pt-10 pb-5 mt-10 text-[#0f136d]">
      <div className="container mx-auto px-4 max-w-[1188px]">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs mb-10">
          <div>
            <h3 className="text-base font-medium mb-4 text-[#2e2e54]">Customer Care</h3>
            <ul className="space-y-2 text-text_dark">
              <li>
                <a href="#" className="hover:underline">
                  Help Center
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  How to Buy
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  Returns & Refunds
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-base font-medium mb-4 text-[#2e2e54]">Trusify</h3>
            <ul className="space-y-2 text-text_dark">
              <li>
                <a href="#" className="hover:underline">
                  About Trusify
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  Careers
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  Trusify Blog
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  Terms & Conditions
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-base font-medium mb-4 text-[#2e2e54]">Payment Methods</h3>
            <div className="flex gap-2 flex-wrap">
              {['Visa', 'Mastercard', 'Cash on Delivery', 'JCB', 'Amex'].map((pm) => (
                <span
                  key={pm}
                  className="border px-2 py-1 rounded text-[10px] text-gray-500"
                >
                  {pm}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-base font-medium mb-4 text-[#2e2e54]">Follow Us</h3>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-blue-600" />
              <div className="w-8 h-8 rounded-full bg-blue-400" />
              <div className="w-8 h-8 rounded-full bg-red-600" />
              <div className="w-8 h-8 rounded-full bg-pink-600" />
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-5 text-center text-gray-500 text-xs">
          &copy; 2024 Trusify. All Rights Reserved.
        </div>
      </div>
    </footer>
  );
};
