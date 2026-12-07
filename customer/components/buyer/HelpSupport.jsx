import React, { useState } from 'react';
import { MessageCircle, Phone, Mail, Search, HelpCircle, FileText, Settings, CreditCard, Package, User, ChevronDown, ChevronRight, Send } from 'lucide-react';

const HelpSupport = () => {
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const categories = [
    {
      id: 'account',
      title: 'Account & Profile',
      icon: <User size={20} />,
      faqs: [
        {
          question: 'How do I create an account?',
          answer: 'Click on the Login button in the header, then select "Sign Up". Fill in your details and verify your email address.'
        },
        {
          question: 'How do I reset my password?',
          answer: 'Click on "Forgot Password" on the login page. Enter your email address and follow the instructions sent to your email.'
        },
        {
          question: 'How do I update my profile information?',
          answer: 'Go to Account Settings after logging in and update your personal information, shipping address, and preferences.'
        }
      ]
    },
    {
      id: 'orders',
      title: 'Orders & Shipping',
      icon: <Package size={20} />,
      faqs: [
        {
          question: 'How can I track my order?',
          answer: 'Go to "Track my Order" in the header menu and enter your order number. You can also track orders from your account dashboard.'
        },
        {
          question: 'What are the shipping options?',
          answer: 'We offer Standard Delivery (3-5 days), Express Delivery (1-2 days), and Same Day Delivery in select cities.'
        },
        {
          question: 'How do I cancel my order?',
          answer: 'You can cancel your order within 1 hour of placing it from your account. Go to My Orders and select the order to cancel.'
        }
      ]
    },
    {
      id: 'payments',
      title: 'Payments & Billing',
      icon: <CreditCard size={20} />,
      faqs: [
        {
          question: 'What payment methods are accepted?',
          answer: 'We accept Credit/Debit cards, Net Banking, UPI, Wallets, and Cash on Delivery for eligible orders.'
        },
        {
          question: 'How do I get a refund?',
          answer: 'Refunds are processed within 5-7 business days after we receive the returned item. The amount will be credited to your original payment method.'
        },
        {
          question: 'Is my payment information secure?',
          answer: 'Yes, we use industry-standard encryption and security measures to protect your payment information.'
        }
      ]
    },
    {
      id: 'technical',
      title: 'Technical Support',
      icon: <Settings size={20} />,
      faqs: [
        {
          question: 'The website is not loading properly?',
          answer: 'Try clearing your browser cache, disabling ad blockers, or using a different browser. Make sure you have a stable internet connection.'
        },
        {
          question: 'I can\'t add items to cart?',
          answer: 'Ensure you\'re logged in, check if the item is in stock, and try refreshing the page. If issues persist, contact support.'
        },
        {
          question: 'How do I enable notifications?',
          answer: 'Go to Account Settings > Notifications and enable the notifications you want to receive for orders, promotions, and updates.'
        }
      ]
    }
  ];

  const contactOptions = [
    {
      icon: <MessageCircle className="text-primary" size={24} />,
      title: 'Live Chat',
      description: 'Chat with our support team instantly',
      action: 'Start Chat',
      available: '24/7'
    },
    {
      icon: <Phone className="text-primary" size={24} />,
      title: 'Phone Support',
      description: 'Call us for immediate assistance',
      action: 'Call Now',
      available: '9 AM - 9 PM'
    },
    {
      icon: <Mail className="text-primary" size={24} />,
      title: 'Email Support',
      description: 'Send us an email and we\'ll respond within 24 hours',
      action: 'Send Email',
      available: 'Response within 24 hours'
    }
  ];

  const handleContactSubmit = (e) => {
    e.preventDefault();
    // Handle form submission
    console.log('Contact form submitted:', contactForm);
    alert('Thank you for contacting us. We will get back to you soon!');
    setContactForm({ name: '', email: '', subject: '', message: '' });
  };

  const filteredCategories = categories.map(category => ({
    ...category,
    faqs: category.faqs.filter(faq => 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(category => category.faqs.length > 0);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <HelpCircle className="text-primary mx-auto mb-4" size={48} />
          <h1 className="text-3xl font-bold text-text_dark mb-4">
            Help & Support
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Find answers to common questions or contact our support team for assistance
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search for help articles..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Contact Options */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {contactOptions.map((option, index) => (
            <div key={index} className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center mb-4">
                {option.icon}
                <div className="ml-3">
                  <h3 className="font-semibold text-text_dark">{option.title}</h3>
                  <p className="text-sm text-gray-500">{option.available}</p>
                </div>
              </div>
              <p className="text-gray-600 mb-4">{option.description}</p>
              <button className="w-full bg-primary text-white py-2 rounded hover:bg-orange-600 transition-colors">
                {option.action}
              </button>
            </div>
          ))}
        </div>

        {/* FAQ Categories */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <h2 className="text-xl font-bold text-text_dark mb-6">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {filteredCategories.map((category) => (
              <div key={category.id} className="border border-gray-200 rounded-lg">
                <button
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
                  onClick={() => setExpandedCategory(expandedCategory === category.id ? null : category.id)}
                >
                  <div className="flex items-center">
                    {category.icon}
                    <span className="ml-3 font-medium text-text_dark">{category.title}</span>
                  </div>
                  {expandedCategory === category.id ? (
                    <ChevronDown size={20} className="text-gray-400" />
                  ) : (
                    <ChevronRight size={20} className="text-gray-400" />
                  )}
                </button>
                {expandedCategory === category.id && (
                  <div className="px-4 pb-4">
                    {category.faqs.map((faq, faqIndex) => (
                      <div key={faqIndex} className="mb-4 last:mb-0">
                        <h4 className="font-medium text-text_dark mb-2">{faq.question}</h4>
                        <p className="text-gray-600 text-sm">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-text_dark mb-6">Still need help? Contact us</h2>
          <form onSubmit={handleContactSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({...contactForm, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({...contactForm, email: e.target.value})}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                value={contactForm.subject}
                onChange={(e) => setContactForm({...contactForm, subject: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                required
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                value={contactForm.message}
                onChange={(e) => setContactForm({...contactForm, message: e.target.value})}
              />
            </div>
            <button
              type="submit"
              className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-orange-600 transition-colors flex items-center justify-center"
            >
              <Send size={20} className="mr-2" />
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default HelpSupport;
