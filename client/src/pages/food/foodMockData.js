// client/src/pages/food/foodMockData.js
// Dummy data for FoodDashboard.jsx. It mirrors docs/research/FOOD_MOCK_DATA.json.
// On Day 7 the dashboard will switch to the real workspace API instead.

export const tenant = {
  companyName: 'Swiggy Demo Kitchens',
  subdomain: 'swiggy',
};

export const outlets = [
  { id: 'OUT01', name: 'Anna Nagar Outlet', city: 'Chennai' },
  { id: 'OUT02', name: 'T Nagar Outlet', city: 'Chennai' },
];

export const orders = [
  {
    id: 'O1001',
    outletId: 'OUT01',
    type: 'dine-in',
    status: 'completed',
    items: [
      { menuItemId: 'M001', name: 'Margherita Pizza', quantity: 1, price: 249 },
      { menuItemId: 'M007', name: 'Cold Coffee', quantity: 2, price: 119 },
    ],
    total: 487,
    createdAt: '2026-12-11T12:15:00+05:30',
  },
  {
    id: 'O1002',
    outletId: 'OUT01',
    type: 'delivery',
    status: 'completed',
    items: [
      { menuItemId: 'M002', name: 'Chicken Biryani', quantity: 2, price: 299 },
      { menuItemId: 'M008', name: 'Gulab Jamun', quantity: 1, price: 79 },
    ],
    total: 677,
    deliveryMinutes: 28,
    createdAt: '2026-12-11T12:40:00+05:30',
  },
  {
    id: 'O1003',
    outletId: 'OUT02',
    type: 'takeaway',
    status: 'preparing',
    items: [
      { menuItemId: 'M004', name: 'Veg Burger', quantity: 2, price: 129 },
      { menuItemId: 'M005', name: 'Chicken Burger', quantity: 1, price: 169 },
    ],
    total: 427,
    createdAt: '2026-12-11T13:05:00+05:30',
  },
  {
    id: 'O1004',
    outletId: 'OUT02',
    type: 'delivery',
    status: 'new',
    items: [
      { menuItemId: 'M003', name: 'Paneer Butter Masala', quantity: 2, price: 229 },
      { menuItemId: 'M006', name: 'Masala Dosa', quantity: 1, price: 99 },
    ],
    total: 557,
    createdAt: '2026-12-11T13:20:00+05:30',
  },
  {
    id: 'O1005',
    outletId: 'OUT01',
    type: 'dine-in',
    status: 'completed',
    items: [
      { menuItemId: 'M002', name: 'Chicken Biryani', quantity: 1, price: 299 },
      { menuItemId: 'M007', name: 'Cold Coffee', quantity: 1, price: 119 },
    ],
    total: 418,
    createdAt: '2026-12-11T13:30:00+05:30',
  },
];

export const inventoryItems = [
  { id: 'I001', name: 'Wheat Flour', unit: 'kg', quantity: 25, minLevel: 10, status: 'ok' },
  { id: 'I002', name: 'Mozzarella Cheese', unit: 'kg', quantity: 3, minLevel: 5, status: 'low' },
  { id: 'I003', name: 'Chicken', unit: 'kg', quantity: 18, minLevel: 10, status: 'ok' },
  { id: 'I004', name: 'Basmati Rice', unit: 'kg', quantity: 30, minLevel: 15, status: 'ok' },
  { id: 'I005', name: 'Tomato Puree', unit: 'litre', quantity: 12, minLevel: 5, status: 'ok' },
  { id: 'I006', name: 'Paneer', unit: 'kg', quantity: 2, minLevel: 4, status: 'low' },
  { id: 'I007', name: 'Coffee Powder', unit: 'kg', quantity: 0, minLevel: 1, status: 'out' },
  { id: 'I008', name: 'Burger Buns', unit: 'pieces', quantity: 90, minLevel: 40, status: 'ok' },
];

export const salesLast7Days = [
  { day: 'Fri', sales: 18400 },
  { day: 'Sat', sales: 22150 },
  { day: 'Sun', sales: 24900 },
  { day: 'Mon', sales: 15200 },
  { day: 'Tue', sales: 16800 },
  { day: 'Wed', sales: 17650 },
  { day: 'Thu', sales: 19300 },
];

export const deliverySLA = {
  targetMinutes: 35,
  averageMinutes: 31,
  onTimePercent: 92,
  delayedOrders: 2,
  onTimeLast7Days: [
    { day: 'Fri', onTimePercent: 90 },
    { day: 'Sat', onTimePercent: 88 },
    { day: 'Sun', onTimePercent: 85 },
    { day: 'Mon', onTimePercent: 94 },
    { day: 'Tue', onTimePercent: 95 },
    { day: 'Wed', onTimePercent: 93 },
    { day: 'Thu', onTimePercent: 92 },
  ],
};