import type { OccasionKind } from '../lib/dates';
import type { Relation, Vibe } from '../types';

export const INTERESTS: Record<string, string> = {
  fragrance: '🌸 Fragrance', flowers: '💐 Flowers', jewelry: '💎 Jewelry', fashion: '👗 Fashion', beauty: '💄 Beauty',
  wellness: '🧖 Wellness', books: '📚 Books', writing: '✍️ Writing', stationery: '🖋️ Stationery', art: '🎨 Art',
  crafts: '🧶 Crafts', photography: '📷 Photography', music: '🎶 Music', movies: '🍿 Movies', gaming: '🎮 Gaming',
  tech: '🎧 Tech', fitness: '🏋️ Fitness', sports: '⚽ Sports', cricket: '🏏 Cricket', football: '🥅 Football',
  outdoors: '🥾 Outdoors', travel: '✈️ Travel', cooking: '🍳 Cooking', baking: '🧁 Baking', coffee: '☕ Coffee',
  tea: '🫖 Tea', sweets: '🍬 Sweets', chocolate: '🍫 Chocolate', food: '🍽️ Food', plants: '🪴 Plants',
  home: '🛋️ Home', cute: '🧸 Cute things', watches: '⌚ Watches', cars: '🚗 Cars', pets: '🐾 Pets',
  spirituality: '🕌 Spirituality', learning: '🎓 Learning', business: '💼 Business', history: '🏛️ History',
};

export const VIBES: Record<Vibe, string> = {
  romantic: 'Romantic', playful: 'Playful', elegant: 'Elegant', sentimental: 'Sentimental', practical: 'Practical',
  adventurous: 'Adventurous', cozy: 'Cozy', luxurious: 'Luxurious', creative: 'Creative', minimalist: 'Minimalist',
  traditional: 'Traditional',
};

export type Category =
  | 'jewelry' | 'fragrance' | 'flowers' | 'keepsake' | 'experience' | 'tech' | 'books'
  | 'home' | 'food' | 'fashion' | 'wellness' | 'hobby' | 'kids' | 'giving';

export interface Concept {
  id: string;
  emoji: string;
  name: string;
  blurb: string;
  cat: Category;
  interests: string[];
  vibes: Vibe[];
  relations: Relation[];
  /** Typical price range in USD — an estimate, never a live price. */
  usd: [number, number];
  personal?: boolean;
  experience?: boolean;
  /** Days usually needed to make/deliver. */
  lead?: number;
  occasions?: OccasionKind[];
  keywords?: string[];
  /** Search phrase for shops. */
  q?: string;
  /** Bought locally (append the recipient's city to searches). */
  local?: boolean;
}

const ALL: Relation[] = ['partner', 'mother', 'father', 'sibling', 'child', 'grandparent', 'relative', 'friend', 'colleague', 'boss', 'client'];
const CLOSE: Relation[] = ['partner', 'mother', 'father', 'sibling', 'child', 'grandparent', 'relative', 'friend'];
const FAMILY: Relation[] = ['partner', 'mother', 'father', 'sibling', 'child', 'grandparent', 'relative'];
const PEERS: Relation[] = ['partner', 'sibling', 'child', 'friend'];
const ELDERS: Relation[] = ['mother', 'father', 'grandparent'];
const WORK: Relation[] = ['colleague', 'boss', 'client'];

type Opts = Partial<Pick<Concept, 'personal' | 'experience' | 'lead' | 'occasions' | 'keywords' | 'q' | 'local'>>;
const c = (
  id: string, emoji: string, name: string, blurb: string, cat: Category,
  interests: string[], vibes: Vibe[], relations: Relation[], usd: [number, number], o: Opts = {},
): Concept => ({ id, emoji, name, blurb, cat, interests, vibes, relations, usd, ...o });

export const CATALOGUE: Concept[] = [
  // Jewelry & watches
  c('name-pendant', '🔤', 'Name or initial pendant', 'A delicate necklace with their name, initial or a date that matters.', 'jewelry', ['jewelry', 'fashion'], ['elegant', 'sentimental', 'romantic'], CLOSE, [25, 120], { personal: true, lead: 7, q: 'personalized name necklace', keywords: ['necklace', 'pendant', 'chain'] }),
  c('birthstone-ring', '💍', 'Birthstone ring', 'Their birth month’s stone, set simply. Personal without saying a word.', 'jewelry', ['jewelry'], ['elegant', 'sentimental'], ['partner', 'mother', 'sibling', 'child'], [40, 250], { keywords: ['ring'] }),
  c('gold-studs', '✨', 'Fine gold studs', 'Everyday-elegant earrings they’ll reach for constantly.', 'jewelry', ['jewelry', 'fashion'], ['elegant', 'luxurious', 'minimalist'], ['partner', 'mother', 'sibling', 'grandparent', 'relative'], [60, 400], { q: 'gold stud earrings', keywords: ['earrings', 'gold'] }),
  c('charm-bracelet', '🧿', 'Charm bracelet with meaningful charms', 'Each charm tells a piece of your story together.', 'jewelry', ['jewelry', 'cute'], ['sentimental', 'playful'], PEERS, [30, 150], { personal: true, keywords: ['bracelet', 'charm'] }),
  c('cufflinks', '🤵', 'Engraved cufflinks', 'Polished, personal and made for big days.', 'jewelry', ['fashion', 'watches', 'business'], ['elegant', 'traditional'], ['partner', 'father', 'sibling', 'boss'], [25, 120], { personal: true, lead: 5, occasions: ['fathers-day'] }),
  c('watch', '⌚', 'Classic wristwatch', 'A timeless piece that marks every day you’re in their life.', 'jewelry', ['watches', 'fashion'], ['elegant', 'luxurious', 'practical'], FAMILY, [80, 600], { keywords: ['watch'] }),

  // Fragrance
  c('signature-perfume', '🌸', 'A signature perfume', 'A fragrance chosen for their personality — elegant, unforgettable.', 'fragrance', ['fragrance', 'beauty'], ['elegant', 'luxurious', 'romantic'], CLOSE, [40, 250], { q: 'perfume gift', keywords: ['perfume', 'fragrance', 'scent', 'cologne'] }),
  c('attar-set', '🕌', 'Attar & oud gift set', 'Rich, traditional fragrances in a beautiful box.', 'fragrance', ['fragrance', 'spirituality'], ['traditional', 'elegant', 'luxurious'], ALL, [20, 150], { occasions: ['eid-fitr', 'eid-adha'], q: 'attar oud gift set', keywords: ['attar', 'oud', 'ittar'] }),
  c('discovery-set', '🧪', 'Fragrance discovery set', 'A dozen tiny bottles to find their new favourite.', 'fragrance', ['fragrance', 'beauty'], ['playful', 'creative'], PEERS, [25, 80], { keywords: ['perfume', 'samples'] }),
  c('candle-trio', '🕯️', 'Luxury scented candle trio', 'Instant calm and a home that smells like a boutique hotel.', 'home', ['home', 'fragrance', 'wellness'], ['cozy', 'elegant'], ALL, [25, 90], { keywords: ['candle', 'candles'] }),

  // Flowers
  c('bouquet', '💐', 'Seasonal bouquet, hand-delivered', 'Fresh flowers at the door — simple, warm, never wrong.', 'flowers', ['flowers'], ['romantic', 'elegant', 'sentimental'], ALL, [20, 90], { lead: 1, local: true, q: 'flower delivery', keywords: ['flowers', 'bouquet', 'roses'] }),
  c('preserved-roses', '🌹', 'Preserved roses in a glass dome', 'Roses that last a year or more — a quiet, lasting “I love you”.', 'flowers', ['flowers', 'home'], ['romantic', 'elegant', 'luxurious'], ['partner', 'mother'], [35, 150], { keywords: ['roses', 'rose'] }),
  c('flower-subscription', '🌷', 'Monthly flower subscription', 'A fresh bouquet every month, so the gesture keeps going.', 'flowers', ['flowers', 'home'], ['romantic', 'cozy', 'luxurious'], ['partner', 'mother', 'grandparent'], [60, 250], { local: true, q: 'flower subscription' }),
  c('flowers-chocolates', '💝', 'Flowers + fine chocolates', 'The classic pairing, done beautifully.', 'flowers', ['flowers', 'chocolate'], ['romantic', 'sentimental'], CLOSE, [30, 110], { lead: 1, local: true, q: 'flowers and chocolates delivery', occasions: ['valentines', 'mothers-day', 'birthday'] }),
  c('orchid', '🪴', 'Potted orchid', 'Elegant, long-lived and low-effort to care for.', 'flowers', ['plants', 'flowers', 'home'], ['elegant', 'minimalist'], ALL, [20, 70], { local: true, keywords: ['orchid', 'plant'] }),

  // Keepsakes & personalised
  c('memory-box', '📦', 'A memory box of your moments', 'Photos, notes and little mementos — your story in a box.', 'keepsake', ['photography', 'crafts'], ['sentimental', 'romantic', 'creative'], CLOSE, [25, 90], { personal: true, lead: 7, q: 'personalized memory box' }),
  c('custom-portrait', '🎨', 'Custom illustrated portrait', 'An artist draws them (or the two of you) in a style they’ll love.', 'keepsake', ['art'], ['sentimental', 'creative', 'playful'], CLOSE, [30, 150], { personal: true, lead: 10, q: 'custom illustrated portrait', keywords: ['portrait', 'painting', 'drawing'] }),
  c('photo-book', '📖', 'Printed photo book', 'Your best moments, beautifully printed and bound.', 'keepsake', ['photography'], ['sentimental', 'traditional'], CLOSE, [25, 80], { personal: true, lead: 7, keywords: ['photos', 'album'] }),
  c('star-map', '🌌', 'Star map of a special night', 'The sky exactly as it was on the night you met, or wed.', 'keepsake', ['art', 'home'], ['sentimental', 'romantic'], ['partner'], [25, 80], { personal: true, lead: 5, occasions: ['anniversary', 'valentines'], q: 'custom star map print' }),
  c('open-when-letters', '💌', '“Open when…” letters', 'Handwritten letters for the moments they need you most.', 'keepsake', ['writing'], ['sentimental', 'romantic'], ['partner', 'friend', 'sibling', 'mother'], [5, 30], { personal: true, lead: 3, keywords: ['letter', 'letters'] }),
  c('engraved-pen', '🖋️', 'Engraved fountain pen', 'A pen worth signing big things with.', 'keepsake', ['stationery', 'writing', 'business'], ['elegant', 'traditional', 'practical'], ALL, [30, 200], { personal: true, lead: 5, keywords: ['pen'] }),
  c('soundwave-print', '🎙️', 'Sound-wave print of a voice note', 'A voice message — “I love you”, a laugh — turned into art.', 'keepsake', ['music', 'art'], ['sentimental', 'romantic', 'creative'], ['partner', 'mother', 'father', 'child'], [25, 70], { personal: true, lead: 5, q: 'custom soundwave art print' }),
  c('family-tree', '🌳', 'Framed family-tree art', 'Generations on one page — a piece for the living room wall.', 'keepsake', ['home', 'history'], ['sentimental', 'traditional'], ELDERS, [30, 120], { personal: true, lead: 10, q: 'custom family tree frame' }),
  c('recipe-book', '🍲', 'Family recipe book', 'Collect the family’s treasured recipes into one keepsake.', 'keepsake', ['cooking', 'baking'], ['sentimental', 'traditional'], ['mother', 'grandparent', 'sibling', 'child'], [20, 60], { personal: true, lead: 10, keywords: ['recipe', 'recipes'] }),
  c('calligraphy', '🖼️', 'Custom calligraphy art', 'Their name or a meaningful verse, hand-lettered and framed.', 'keepsake', ['art', 'spirituality', 'home'], ['traditional', 'elegant'], ALL, [25, 150], { personal: true, lead: 7, occasions: ['eid-fitr', 'eid-adha'], q: 'custom calligraphy frame', keywords: ['calligraphy', 'frame'] }),
  c('photo-puzzle', '🧩', 'Custom photo puzzle', 'A favourite photo, made into a puzzle to piece together.', 'keepsake', ['crafts', 'photography'], ['playful', 'sentimental'], CLOSE, [20, 60], { personal: true, lead: 5 }),

  // Experiences
  c('spa-day', '🧖', 'Spa or massage day', 'A few hours where nobody needs anything from them.', 'experience', ['wellness', 'beauty'], ['luxurious', 'cozy'], CLOSE, [50, 250], { experience: true, local: true, q: 'spa day voucher', keywords: ['spa', 'massage', 'relax'] }),
  c('special-dinner', '🍽️', 'Dinner somewhere special', 'A table booked at the place they’ve been meaning to try.', 'experience', ['food'], ['romantic', 'luxurious'], ['partner', 'mother', 'father', 'friend', 'sibling'], [40, 200], { experience: true, local: true, q: 'fine dining restaurant', keywords: ['restaurant', 'dinner'] }),
  c('cooking-class', '👩‍🍳', 'Cooking or baking class', 'Learn a new cuisine — ideally together.', 'experience', ['cooking', 'baking', 'learning'], ['creative', 'adventurous', 'playful'], ['partner', 'sibling', 'friend', 'mother', 'child'], [30, 120], { experience: true, local: true }),
  c('pottery-class', '🏺', 'Pottery or painting workshop', 'Hands in clay, phones away, something made together.', 'experience', ['art', 'crafts'], ['creative', 'playful'], PEERS, [30, 100], { experience: true, local: true, keywords: ['pottery', 'painting', 'workshop'] }),
  c('getaway', '🏔️', 'A weekend getaway', 'Two days away from everything — mountains, sea or a city.', 'experience', ['travel', 'outdoors'], ['adventurous', 'romantic', 'luxurious'], ['partner', 'mother', 'father'], [150, 800], { experience: true, lead: 7, keywords: ['trip', 'travel', 'holiday', 'vacation'] }),
  c('concert', '🎟️', 'Concert or show tickets', 'A night out with the music or show they love.', 'experience', ['music', 'movies'], ['playful', 'adventurous'], PEERS, [40, 250], { experience: true, keywords: ['concert', 'show', 'tickets'] }),
  c('match-tickets', '🏟️', 'Match-day tickets', 'Seats at the game — the whole day planned around it.', 'experience', ['cricket', 'football', 'sports'], ['adventurous', 'playful'], ['partner', 'father', 'sibling', 'child', 'friend', 'colleague'], [25, 200], { experience: true, keywords: ['match', 'game', 'tickets'] }),
  c('photoshoot', '📸', 'Professional photoshoot', 'Beautiful photos of them (or the family) they’ll keep forever.', 'experience', ['photography', 'fashion'], ['playful', 'sentimental'], ['partner', 'mother', 'friend', 'sibling'], [60, 250], { experience: true, lead: 5, local: true }),
  c('picnic', '🧺', 'Surprise picnic', 'A planned afternoon outdoors with their favourite food.', 'experience', ['outdoors', 'food'], ['romantic', 'cozy', 'playful'], ['partner', 'friend', 'child'], [20, 80], { experience: true, keywords: ['picnic'] }),
  c('music-lessons', '🎸', 'Music lessons', 'The instrument they’ve always wanted to learn.', 'experience', ['music', 'learning'], ['creative', 'adventurous'], PEERS, [50, 250], { experience: true, local: true, keywords: ['guitar', 'piano', 'lessons'] }),
  c('online-course', '🎓', 'A masterclass or online course', 'Learn from the best at something they care about.', 'experience', ['learning', 'business', 'art', 'cooking'], ['practical', 'creative'], ALL, [30, 200], { experience: true, lead: 0, keywords: ['course', 'class', 'learn'] }),

  // Tech
  c('earbuds', '🎧', 'Wireless earbuds', 'Their music and calls, without the tangle.', 'tech', ['tech', 'music', 'fitness'], ['practical', 'minimalist'], CLOSE, [40, 250], { keywords: ['earbuds', 'headphones', 'airpods'] }),
  c('smartwatch', '⌚', 'Smartwatch or fitness tracker', 'Steps, sleep, heart rate — a nudge to look after themselves.', 'tech', ['tech', 'fitness', 'watches'], ['practical', 'adventurous'], CLOSE, [50, 400], { keywords: ['smartwatch', 'fitbit', 'tracker'] }),
  c('e-reader', '📱', 'An e-reader', 'A whole library in their bag, easy on the eyes.', 'tech', ['books', 'tech'], ['practical', 'minimalist', 'cozy'], CLOSE, [100, 250], { q: 'kindle e-reader', keywords: ['kindle', 'ereader'] }),
  c('instant-camera', '📷', 'Instant camera + film', 'Moments printed on the spot — fun at every gathering.', 'tech', ['photography'], ['playful', 'creative', 'sentimental'], PEERS, [60, 150], { q: 'instax instant camera', keywords: ['camera', 'polaroid', 'instax'] }),
  c('speaker', '🔊', 'Portable speaker', 'Music wherever they are — kitchen, garden, road trip.', 'tech', ['music', 'tech', 'outdoors'], ['playful', 'practical'], ALL, [30, 200], { keywords: ['speaker'] }),
  c('digital-frame', '🖼️', 'Digital photo frame, preloaded', 'Fill it with family photos before you give it.', 'tech', ['tech', 'photography'], ['sentimental', 'practical'], ELDERS, [50, 150], { personal: true, lead: 3, keywords: ['frame', 'photos'] }),
  c('charging-station', '🔋', 'Wireless charging station', 'Phone, watch and earbuds, charged in one tidy spot.', 'tech', ['tech'], ['practical', 'minimalist'], ALL, [20, 80], { keywords: ['charger', 'charging'] }),
  c('game', '🎮', 'A game or console accessory', 'The title they keep talking about, or a pro controller.', 'tech', ['gaming', 'tech'], ['playful'], PEERS, [20, 150], { keywords: ['game', 'playstation', 'xbox', 'nintendo', 'controller'] }),
  c('keyboard', '⌨️', 'Mechanical keyboard', 'A satisfying upgrade for someone at a desk all day.', 'tech', ['tech', 'gaming', 'writing'], ['practical', 'creative'], ['partner', 'sibling', 'friend', 'child', 'colleague'], [50, 200], { keywords: ['keyboard'] }),
  c('record-player', '🎶', 'Record player or a favourite album', 'Slow listening, warm sound, real objects.', 'tech', ['music', 'home'], ['cozy', 'creative', 'sentimental'], PEERS, [30, 200], { keywords: ['vinyl', 'record', 'album'] }),

  // Books & stationery
  c('book-bundle', '📚', 'A curated book bundle', 'Three books picked for exactly what they like to read.', 'books', ['books'], ['cozy', 'creative'], ALL, [20, 80], { keywords: ['book', 'books', 'novel'] }),
  c('book-subscription', '📬', 'Book subscription box', 'A surprise book in the mail, month after month.', 'books', ['books'], ['cozy', 'playful'], CLOSE, [30, 100], { keywords: ['book', 'subscription'] }),
  c('leather-journal', '📓', 'Monogrammed leather journal', 'For ideas, plans and the things they don’t say out loud.', 'books', ['writing', 'stationery'], ['elegant', 'traditional', 'creative'], ALL, [20, 70], { personal: true, lead: 5, keywords: ['journal', 'diary', 'notebook'] }),
  c('prayer-set', '📿', 'Premium Quran & prayer set', 'A beautiful Quran, prayer mat and tasbih in a gift box.', 'books', ['spirituality'], ['traditional', 'sentimental'], FAMILY, [25, 150], { occasions: ['eid-fitr', 'eid-adha'], q: 'quran gift set prayer mat', keywords: ['quran', 'prayer', 'tasbih', 'janamaz'] }),
  c('planner', '🗓️', 'Premium planner set', 'A planner, good pens and a clear head for the year.', 'books', ['stationery', 'business'], ['practical', 'minimalist'], ALL, [20, 60], { occasions: ['new-year'], keywords: ['planner', 'diary'] }),
  c('art-supplies', '🖌️', 'Quality art-supplies kit', 'Paints, brushes and paper good enough to inspire.', 'hobby', ['art', 'crafts'], ['creative'], PEERS, [25, 120], { keywords: ['paint', 'sketch', 'art supplies'] }),

  // Home
  c('knit-throw', '🛋️', 'Cozy knit throw', 'Soft, heavy and made for evenings in.', 'home', ['home'], ['cozy'], ALL, [30, 120], { keywords: ['blanket', 'throw'] }),
  c('tea-set', '🫖', 'Elegant tea set', 'For guests, for chai, for the ritual of it.', 'home', ['tea', 'home'], ['traditional', 'elegant'], ['mother', 'grandparent', 'relative', 'colleague', 'boss', 'client'], [30, 150], { keywords: ['tea set', 'cups', 'teapot'] }),
  c('coffee-kit', '☕', 'Specialty coffee kit', 'A pour-over set and beans from a great roaster.', 'food', ['coffee'], ['practical', 'cozy'], ALL, [30, 150], { keywords: ['coffee'] }),
  c('espresso-machine', '☕', 'Home espresso machine', 'Café-quality coffee every morning, at home.', 'home', ['coffee', 'tech', 'home'], ['luxurious', 'practical'], ['partner', 'mother', 'father', 'sibling'], [150, 600], { keywords: ['coffee machine', 'espresso', 'nespresso'] }),
  c('statement-plant', '🌿', 'Statement indoor plant', 'A big, healthy plant in a beautiful pot.', 'home', ['plants', 'home'], ['minimalist', 'cozy'], ALL, [20, 80], { local: true, keywords: ['plant', 'plants'] }),
  c('herb-garden', '🌱', 'Kitchen herb-garden kit', 'Fresh basil and mint on the windowsill.', 'home', ['plants', 'cooking'], ['practical', 'creative'], ALL, [20, 60], { keywords: ['herbs', 'garden'] }),
  c('silk-set', '😴', 'Silk pillowcase & eye mask', 'Better sleep, better hair, quiet luxury.', 'wellness', ['wellness', 'beauty'], ['luxurious', 'cozy'], ['partner', 'mother', 'sibling', 'friend'], [30, 90], { keywords: ['silk', 'sleep'] }),
  c('diffuser', '🌫️', 'Aroma diffuser + essential oils', 'A calmer room at the press of a button.', 'wellness', ['wellness', 'home', 'fragrance'], ['cozy', 'minimalist'], ALL, [25, 80], { keywords: ['diffuser', 'oils'] }),
  c('artisan-decor', '🏺', 'Handcrafted artisan decor', 'Hand-painted ceramics, blue pottery or carved wood — made by makers.', 'home', ['home', 'art', 'crafts'], ['elegant', 'traditional'], ALL, [25, 150], { q: 'handcrafted decor gift', keywords: ['decor', 'vase', 'pottery'] }),

  // Food
  c('chocolates', '🍫', 'A box of fine chocolates', 'Small, beautiful and very hard to get wrong.', 'food', ['chocolate', 'sweets'], ['romantic', 'playful', 'elegant'], ALL, [15, 80], { lead: 1, keywords: ['chocolate', 'chocolates'] }),
  c('dates-hamper', '🌴', 'Premium dates & dry-fruit hamper', 'Ajwa dates, nuts and dried fruit in an elegant tray.', 'food', ['food', 'sweets'], ['traditional', 'elegant'], ALL, [25, 120], { occasions: ['eid-fitr', 'eid-adha'], q: 'dry fruit gift box', keywords: ['dates', 'dry fruit', 'nuts'] }),
  c('mithai', '🍬', 'Mithai from a favourite sweet shop', 'Their favourite sweets, boxed up for the occasion.', 'food', ['sweets'], ['traditional'], ALL, [10, 50], { lead: 1, local: true, occasions: ['eid-fitr', 'eid-adha', 'diwali'], q: 'mithai box delivery', keywords: ['mithai', 'sweets'] }),
  c('celebration-cake', '🎂', 'Custom celebration cake', 'Their favourite flavour, decorated just for them.', 'food', ['baking', 'sweets'], ['playful', 'sentimental'], ALL, [20, 80], { lead: 2, local: true, occasions: ['birthday', 'anniversary'], q: 'custom cake delivery', keywords: ['cake'] }),
  c('gourmet-hamper', '🧺', 'Gourmet hamper', 'Cheese, crackers, chocolates, teas — a generous spread.', 'food', ['food', 'chocolate', 'tea'], ['luxurious', 'elegant'], ALL, [50, 250], { q: 'gourmet gift hamper', keywords: ['hamper', 'basket'] }),
  c('tea-sampler', '🍵', 'Artisan tea sampler', 'A tasting flight of rare teas from around the world.', 'food', ['tea'], ['cozy', 'minimalist'], ALL, [20, 60], { keywords: ['tea'] }),
  c('spice-collection', '🌶️', 'World spice collection', 'For the cook who’s tried every recipe twice.', 'food', ['cooking', 'food'], ['adventurous', 'creative'], ALL, [20, 70], { keywords: ['spices'] }),
  c('cookie-box', '🍪', 'Artisan cookie box', 'Warm, buttery and shareable — a crowd-pleaser.', 'food', ['baking', 'sweets'], ['playful', 'cozy'], ALL, [15, 50], { lead: 1, local: true, keywords: ['cookies'] }),

  // Fashion & beauty
  c('silk-scarf', '🧣', 'Silk scarf or dupatta', 'Colour and elegance, folded into a small box.', 'fashion', ['fashion'], ['elegant', 'traditional'], ['partner', 'mother', 'grandparent', 'sibling', 'relative'], [30, 200], { keywords: ['scarf', 'dupatta', 'stole'] }),
  c('pashmina', '🧥', 'Pashmina shawl', 'Hand-woven warmth they’ll wear for decades.', 'fashion', ['fashion'], ['traditional', 'elegant', 'cozy', 'luxurious'], FAMILY, [40, 300], { keywords: ['shawl', 'pashmina'] }),
  c('handbag', '👜', 'A beautiful handbag', 'The bag that goes with everything — quality over logos.', 'fashion', ['fashion'], ['luxurious', 'elegant'], ['partner', 'mother', 'sibling'], [60, 500], { keywords: ['bag', 'handbag', 'purse'] }),
  c('wallet', '💼', 'Monogrammed leather wallet', 'Slim, beautifully made, with their initials.', 'fashion', ['fashion', 'business'], ['practical', 'elegant'], ['partner', 'father', 'sibling', 'child', 'friend', 'boss'], [30, 150], { personal: true, lead: 3, keywords: ['wallet'] }),
  c('traditional-outfit', '👗', 'Embroidered traditional outfit', 'A festive outfit, stitched to their taste and size.', 'fashion', ['fashion'], ['traditional', 'elegant'], FAMILY, [50, 300], { lead: 7, occasions: ['eid-fitr', 'eid-adha', 'diwali'], keywords: ['outfit', 'dress', 'suit', 'kurta', 'clothes'] }),
  c('skincare-set', '🧴', 'Skincare ritual set', 'A routine they wouldn’t splurge on for themselves.', 'wellness', ['beauty', 'wellness'], ['luxurious', 'cozy'], ['partner', 'mother', 'sibling', 'friend'], [30, 150], { keywords: ['skincare', 'serum', 'cream'] }),
  c('makeup-kit', '💄', 'Makeup palette or kit', 'From a brand they love, in their shades.', 'fashion', ['beauty'], ['playful', 'creative'], PEERS, [25, 120], { keywords: ['makeup', 'lipstick', 'palette'] }),
  c('sneakers', '👟', 'Statement sneakers', 'Comfortable, stylish and very them.', 'fashion', ['fashion', 'fitness'], ['playful', 'practical'], PEERS, [60, 200], { keywords: ['shoes', 'sneakers', 'trainers'] }),
  c('sunglasses', '🕶️', 'Quality sunglasses', 'A pair that suits their face — and lasts.', 'fashion', ['fashion', 'travel'], ['elegant', 'adventurous'], CLOSE, [40, 250], { keywords: ['sunglasses', 'shades'] }),

  // Wellness & sport
  c('yoga-set', '🧘', 'Yoga mat & accessories', 'A grippy mat, blocks and a strap for a calmer routine.', 'wellness', ['fitness', 'wellness'], ['minimalist', 'practical'], CLOSE, [30, 120], { keywords: ['yoga'] }),
  c('training-gear', '🏋️', 'Training-gear upgrade', 'The kit that makes them want to train.', 'wellness', ['fitness', 'sports'], ['practical'], PEERS.concat('father'), [30, 150], { keywords: ['gym', 'workout'] }),
  c('massage-gun', '💆', 'Massage gun', 'Sore shoulders, solved — a daily-use luxury.', 'wellness', ['fitness', 'wellness', 'tech'], ['practical', 'luxurious'], CLOSE, [50, 200], { keywords: ['massage'] }),
  c('cricket-kit', '🏏', 'Cricket bat or kit', 'A quality bat or gear for the next weekend match.', 'hobby', ['cricket', 'sports'], ['playful'], ['partner', 'father', 'sibling', 'child', 'friend'], [30, 200], { keywords: ['cricket', 'bat'] }),
  c('team-jersey', '🎽', 'Favourite team’s jersey', 'Official kit from the team they live and breathe.', 'hobby', ['football', 'cricket', 'sports'], ['playful'], ['partner', 'father', 'sibling', 'child', 'friend'], [40, 120], { keywords: ['jersey', 'kit', 'shirt'] }),
  c('hiking-gear', '🥾', 'Hiking day-pack & gear', 'Everything they need for the next trail.', 'hobby', ['outdoors', 'travel', 'fitness'], ['adventurous', 'practical'], PEERS, [40, 180], { keywords: ['hiking', 'trek', 'backpack'] }),

  // Playful & cute
  c('plush', '🧸', 'Premium plush toy', 'Ridiculously soft and impossible not to smile at.', 'hobby', ['cute'], ['playful', 'romantic'], PEERS, [15, 60], { keywords: ['teddy', 'plush', 'stuffed', 'squishmallow'] }),
  c('desk-buddies', '🍡', 'Cute desk-buddy bundle', 'Tiny squishies, stickers and stationery to brighten a desk.', 'hobby', ['cute', 'stationery'], ['playful'], PEERS, [15, 50], { keywords: ['squishy', 'stickers', 'cute'] }),
  c('surprise-box', '🎁', 'Surprise box of their favourite things', 'Snacks, small treats and in-jokes, curated by you.', 'keepsake', ['cute', 'sweets'], ['playful', 'sentimental', 'romantic'], PEERS, [30, 120], { personal: true, lead: 3 }),
  c('building-set', '🧱', 'Building set (LEGO-style)', 'Hours of focused, happy building — for any age.', 'hobby', ['crafts', 'gaming'], ['playful', 'creative'], PEERS, [30, 200], { keywords: ['lego', 'building'] }),
  c('movie-night', '🍿', 'Movie-night box', 'Popcorn, snacks, a cozy throw and a film list.', 'hobby', ['movies'], ['cozy', 'playful', 'romantic'], PEERS, [20, 60], { keywords: ['movie', 'film', 'netflix'] }),

  // Kids
  c('science-kit', '🔬', 'Science experiment kit', 'Volcanoes, crystals and slime — learning disguised as play.', 'kids', ['learning'], ['creative', 'playful'], ['child'], [20, 80], { keywords: ['science', 'experiment'] }),
  c('storybook', '📕', 'A personalised storybook', 'A book where they are the hero of the story.', 'kids', ['books'], ['sentimental', 'playful'], ['child'], [25, 60], { personal: true, lead: 7 }),
  c('scooter', '🛴', 'Scooter or bike', 'Freedom on wheels for the weekend.', 'kids', ['outdoors', 'fitness'], ['adventurous', 'playful'], ['child'], [60, 250], { keywords: ['bike', 'cycle', 'scooter'] }),

  // Pets, travel, cars
  c('pet-portrait', '🐾', 'A portrait of their pet', 'Their furry best friend, illustrated and framed.', 'keepsake', ['pets', 'art'], ['sentimental', 'playful'], CLOSE, [30, 120], { personal: true, lead: 10, keywords: ['pet', 'dog', 'cat'] }),
  c('pet-hamper', '🦴', 'Treat hamper for their pet', 'The way to a pet lover’s heart is through their pet.', 'hobby', ['pets'], ['playful', 'cozy'], ALL, [20, 60], { keywords: ['pet', 'dog', 'cat'] }),
  c('travel-kit', '🧳', 'Premium travel kit', 'Packing cubes, a neck pillow and toiletry bag in one.', 'fashion', ['travel'], ['practical'], ALL, [30, 150], { keywords: ['travel', 'luggage'] }),
  c('passport-holder', '🛂', 'Monogrammed passport holder', 'Leather, initialled, ready for the next trip.', 'fashion', ['travel', 'fashion'], ['elegant', 'practical'], ALL, [20, 70], { personal: true, lead: 3 }),
  c('car-kit', '🚗', 'Car detailing kit & accessories', 'Make their car feel brand new again.', 'hobby', ['cars'], ['practical'], ['partner', 'father', 'sibling', 'friend'], [30, 120], { keywords: ['car'] }),

  // Work-appropriate
  c('desk-plant', '🌵', 'Desk plant in an elegant pot', 'A low-maintenance touch of green for the office.', 'home', ['plants'], ['minimalist'], ['colleague', 'boss', 'client', 'friend'], [15, 50], { local: true }),
  c('desk-organiser', '🗂️', 'Executive desk organiser', 'Leather and wood — a tidy, impressive desk.', 'home', ['business', 'stationery'], ['practical', 'elegant', 'minimalist'], WORK.concat('father'), [30, 120]),

  // Giving & big gestures
  c('donation', '🤲', 'A donation in their name', 'Support a cause they care about — with a card to tell them.', 'giving', ['spirituality'], ['sentimental', 'traditional', 'minimalist'], ALL, [10, 500], { experience: true, lead: 0, occasions: ['eid-fitr', 'eid-adha', 'christmas'], keywords: ['charity', 'donate', 'sadqa', 'zakat'] }),
  c('stand-mixer', '🥣', 'Stand mixer', 'The baker’s dream appliance — an heirloom piece.', 'home', ['baking', 'cooking'], ['luxurious', 'practical'], ['partner', 'mother', 'sibling'], [100, 400], { keywords: ['mixer', 'kitchen'] }),
];

export const byId = new Map(CATALOGUE.map((x) => [x.id, x]));
