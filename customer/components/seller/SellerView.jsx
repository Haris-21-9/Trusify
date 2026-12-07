import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Dashboard from './Dashboard';
import Products from './Products';
import Customer from './Customer';
import Orders from './Orders';
import Shipment from './Shipment';
import StoreSettings from './StoreSettings';

const SellerView = () => {
  const [activeView, setActiveView] = useState('overview');

  const renderContent = () => {
    switch(activeView) {
      case 'overview':
        return <Dashboard />;
      case 'Products':
        return <Products />;
      case 'Customer':
        return <Customer />;
      case 'Orders':
        return <Orders />;
      case 'Shipment':
        return <Shipment />;
      case 'Store Setting':
        return <StoreSettings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeView={activeView} setActiveView={setActiveView} />
      {renderContent()}
    </div>
  );
};

export default SellerView;
