import { useState } from 'react';

type Budget = 'low' | 'mid' | 'high';

interface ShopItem {
  type: string;
  label: string;
  low: { store: string; url: string }[];
  mid: { store: string; url: string }[];
  high: { store: string; url: string }[];
}

const SHOP_DATA: ShopItem[] = [
  {
    type: 'top',
    label: 'Tops',
    low: [
      { store: 'Amazon', url: 'https://www.amazon.com/s?k=mens+tshirt' },
      { store: 'Target', url: 'https://www.target.com/c/mens-t-shirts-shirts-clothing/-/N-5xu0z' },
    ],
    mid: [
      { store: 'Uniqlo', url: 'https://www.uniqlo.com/us/en/men/t-shirts' },
      { store: 'Patagonia', url: 'https://www.patagonia.com/shop/mens-tops' },
    ],
    high: [
      { store: 'Gucci', url: 'https://www.gucci.com/us/en/ca/men/ready-to-wear-for-men/t-shirts-for-men-c-men-readywear-tshirts' },
      { store: 'AllSaints', url: 'https://www.allsaints.com/men/t-shirts/' },
    ],
  },
  {
    type: 'bottom',
    label: 'Bottoms',
    low: [
      { store: 'Amazon', url: 'https://www.amazon.com/s?k=mens+pants' },
      { store: 'Target', url: 'https://www.target.com/c/mens-pants-jeans-bottoms-clothing/-/N-5xu19' },
    ],
    mid: [
      { store: 'Uniqlo', url: 'https://www.uniqlo.com/us/en/men/pants' },
      { store: 'Levi\'s', url: 'https://www.levi.com/US/en_US/clothing/men/jeans/c/levi_clothing_men_jeans' },
    ],
    high: [
      { store: 'Gucci', url: 'https://www.gucci.com/us/en/ca/men/ready-to-wear-for-men/trousers-for-men-c-men-readywear-trousers' },
      { store: 'Acne Studios', url: 'https://www.acnestudios.com/us/en/men/trousers/' },
    ],
  },
  {
    type: 'outerwear',
    label: 'Outerwear',
    low: [
      { store: 'Amazon', url: 'https://www.amazon.com/s?k=mens+jacket' },
      { store: 'Target', url: 'https://www.target.com/c/mens-jackets-coats-outerwear-clothing/-/N-5xu2d' },
    ],
    mid: [
      { store: 'Patagonia', url: 'https://www.patagonia.com/shop/mens-jackets-vests' },
      { store: 'The North Face', url: 'https://www.thenorthface.com/en-us/mens/mens-jackets-and-vests-c205206' },
    ],
    high: [
      { store: 'Gucci', url: 'https://www.gucci.com/us/en/ca/men/ready-to-wear-for-men/outerwear-for-men-c-men-readywear-outerwear' },
      { store: 'Moncler', url: 'https://www.moncler.com/en-us/men/outerwear' },
    ],
  },
  {
    type: 'footwear',
    label: 'Shoes',
    low: [
      { store: 'Amazon', url: 'https://www.amazon.com/s?k=mens+shoes' },
      { store: 'Target', url: 'https://www.target.com/c/mens-shoes-clothing/-/N-5xu3k' },
    ],
    mid: [
      { store: 'Nike', url: 'https://www.nike.com/w/mens-shoes-nik1zy7ok' },
      { store: 'Dr. Martens', url: 'https://www.drmartens.com/us/en/mens-shoes' },
    ],
    high: [
      { store: 'Gucci', url: 'https://www.gucci.com/us/en/ca/men/shoes-for-men-c-men-shoes' },
      { store: 'Common Projects', url: 'https://www.commonprojects.com/collection/men' },
    ],
  },
];

const BUDGET_LABELS: Record<Budget, { label: string; desc: string }> = {
  low: { label: 'Budget', desc: 'Amazon, Target' },
  mid: { label: 'Mid-range', desc: 'Uniqlo, Patagonia' },
  high: { label: 'Premium', desc: 'Gucci, designer' },
};

interface Props {
  /** Category gaps from the outfit plan — e.g. ['outerwear', 'footwear'] */
  gaps?: string[];
}

export default function ShopSuggestions({ gaps = [] }: Props) {
  const [budget, setBudget] = useState<Budget>('low');

  // If no gaps, show all categories
  const relevant = gaps.length > 0
    ? SHOP_DATA.filter(item => gaps.includes(item.type))
    : SHOP_DATA;

  if (relevant.length === 0) return null;

  return (
    <div className="shop-suggest">
      <div className="shop-suggest-head">
        <h4>Items you might want to add</h4>
        <div className="shop-budget-btns">
          {(Object.keys(BUDGET_LABELS) as Budget[]).map(b => (
            <button
              key={b}
              className={'shop-budget-btn' + (budget === b ? ' active' : '')}
              onClick={() => setBudget(b)}
            >
              {BUDGET_LABELS[b].label}
            </button>
          ))}
        </div>
      </div>
      <div className="shop-grid">
        {relevant.map(item => (
          <div className="shop-card" key={item.type}>
            <div className="shop-card-label">{item.label}</div>
            <div className="shop-links">
              {item[budget].map(link => (
                <a
                  key={link.store}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shop-link"
                >
                  {link.store}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="shop-note">Prices vary. Links open retailer search pages.</div>
    </div>
  );
}
