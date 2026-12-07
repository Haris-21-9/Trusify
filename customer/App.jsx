import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Buyerview from './components/buyer/Buyerview.jsx';
import SellerView from './components/seller/SellerView.jsx';
import HelpSupport from './components/buyer/HelpSupport.jsx';
import UpgradePro from './components/buyer/UpgradePro.jsx';

const App = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/buyer" replace />} />
        <Route path="/buyer" element={<Buyerview />} />
        <Route path="/seller" element={<SellerView />} />
        <Route path="/help" element={<HelpSupport />} />
        <Route path="/upgrade" element={<UpgradePro />} />
      </Routes>
    </Router>
  );
};

export default App;
