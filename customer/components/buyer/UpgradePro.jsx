import React, { useState } from 'react';
import { CheckCircle, TrendingUp, BarChart3, PieChart, Users, ShoppingCart, DollarSign, Star, ArrowRight, Crown } from 'lucide-react';

const UpgradePro = () => {
  const [billingCycle, setBillingCycle] = useState('monthly');

  const features = [
    {
      icon: <BarChart3 className="text-primary" size={24} />,
      title: "Detailed Sales Analytics",
      description: "Comprehensive reports on your sales performance, trends, and customer behavior patterns"
    },
    {
      icon: <TrendingUp className="text-primary" size={24} />,
      title: "Market Insights",
      description: "Real-time market data and competitor analysis to help you make informed decisions"
    },
    {
      icon: <Users className="text-primary" size={24} />,
      title: "Customer Segmentation",
      description: "Advanced customer profiling and segmentation for targeted marketing campaigns"
    },
    {
      icon: <PieChart className="text-primary" size={24} />,
      title: "Revenue Tracking",
      description: "Multi-dimensional revenue analysis with customizable dashboards and KPI tracking"
    },
    {
      icon: <ShoppingCart className="text-primary" size={24} />,
      title: "Inventory Optimization",
      description: "AI-powered inventory management with demand forecasting and stock optimization"
    },
    {
      icon: <Star className="text-primary" size={24} />,
      title: "Performance Metrics",
      description: "Advanced performance metrics with predictive analytics and growth recommendations"
    }
  ];

  const pricing = {
    monthly: {
      price: 29.99,
      period: "per month",
      savings: ""
    },
    yearly: {
      price: 299.99,
      period: "per year",
      savings: "Save 17%"
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <Crown className="text-primary" size={48} />
          </div>
          <h1 className="text-4xl font-bold text-text_dark mb-4">
            Upgrade to Trusify Pro
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Discover new features for detailed reports and analysis. Take your business to the next level with advanced analytics and insights.
          </p>
        </div>

        {/* Pricing Toggle */}
        <div className="flex justify-center mb-8">
          <div className="bg-white rounded-lg shadow-sm p-1 flex">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-6 py-2 rounded-md transition-all ${
                billingCycle === 'monthly'
                  ? 'bg-primary text-white'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-6 py-2 rounded-md transition-all ${
                billingCycle === 'yearly'
                  ? 'bg-primary text-white'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Yearly
              {billingCycle === 'yearly' && (
                <span className="ml-2 text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
                  Save 17%
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Pricing Card */}
        <div className="max-w-md mx-auto mb-12">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <div className="mb-6">
              <span className="text-4xl font-bold text-primary">
                ${pricing[billingCycle].price}
              </span>
              <span className="text-gray-600 ml-2">
                {pricing[billingCycle].period}
              </span>
            </div>
            {pricing[billingCycle].savings && (
              <div className="mb-6">
                <span className="bg-green-100 text-green-600 px-3 py-1 rounded-full text-sm font-medium">
                  {pricing[billingCycle].savings}
                </span>
              </div>
            )}
            <button className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-orange-600 transition-colors flex items-center justify-center">
              Upgrade Now
              <ArrowRight size={20} className="ml-2" />
            </button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {features.map((feature, index) => (
            <div key={index} className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  {feature.icon}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-text_dark mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-sm">
                    {feature.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Benefits Section */}
        <div className="bg-white rounded-xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-text_dark mb-6 text-center">
            Why Choose Trusify Pro?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="bg-blue-100 p-3 rounded-full">
                  <DollarSign className="text-blue-600" size={24} />
                </div>
              </div>
              <h3 className="font-semibold text-text_dark mb-2">Increase Revenue</h3>
              <p className="text-gray-600 text-sm">
                Pro users see an average of 35% increase in sales within the first 3 months
              </p>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="bg-green-100 p-3 rounded-full">
                  <CheckCircle className="text-green-600" size={24} />
                </div>
              </div>
              <h3 className="font-semibold text-text_dark mb-2">Data-Driven Decisions</h3>
              <p className="text-gray-600 text-sm">
                Make informed business decisions with comprehensive analytics and insights
              </p>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="bg-purple-100 p-3 rounded-full">
                  <TrendingUp className="text-purple-600" size={24} />
                </div>
              </div>
              <h3 className="font-semibold text-text_dark mb-2">Grow Faster</h3>
              <p className="text-gray-600 text-sm">
                Access tools and features that help you scale your business efficiently
              </p>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center mt-12">
          <h2 className="text-2xl font-bold text-text_dark mb-4">
            Ready to Transform Your Business?
          </h2>
          <p className="text-gray-600 mb-6">
            Join thousands of successful sellers who trust Trusify Pro
          </p>
          <button className="bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-orange-600 transition-colors flex items-center mx-auto">
            Upgrade Now
            <ArrowRight size={20} className="ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpgradePro;
