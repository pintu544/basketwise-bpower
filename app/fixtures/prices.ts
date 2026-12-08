export const snapshotTime = "2026-12-08T09:30:00.000Z";

export const comparisonFixtures = [
  { id: "milk", name: "Amul Milk", pack: "500 ml", category: "Dairy", mrp: 36, blinkit: 34, zepto: 32 },
  { id: "salt", name: "Tata Salt", pack: "1 kg", category: "Pantry", mrp: 30, blinkit: 28, zepto: 26 },
  { id: "atta", name: "Aashirvaad Atta", pack: "5 kg", category: "Pantry", mrp: 310, blinkit: 265, zepto: 259 },
  { id: "oil", name: "Fortune Oil", pack: "1 L", category: "Pantry", mrp: 175, blinkit: 145, zepto: 149 },
  { id: "maggi", name: "Maggi Noodles", pack: "70 g", category: "Snacks", mrp: 16, blinkit: 14, zepto: 15 },
  { id: "curd", name: "Amul Masti Dahi", pack: "400 g", category: "Dairy", mrp: 52, blinkit: 46, zepto: 48, unavailable: "blinkit" },
  { id: "oats", name: "Quaker Oats", pack: "1 kg", category: "Pantry", mrp: 215, blinkit: 179, zepto: 189, unavailable: "zepto" },
  { id: "biscuits", name: "Britannia Good Day", pack: "200 g", category: "Snacks", mrp: 45, blinkit: 42, zepto: 39 }
] as const;
