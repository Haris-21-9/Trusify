import React, { useMemo } from 'react';
import {
  Tag,
  Laptop,
  Headphones,
  Home,
  Dumbbell,
  Shirt,
  ShoppingBag,
  Watch,
  HeartPulse,
  Briefcase,
} from 'lucide-react';
import './QuickCategories.css';

const PILL_ICONS = {
  'Electronic Devices': Laptop,
  Electronics: Laptop,
  'Electronic Accessories': Headphones,
  'Home & Lifestyle': Home,
  'Sports & Outdoor': Dumbbell,
  "Men's Fashion": Shirt,
  Apparel: Shirt,
  "Women's Fashion": ShoppingBag,
  'Leather Goods': Briefcase,
  'Watches & Jewellery': Watch,
  'Health & Beauty': HeartPulse,
};

export const QuickCategories = ({
  categories = [],
  filters,
  onApplyQuickFilter,
}) => {
  const quickPills = useMemo(() => {
    return categories.map((cat) => ({
      id: cat,
      label: cat,
      filterType: 'category',
      value: cat,
      tone: 'slate',
    }));
  }, [categories]);

  const marqueePills = useMemo(() => [...quickPills, ...quickPills], [quickPills]);

  if (quickPills.length === 0) return null;

  const isPillActive = (pill) => {
    if (pill.filterType === 'category') {
      return filters.category === pill.value;
    }
    return false;
  };

  return (
    <section
      id="quick-categories-section"
      className="quick-cats"
      data-wf-reveal="fade"
      aria-label="Quick collections"
    >
      <div className="quick-cats__marquee">
        <div className="quick-cats__track">
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              className="quick-cats__group"
              aria-hidden={copyIdx === 1}
            >
              {marqueePills.map((pill, idx) => {
                const active = isPillActive(pill);
                const PillIcon = PILL_ICONS[pill.id] || Tag;
                return (
                  <button
                    key={`${copyIdx}-${idx}-${pill.id}`}
                    type="button"
                    tabIndex={copyIdx === 1 || idx >= quickPills.length ? -1 : 0}
                    className={`quick-pill quick-pill--${pill.tone} ${
                      active ? 'quick-pill--active' : ''
                    }`}
                    onClick={() => onApplyQuickFilter(pill)}
                  >
                    <PillIcon size={14} />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
