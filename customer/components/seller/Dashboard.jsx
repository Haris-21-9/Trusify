import React from 'react';
import { Search, Mic, Menu, MoreHorizontal, FileText, ChevronDown } from 'lucide-react';

const Dashboard = () => {
  return (
    <div className="flex-1 bg-gray-50 h-screen overflow-y-auto">
      {/* Header */}
      <div className="bg-white px-8 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="relative w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search..." 
            className="w-full bg-gray-50 pl-10 pr-10 py-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/5"
          />
          <Mic className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer" size={20} />
        </div>
        
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-gray-900">Bishop Heahmund</p>
            <p className="text-xs text-gray-500">bishophea223@gmail.com</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
             <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=60" alt="Profile" className="w-full h-full object-cover" />
          </div>
          <ChevronDown size={16} className="text-gray-500" />
        </div>
      </div>

      <div className="p-8 max-w-[1400px] mx-auto">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Welcome back, Bishop !</h1>
          <p className="text-gray-500">Here's Your Current Sales Overview</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Card 1 */}
          <div className="bg-[#1a1a1a] text-white p-6 rounded-2xl relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="text-gray-400 font-medium">AVG. Order Value</span>
              <div className="bg-white/10 p-2 rounded-lg">
                <FileText size={20} className="text-white" />
              </div>
            </div>
            <h2 className="text-3xl font-bold mb-2">$ 77.21</h2>
            <div className="flex items-center text-sm">
              <span className="text-green-500 font-medium bg-green-500/10 px-1.5 py-0.5 rounded mr-2">+ 3.16%</span>
              <span className="text-gray-400">From last month</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
             <div className="flex justify-between items-start mb-4">
              <span className="text-gray-500 font-medium">Total Orders</span>
              <div className="bg-gray-100 p-2 rounded-lg">
                <FileText size={20} className="text-gray-600" />
              </div>
            </div>
            <h2 className="text-3xl font-bold mb-2 text-gray-900">$ 2,107</h2>
            <div className="flex items-center text-sm">
              <span className="text-red-500 font-medium bg-red-500/10 px-1.5 py-0.5 rounded mr-2">- 1.18%</span>
              <span className="text-gray-400">From last month</span>
            </div>
          </div>

           {/* Card 3 */}
           <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
             <div className="flex justify-between items-start mb-4">
              <span className="text-gray-500 font-medium">Lifetime Value</span>
              <div className="bg-gray-100 p-2 rounded-lg">
                <FileText size={20} className="text-gray-600" />
              </div>
            </div>
            <h2 className="text-3xl font-bold mb-2 text-gray-900">$ 653</h2>
            <div className="flex items-center text-sm">
              <span className="text-green-500 font-medium bg-green-500/10 px-1.5 py-0.5 rounded mr-2">+ 2.24%</span>
              <span className="text-gray-400">From last month</span>
            </div>
          </div>
        </div>

        {/* Charts & Top Selling */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Sales Overtime Chart */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-lg text-gray-900">Sales Overtime</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm">
                   <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                   <span className="text-gray-500">Revenue</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                   <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                   <span className="text-gray-500">Order</span>
                </div>
                <button className="p-1 hover:bg-gray-100 rounded">
                  <Menu size={20} className="text-gray-400" />
                </button>
              </div>
            </div>
            {/* Mock Chart Visual */}
            <div className="h-64 flex items-end justify-between px-2 gap-2">
               {/* Simplified bars/lines representation */}
               {[30, 45, 35, 50, 40, 60, 55, 70].map((h, i) => (
                 <div key={i} className="w-full flex flex-col justify-end gap-1 h-full group">
                    <div className="w-full bg-purple-100 rounded-t-sm relative transition-all duration-500 group-hover:bg-purple-200" style={{height: `${h * 0.7}%`}}></div>
                    <div className="w-full bg-blue-100 rounded-t-sm relative transition-all duration-500 group-hover:bg-blue-200" style={{height: `${h}%`}}></div>
                 </div>
               ))}
            </div>
            <div className="flex justify-between mt-4 text-xs text-gray-400">
              <span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span><span>Jan</span>
            </div>
          </div>

          {/* Top Selling Product */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-lg text-gray-900">Top Selling Product</h3>
              <button className="text-xs font-medium text-gray-500 hover:text-black">See All Product</button>
            </div>
            
            <div className="space-y-6">
              {[
                { name: 'Red Tape Sports Shoes for Men', sales: '12,429 Sales', stock: '135 Stocks Remaining', img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&q=80' },
                { name: 'Fastrack FS1 Pro Smartwatch', sales: '1,543 Sales', stock: '70 Stocks Remaining', img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100&q=80' },
                { name: "Leriya Fashion Men's Shirt", sales: '7,222 Sales', stock: '465 Stocks Remaining', img: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=100&q=80' }
              ].map((product, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                    <img src={product.img} alt={product.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-gray-900 truncate">{product.name}</h4>
                    <p className="text-xs text-gray-500">{product.sales}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1 text-[10px] text-green-500 mb-0.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                      Available
                    </div>
                    <p className="text-[10px] text-gray-400">{product.stock}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Latest Orders Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
             <h3 className="font-bold text-lg text-gray-900">Latest Orders</h3>
             <div className="flex gap-4">
                <button className="text-sm font-medium text-gray-500 hover:text-black">Customize</button>
                <button className="text-sm font-medium text-gray-500 hover:text-black">Filter</button>
                <button className="text-sm font-medium text-gray-500 hover:text-black">Export</button>
             </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500">
              <thead className="bg-gray-50 text-xs uppercase text-gray-400 font-medium">
                <tr>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">Order Date</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Payment</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[
                  { id: '#2456JL', product: 'Nike Sportswear', date: 'Jan 12, 12:23 pm', price: '$ 134.00', payment: 'Transfer', status: 'Processing', statusColor: 'text-blue-500' },
                  { id: '#5435DF', product: 'Acqua di Parma', date: 'May 01, 01:13 pm', price: '$ 23.00', payment: 'Credit Card', status: 'Completed', statusColor: 'text-green-500' },
                  { id: '#9876XC', product: 'Allen Solly', date: 'Sep 20, 09:08 am', price: '$ 441.00', payment: 'Transfer', status: 'Completed', statusColor: 'text-green-500' }
                ].map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{row.id}</td>
                    <td className="px-6 py-4 text-gray-900">{row.product}</td>
                    <td className="px-6 py-4">{row.date}</td>
                    <td className="px-6 py-4 text-gray-900 font-medium">{row.price}</td>
                    <td className="px-6 py-4">{row.payment}</td>
                    <td className={`px-6 py-4 font-medium ${row.statusColor}`}>{row.status}</td>
                    <td className="px-6 py-4 text-center">
                      <button className="text-gray-400 hover:text-black">
                        <MoreHorizontal size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
