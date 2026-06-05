// Restaurant types and their vibes for outfit recommendations
export type RestaurantVibe = 'fancy' | 'trendy' | 'casual' | 'cozy' | 'outdoor' | 'fast';

export interface RestaurantType {
  id: string;
  name: string;
  vibe: RestaurantVibe;
  emoji: string;
  dressHint: string;
}

export const RESTAURANT_TYPES: RestaurantType[] = [
  // Fancy / Upscale
  { id: 'steakhouse', name: 'Steakhouse', vibe: 'fancy', emoji: '🥩', dressHint: 'Sharp and polished — think blazer or a clean dress.' },
  { id: 'sushi', name: 'Sushi / Omakase', vibe: 'fancy', emoji: '🍣', dressHint: 'Minimal and refined — dark tones, clean lines.' },
  { id: 'french', name: 'French Fine Dining', vibe: 'fancy', emoji: '🥐', dressHint: 'Elegant — a dress or tailored trousers with a nice top.' },
  { id: 'italian-upscale', name: 'Italian (Upscale)', vibe: 'fancy', emoji: '🍝', dressHint: 'Smart casual to dressy — look put-together.' },
  { id: 'seafood', name: 'Seafood (Upscale)', vibe: 'fancy', emoji: '🦞', dressHint: 'Coastal elegance — light fabrics, clean look.' },
  { id: 'wine-bar', name: 'Wine Bar', vibe: 'fancy', emoji: '🍷', dressHint: 'Sophisticated — dark jeans or a skirt with a nice blouse.' },
  { id: 'rooftop', name: 'Rooftop Bar', vibe: 'fancy', emoji: '🌆', dressHint: 'Chic and stylish — dress to impress.' },

  // Trendy / Hip
  { id: 'gastropub', name: 'Gastropub', vibe: 'trendy', emoji: '🍺', dressHint: 'Smart casual — jeans with a good top or button-down.' },
  { id: 'fusion', name: 'Fusion Restaurant', vibe: 'trendy', emoji: '🌶️', dressHint: 'Trendy and fun — express your style.' },
  { id: 'brunch', name: 'Brunch Spot', vibe: 'trendy', emoji: '🥑', dressHint: 'Casual-cute — sundress, nice jeans, or linen.' },
  { id: 'food-hall', name: 'Food Hall / Market', vibe: 'trendy', emoji: '🍴', dressHint: 'Relaxed but stylish — whatever you feel good in.' },
  { id: 'ramen', name: 'Ramen Shop', vibe: 'trendy', emoji: '🍜', dressHint: 'Casual and comfortable — you might smell like broth after!' },
  { id: 'tacos', name: 'Taco Shop / Mexican', vibe: 'trendy', emoji: '🌮', dressHint: 'Fun and casual — bright colors welcome.' },
  { id: 'poke', name: 'Poke / Healthy Bowl', vibe: 'trendy', emoji: '🥗', dressHint: 'Active-casual — athleisure or relaxed fit.' },

  // Casual / Family
  { id: 'italian-casual', name: 'Italian (Casual)', vibe: 'casual', emoji: '🍕', dressHint: 'Comfortable and warm — family-style vibes.' },
  { id: 'american', name: 'American Diner', vibe: 'casual', emoji: '🍔', dressHint: 'Keep it real — jeans and a tee are perfect.' },
  { id: 'bbq', name: 'BBQ Joint', vibe: 'casual', emoji: '🔥', dressHint: 'Casual and practical — you will get messy.' },
  { id: 'chinese', name: 'Chinese Restaurant', vibe: 'casual', emoji: '🥡', dressHint: 'Comfortable — no fuss needed.' },
  { id: 'indian', name: 'Indian Restaurant', vibe: 'casual', emoji: '🍛', dressHint: 'Casual and comfortable — bright colors are welcome.' },
  { id: 'thai', name: 'Thai Restaurant', vibe: 'casual', emoji: '🍜', dressHint: 'Relaxed casual — easy and comfortable.' },
  { id: 'pizza', name: 'Pizza Place', vibe: 'casual', emoji: '🍕', dressHint: 'Ultra casual — whatever you threw on today.' },
  { id: 'family', name: 'Family Restaurant', vibe: 'casual', emoji: '👨‍👩‍👧‍👦', dressHint: 'Comfortable and practical — kids-friendly zone.' },

  // Cozy / Date Night
  { id: 'bistro', name: 'Bistro', vibe: 'cozy', emoji: '🕯️', dressHint: 'Warm and inviting — a nice sweater or layered look.' },
  { id: 'tapas', name: 'Tapas / Small Plates', vibe: 'cozy', emoji: '🫒', dressHint: 'Sharing-friendly — relaxed but intentional.' },
  { id: ' fondue', name: 'Fondue Restaurant', vibe: 'cozy', emoji: '🫕', dressHint: 'Cozy layers — it gets warm over the pot!' },
  { id: 'candlelit', name: 'Candlelit Restaurant', vibe: 'cozy', emoji: '🕯️', dressHint: 'Romantic — dark tones, soft fabrics.' },

  // Outdoor / Casual
  { id: 'patio', name: 'Patio Dining', vibe: 'outdoor', emoji: '☀️', dressHint: 'Weather-appropriate — sunglasses and layers.' },
  { id: 'beach', name: 'Beachside Restaurant', vibe: 'outdoor', emoji: '🏖️', dressHint: 'Breezy and casual — sandals are fine.' },
  { id: 'beer-garden', name: 'Beer Garden', vibe: 'outdoor', emoji: '🍻', dressHint: 'Laid-back outdoor vibes — dress for the weather.' },
  { id: 'food-truck', name: 'Food Truck', vibe: 'outdoor', emoji: '🚚', dressHint: 'Standing-friendly shoes, casual everything.' },

  // Fast / Quick
  { id: 'fast-casual', name: 'Fast Casual', vibe: 'fast', emoji: '🥙', dressHint: 'Whatever you\'re wearing — no pressure.' },
  { id: 'coffee-shop', name: 'Coffee Shop', vibe: 'fast', emoji: '☕', dressHint: 'Cozy and casual — laptop-friendly outfit.' },
  { id: 'bakery', name: 'Bakery / Café', vibe: 'fast', emoji: '🥐', dressHint: 'Cute casual — a nice top elevates the look.' },
];

export type RestaurantOccasion =
  | 'date-night'
  | 'friends-hangout'
  | 'business-lunch'
  | 'family-dinner'
  | 'birthday'
  | 'anniversary'
  | 'first-date'
  | 'group-celebration'
  | 'quick-bite'
  | 'parents-meeting';

export interface OccasionPreset {
  id: RestaurantOccasion;
  label: string;
  emoji: string;
  description: string;
  formalityBoost: number; // -1 = more casual, 0 = neutral, 1 = more formal
}

export const OCCASION_PRESETS: OccasionPreset[] = [
  { id: 'date-night', label: 'Date Night', emoji: '💕', description: 'Romantic dinner for two', formalityBoost: 1 },
  { id: 'first-date', label: 'First Date', emoji: '✨', description: 'Making a first impression', formalityBoost: 1 },
  { id: 'friends-hangout', label: 'Friends Hangout', emoji: '🎉', description: 'Catching up with the crew', formalityBoost: 0 },
  { id: 'business-lunch', label: 'Business Lunch', emoji: '💼', description: 'Professional meeting over food', formalityBoost: 1 },
  { id: 'family-dinner', label: 'Family Dinner', emoji: '👨‍👩‍👧‍👦', description: 'Dinner with the family', formalityBoost: 0 },
  { id: 'birthday', label: 'Birthday', emoji: '🎂', description: 'Celebrating someone special', formalityBoost: 0 },
  { id: 'anniversary', label: 'Anniversary', emoji: '💍', description: 'A special milestone', formalityBoost: 1 },
  { id: 'group-celebration', label: 'Group Celebration', emoji: '🥳', description: 'Party vibes with a group', formalityBoost: 0 },
  { id: 'quick-bite', label: 'Quick Bite', emoji: '⚡', description: 'Just grabbing something fast', formalityBoost: -1 },
  { id: 'parents-meeting', label: 'Meeting the Parents', emoji: '🤝', description: 'Impressing the in-laws', formalityBoost: 1 },
];

// Map vibe + occasion to outfit formality
export function getOutfitGuidance(
  vibe: RestaurantVibe,
  occasion: RestaurantOccasion | null,
): { formality: string; tip: string } {
  const baseFormality: Record<RestaurantVibe, string> = {
    fancy: 'smart-casual',
    trendy: 'smart-casual',
    casual: 'casual',
    cozy: 'casual',
    outdoor: 'casual',
    fast: 'loungewear',
  };

  let formality = baseFormality[vibe];
  let tip = '';

  const occ = occasion ? OCCASION_PRESETS.find(o => o.id === occasion) : null;
  if (occ) {
    if (occ.formalityBoost === 1) {
      formality = vibe === 'fancy' ? 'formal' : 'smart-casual';
    } else if (occ.formalityBoost === -1) {
      formality = 'casual';
    }
  }

  // Generate tip based on vibe + occasion combo
  if (vibe === 'fancy' && occasion === 'date-night') {
    tip = 'Go dark and sleek — a blazer or a nice dress. Skip the sneakers.';
  } else if (vibe === 'fancy' && occasion === 'business-lunch') {
    tip = 'Professional but not stiff — a button-down or blouse with tailored pants.';
  } else if (vibe === 'casual' && occasion === 'friends-hangout') {
    tip = 'Be yourself — comfortable jeans and your favorite top.';
  } else if (vibe === 'outdoor' && occasion === 'family-dinner') {
    tip = 'Casual and practical — layers for the weather.';
  } else if (vibe === 'trendy' && occasion === 'first-date') {
    tip = 'Show your personality — trendy but comfortable.';
  } else if (vibe === 'cozy' && occasion === 'anniversary') {
    tip = 'Romantic vibes — soft fabrics, warm tones.';
  } else {
    // Default tips based on vibe
    const vibeTips: Record<RestaurantVibe, string> = {
      fancy: 'Dress sharp — this is a place to show up.',
      trendy: 'Express yourself — trendy but comfortable.',
      casual: 'Keep it real — comfort is key.',
      cozy: 'Warm and inviting — layers work well.',
      outdoor: 'Dress for the weather — practical is stylish.',
      fast: 'No pressure — whatever you\'re wearing works.',
    };
    tip = vibeTips[vibe];
  }

  return { formality, tip };
}
