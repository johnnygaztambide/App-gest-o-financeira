// ── Icon Library — 1000+ Lucide icons organized by category ──────────────────
// Each group has a label and an array of icon names (matching lucide-react exports)

export interface IconGroup {
  group: string;
  emoji: string;
  icons: string[];
}

export const ICON_GROUPS: IconGroup[] = [
  {
    group: 'Alimentação',
    emoji: '🍔',
    icons: [
      'UtensilsCrossed', 'Utensils', 'ChefHat', 'Coffee', 'Pizza', 'Apple',
      'Beef', 'Fish', 'Salad', 'Soup', 'Sandwich', 'IceCream', 'Cookie',
      'Candy', 'Croissant', 'Cake', 'Wine', 'Beer', 'Milk', 'Egg',
      'Carrot', 'Leaf', 'Grape', 'Cherry', 'Banana', 'Lemon',
    ],
  },
  {
    group: 'Transporte',
    emoji: '🚗',
    icons: [
      'Car', 'Bus', 'Train', 'Plane', 'Ship', 'Bike', 'Truck', 'Tram',
      'Taxi', 'Fuel', 'ParkingSquare', 'MapPin', 'Navigation', 'Route',
      'ArrowUpDown', 'Compass', 'Anchor', 'Sailboat', 'CarFront', 'CarTaxiFront',
      'TrainFront', 'PlaneTakeoff', 'PlaneLanding', 'BusFront', 'TruckIcon',
    ],
  },
  {
    group: 'Casa & Moradia',
    emoji: '🏠',
    icons: [
      'Home', 'Building', 'Building2', 'Warehouse', 'Hotel', 'Tent',
      'Lamp', 'Sofa', 'Bed', 'Bath', 'Refrigerator', 'Tv', 'Wifi',
      'DoorOpen', 'KeyRound', 'Key', 'Lightbulb', 'Plug', 'Wrench',
      'Hammer', 'Paintbrush', 'Ruler', 'Scissors', 'Thermometer', 'Wind',
      'Droplets', 'FlameKindling', 'Flame',
    ],
  },
  {
    group: 'Saúde & Bem-estar',
    emoji: '💊',
    icons: [
      'Heart', 'HeartPulse', 'Activity', 'Stethoscope', 'Pill', 'Syringe',
      'Bandage', 'Cross', 'Hospital', 'Ambulance', 'Brain', 'Eye',
      'Ear', 'Smile', 'Frown', 'Meh', 'Shield', 'ShieldCheck', 'ShieldPlus',
      'Dumbbell', 'Bike', 'PersonStanding', 'Footprints', 'Zap', 'Sun',
      'Moon', 'Leaf', 'Flower', 'Flower2',
    ],
  },
  {
    group: 'Educação',
    emoji: '📚',
    icons: [
      'BookOpen', 'Book', 'BookMarked', 'GraduationCap', 'School',
      'Pencil', 'PenLine', 'Pen', 'NotebookPen', 'Notebook', 'ClipboardList',
      'Library', 'SquareLibrary', 'Microscope', 'FlaskConical', 'Globe',
      'Globe2', 'Calculator', 'Binary', 'Cpu', 'Code', 'Code2',
      'Terminal', 'Database', 'FileText', 'FileCode', 'Presentation',
    ],
  },
  {
    group: 'Trabalho & Negócios',
    emoji: '💼',
    icons: [
      'Briefcase', 'Building', 'BarChart', 'BarChart2', 'BarChart3',
      'LineChart', 'PieChart', 'TrendingUp', 'TrendingDown', 'DollarSign',
      'Euro', 'Landmark', 'CreditCard', 'Wallet', 'Receipt', 'ClipboardCheck',
      'FileSpreadsheet', 'Handshake', 'Users', 'UserCheck', 'Target',
      'Megaphone', 'Mail', 'Phone', 'Video', 'Printer', 'ScanLine',
      'Stamp', 'BadgeCheck', 'Award', 'Trophy',
    ],
  },
  {
    group: 'Finanças',
    emoji: '💰',
    icons: [
      'DollarSign', 'Euro', 'PiggyBank', 'Coins', 'Banknote', 'CreditCard',
      'Wallet', 'ArrowUpCircle', 'ArrowDownCircle', 'TrendingUp', 'TrendingDown',
      'BarChart2', 'LineChart', 'CircleDollarSign', 'Landmark', 'Receipt',
      'HandCoins', 'BadgeDollarSign', 'BadgePercent', 'Percent', 'Calculator',
      'Scale', 'ChartNoAxesCombined', 'ChartPie', 'ChartArea',
    ],
  },
  {
    group: 'Lazer & Entretenimento',
    emoji: '🎮',
    icons: [
      'Gamepad', 'Gamepad2', 'Tv', 'Music', 'Music2', 'Headphones',
      'Film', 'Clapperboard', 'Camera', 'Image', 'Palette', 'Brush',
      'Drama', 'Laugh', 'PartyPopper', 'Sparkles', 'Star', 'Stars',
      'Ticket', 'Popcorn', 'Disc', 'Disc3', 'Radio', 'Podcast',
      'Guitar', 'Piano', 'Drum', 'Mic', 'Mic2', 'Speaker',
    ],
  },
  {
    group: 'Compras & Moda',
    emoji: '🛍️',
    icons: [
      'ShoppingBag', 'ShoppingCart', 'ShoppingBasket', 'Package', 'PackageOpen',
      'Shirt', 'Footprints', 'Watch', 'Glasses', 'Gem', 'Crown',
      'Diamond', 'Tag', 'Tags', 'Barcode', 'QrCode', 'Store',
      'Gift', 'GiftIcon', 'Box', 'Archive', 'Boxes',
      'Scissors', 'Backpack', 'Luggage',
    ],
  },
  {
    group: 'Família & Social',
    emoji: '👨‍👩‍👧',
    icons: [
      'Users', 'User', 'UserRound', 'Users2', 'Baby', 'PersonStanding',
      'Heart', 'HeartHandshake', 'Handshake', 'Hug', 'Home', 'Cake',
      'PartyPopper', 'Gift', 'Smile', 'SmilePlus', 'UserPlus', 'UserMinus',
      'UserCheck', 'Crown', 'Star', 'Sun', 'Flower2', 'TreePine',
      'Tent', 'Campfire',
    ],
  },
  {
    group: 'Animais & Pets',
    emoji: '🐾',
    icons: [
      'PawPrint', 'Dog', 'Cat', 'Bird', 'Fish', 'Bug', 'Squirrel',
      'Rabbit', 'Turtle', 'Snail', 'Shell', 'Bone', 'TreePine', 'Leaf',
      'Flower', 'Flower2', 'Sun', 'Droplets', 'Heart', 'HeartHandshake',
    ],
  },
  {
    group: 'Viagem & Turismo',
    emoji: '✈️',
    icons: [
      'Plane', 'PlaneTakeoff', 'PlaneLanding', 'Globe', 'Globe2', 'Map',
      'MapPin', 'Navigation', 'Compass', 'Mountain', 'Tent', 'Palmtree',
      'Umbrella', 'Sailboat', 'Ship', 'Camera', 'Image', 'Backpack',
      'Luggage', 'Sunrise', 'Sunset', 'Star', 'Moon', 'Hotel',
      'BedDouble', 'UtensilsCrossed',
    ],
  },
  {
    group: 'Tecnologia',
    emoji: '💻',
    icons: [
      'Laptop', 'Monitor', 'Smartphone', 'Tablet', 'Tv', 'Keyboard',
      'Mouse', 'Printer', 'ScanLine', 'Camera', 'Headphones', 'Speaker',
      'Wifi', 'Bluetooth', 'Usb', 'HardDrive', 'Server', 'Database',
      'Cpu', 'CircuitBoard', 'Microchip', 'Code', 'Code2', 'Terminal',
      'Binary', 'Bug', 'Braces', 'Cloud', 'CloudUpload', 'CloudDownload',
    ],
  },
  {
    group: 'Assinaturas & Serviços',
    emoji: '📱',
    icons: [
      'Smartphone', 'Tv', 'Music', 'Film', 'Book', 'Globe', 'Cloud',
      'Wifi', 'Zap', 'Bolt', 'Shield', 'Lock', 'Key', 'Bell', 'BellRing',
      'Mail', 'MessageSquare', 'Video', 'Phone', 'PhoneCall', 'Headphones',
      'Radio', 'Podcast', 'Rss', 'RefreshCcw', 'RotateCcw', 'Repeat',
      'CalendarCheck', 'Clock', 'Timer',
    ],
  },
  {
    group: 'Investimentos',
    emoji: '📈',
    icons: [
      'TrendingUp', 'TrendingDown', 'BarChart', 'BarChart2', 'BarChart3',
      'LineChart', 'PieChart', 'ChartArea', 'ChartBar', 'ChartLine',
      'ChartPie', 'ChartScatter', 'ChartNoAxesCombined', 'Landmark',
      'Building', 'DollarSign', 'Coins', 'PiggyBank', 'Banknote',
      'CreditCard', 'Wallet', 'BadgePercent', 'Percent', 'Scale',
      'Diamond', 'Gem', 'Trophy', 'Award', 'Target',
    ],
  },
  {
    group: 'Esportes & Fitness',
    emoji: '⚽',
    icons: [
      'Dumbbell', 'Bike', 'PersonStanding', 'Footprints', 'Activity',
      'HeartPulse', 'Zap', 'Timer', 'Stopwatch', 'Medal', 'Trophy',
      'Award', 'Target', 'Crosshair', 'Wind', 'Flame', 'Mountain',
      'TreePine', 'Waves', 'Sailboat', 'Snowflake', 'Sun', 'Moon',
      'Star', 'Sparkles',
    ],
  },
  {
    group: 'Natureza & Ambiente',
    emoji: '🌿',
    icons: [
      'Leaf', 'Flower', 'Flower2', 'TreePine', 'Tree', 'Sprout', 'Seedling',
      'Sun', 'Moon', 'Star', 'Stars', 'Cloud', 'CloudRain', 'CloudSnow',
      'CloudLightning', 'Wind', 'Waves', 'Droplets', 'Snowflake', 'Rainbow',
      'Sunrise', 'Sunset', 'Mountain', 'Tent', 'Campfire', 'Bug',
      'Shell', 'Snail', 'Turtle',
    ],
  },
  {
    group: 'Religião & Espiritual',
    emoji: '🙏',
    icons: [
      'Church', 'Cross', 'Star', 'Heart', 'Sun', 'Moon', 'Sparkles',
      'Flame', 'Candle', 'BookOpen', 'ScrollText', 'HandHeart', 'Smile',
      'Peace', 'Infinity', 'Flower', 'Leaf', 'Rainbow', 'Globe',
    ],
  },
  {
    group: 'Impostos & Governo',
    emoji: '🏛️',
    icons: [
      'Landmark', 'Building', 'Building2', 'Scale', 'Gavel', 'ScrollText',
      'FileText', 'ClipboardList', 'Receipt', 'Stamp', 'BadgeCheck',
      'Shield', 'ShieldCheck', 'Lock', 'Key', 'Users', 'Flag',
      'Globe', 'Globe2', 'MapPin', 'BarChart', 'DollarSign', 'Coins',
    ],
  },
  {
    group: 'Doações & Caridade',
    emoji: '❤️',
    icons: [
      'Heart', 'HeartHandshake', 'HandHeart', 'Handshake', 'Gift',
      'GiftIcon', 'HandCoins', 'Coins', 'DollarSign', 'Users', 'Users2',
      'UserPlus', 'Baby', 'Home', 'Shield', 'Star', 'Sparkles',
      'Sun', 'Smile', 'SmilePlus', 'Hug',
    ],
  },
  {
    group: 'Geral & Outros',
    emoji: '📦',
    icons: [
      'Package', 'Box', 'Archive', 'Boxes', 'MoreHorizontal', 'MoreVertical',
      'Settings', 'Settings2', 'Sliders', 'SlidersHorizontal', 'Layers',
      'Grid', 'Grid2X2', 'Grid3X3', 'LayoutGrid', 'List', 'ListChecks',
      'CheckCircle', 'Circle', 'Square', 'Triangle', 'Hexagon', 'Octagon',
      'Diamond', 'Star', 'Bookmark', 'Flag', 'Pin', 'Hash', 'AtSign',
      'Zap', 'Bolt', 'Sparkles', 'Flame', 'Rocket', 'Globe',
    ],
  },
];

// Flat list of ALL icon names for search
export const ALL_ICONS: string[] = [...new Set(ICON_GROUPS.flatMap(g => g.icons))];
