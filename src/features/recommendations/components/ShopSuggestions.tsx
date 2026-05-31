import { useState } from 'react';
import type { Gender } from '../../../shared/lib/profile';

type Budget = 'low' | 'mid' | 'high';

interface ShopItem {
  type: string;
  label: string;
  low: { store: string; getUrl: (g: Gender) => string }[];
  mid: { store: string; getUrl: (g: Gender) => string }[];
  high: { store: string; getUrl: (g: Gender) => string }[];
}

const SHOP_DATA: ShopItem[] = [
  {
    type: 'top',
    label: 'Tops',
    low: [
      { store: 'Amazon', getUrl: g => `https://www.amazon.com/s?k=${g}+tshirt` },
      { store: 'Target', getUrl: g => `https://www.target.com/s?searchTerm=${g}+t-shirt` },
    ],
    mid: [
      { store: 'Uniqlo', getUrl: g => `https://www.uniqlo.com/us/en/${g}/tops` },
      { store: 'Patagonia', getUrl: () => 'https://www.patagonia.com/shop/mens-tops' },
    ],
    high: [
      { store: 'Gucci', getUrl: g => g === 'women'
        ? 'https://www.gucci.com/us/en/ca/women/ready-to-wear-for-women/t-shirts-for-women-c-women-readywear-tshirts'
        : 'https://www.gucci.com/us/en/ca/men/ready-to-wear-for-men/t-shirts-for-men-c-men-readywear-tshirts' },
      { store: 'AllSaints', getUrl: g => `https://www.allsaints.com/${g}/t-shirts/` },
    ],
  },
  {
    type: 'bottom',
    label: 'Bottoms',
    low: [
      { store: 'Amazon', getUrl: g => `https://www.amazon.com/s?k=${g}+pants` },
      { store: 'Target', getUrl: g => `https://www.target.com/s?searchTerm=${g}+pants` },
    ],
    mid: [
      { store: 'Uniqlo', getUrl: g => `https://www.uniqlo.com/us/en/${g}/pants` },
      { store: 'Levi\'s', getUrl: g => `https://www.levi.com/US/en_US/clothing/${g}/${g === 'women' ? 'pants-jeans' : 'jeans'}/c/levi_clothing_${g}_${g === 'women' ? 'pants_jeans' : 'jeans'}` },
    ],
    high: [
      { store: 'Gucci', getUrl: g => g === 'women'
        ? 'https://www.gucci.com/us/en/ca/women/ready-to-wear-for-women/trousers-for-women-c-women-readywear-trousers'
        : 'https://www.gucci.com/us/en/ca/men/ready-to-wear-for-men/trousers-for-men-c-men-readywear-trousers' },
      { store: 'Acne Studios', getUrl: g => `https://www.acnestudios.com/us/en/${g}/trousers/` },
    ],
  },
  {
    type: 'outerwear',
    label: 'Outerwear',
    low: [
      { store: 'Amazon', getUrl: g => `https://www.amazon.com/s?k=${g}+jacket` },
      { store: 'Target', getUrl: g => `https://www.target.com/s?searchTerm=${g}+jacket` },
    ],
    mid: [
      { store: 'Patagonia', getUrl: g => g === 'women'
        ? 'https://www.patagonia.com/shop/womens-jackets-vests'
        : 'https://www.patagonia.com/shop/mens-jackets-vests' },
      { store: 'The North Face', getUrl: g => g === 'women'
        ? 'https://www.thenorthface.com/en-us/womens/womens-jackets-and-vests-c205207'
        : 'https://www.thenorthface.com/en-us/mens/mens-jackets-and-vests-c205206' },
    ],
    high: [
      { store: 'Gucci', getUrl: g => g === 'women'
        ? 'https://www.gucci.com/us/en/ca/women/ready-to-wear-for-women/outerwear-for-women-c-women-readywear-outerwear'
        : 'https://www.gucci.com/us/en/ca/men/ready-to-wear-for-men/outerwear-for-men-c-men-readywear-outerwear' },
      { store: 'Moncler', getUrl: g => `https://www.moncler.com/en-us/${g}/outerwear` },
    ],
  },
  {
    type: 'footwear',
    label: 'Shoes',
    low: [
      { store: 'Amazon', getUrl: g => `https://www.amazon.com/s?k=${g}+shoes` },
      { store: 'Target', getUrl: g => `https://www.target.com/s?searchTerm=${g}+shoes` },
    ],
    mid: [
      { store: 'Nike', getUrl: g => g === 'women'
        ? 'https://www.nike.com/w/womens-shoes-5e1x6zy7ok'
        : 'https://www.nike.com/w/mens-shoes-nik1zy7ok' },
      { store: 'Dr. Martens', getUrl: g => `https://www.drmartens.com/us/en/${g === 'women' ? 'womens' : 'mens'}-shoes` },
    ],
    high: [
      { store: 'Gucci', getUrl: g => g === 'women'
        ? 'https://www.gucci.com/us/en/ca/women/shoes-for-women-c-women-shoes'
        : 'https://www.gucci.com/us/en/ca/men/shoes-for-men-c-men-shoes' },
      { store: 'Common Projects', getUrl: () => 'https://www.commonprojects.com/collection/men' },
    ],
  },
];

const BUDGET_LABELS: Record<Budget, { label: string; desc: string }> = {
  low: { label: 'Budget', desc: 'Amazon, Target' },
  mid: { label: 'Mid-range', desc: 'Uniqlo, Patagonia' },
  high: { label: 'Premium', desc: 'Gucci, designer' },
};

interface Props {
  gaps?: string[];
  gender?: Gender;
}

export default function ShopSuggestions({ gaps = [], gender = 'men' }: Props) {
  const [budget, setBudget] = useState<Budget>('low');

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
                  href={link.getUrl(gender)}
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
      <div className="shop-note">Links open {gender === 'women' ? "women's" : "men's"} searches on each store.</div>
    </div>
  );
}
