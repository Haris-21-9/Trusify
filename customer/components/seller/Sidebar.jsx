import React from 'react';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  ShoppingBag, 
  Truck, 
  Settings, 
  Share2, 
  MessageSquare, 
  HelpCircle,
  Gem
} from 'lucide-react';

const Sidebar = ({ activeView, setActiveView }) => {
  const menuItems = [
    { icon: LayoutDashboard, label: 'Overview', key: 'overview' },
    { icon: Package, label: 'Products', key: 'Products' },
    { icon: Users, label: 'Customer', key: 'Customer' },
    { icon: ShoppingBag, label: 'Orders', key: 'Orders' },
    { icon: Truck, label: 'Shipment', key: 'Shipment' },
    { icon: Settings, label: 'Store Setting', key: 'Store Setting' },
    { icon: Share2, label: 'Platform Partner', key: 'Platform Partner' },
    { icon: MessageSquare, label: 'Feedback', key: 'Feedback' },
    { icon: HelpCircle, label: 'Help & Support', route: '/help' },
    { icon: Gem, label: 'Upgrade Pro', route: '/upgrade' },
  ];

  const handleMenuClick = (item) => {
    if (item.route) {
      window.location.href = item.route;
    } else if (item.key) {
      setActiveView(item.key);
    }
  };

  return (
    <div className="w-64 bg-white h-screen flex flex-col border-r border-gray-100">
      {/* Logo Area */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white font-bold">
          <span className="text-xl">T</span>
        </div>
        <span className="text-xl font-bold text-black">Trusify</span>
      </div>

      {/* Menu Items */}
      <div className="flex-1 px-4 py-4 space-y-1">
        {menuItems.map((item, index) => (
          <div
            key={index}
            onClick={() => handleMenuClick(item)}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-colors ${
              (activeView === item.key) 
                ? 'bg-black text-white' 
                : 'text-gray-500 hover:bg-gray-50 hover:text-black'
            }`}
          >
            <item.icon size={20} />
            <span className="font-medium">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;
