import { FoodItem } from './types';

export const MENU_ITEMS: FoodItem[] = [
  { id: '1', name: 'Delicious Burger', price: 15, emoji: '🍔', color: 'bg-orange-200' },
  { id: '2', name: 'Pepperoni Pizza', price: 20, emoji: '🍕', color: 'bg-red-200' },
  { id: '3', name: 'Crunchy Fries', price: 8, emoji: '🍟', color: 'bg-yellow-200' },
  { id: '4', name: 'Hot Dog', price: 10, emoji: '🌭', color: 'bg-orange-300' },
  { id: '5', name: 'Vanilla Ice Cream', price: 5, emoji: '🍦', color: 'bg-blue-200' },
  { id: '6', name: 'Chocolate Donut', price: 6, emoji: '🍩', color: 'bg-pink-200' },
  { id: '7', name: 'Fresh Salad', price: 12, emoji: '🥗', color: 'bg-green-200' },
  { id: '8', name: 'Taco Surprise', price: 14, emoji: '🌮', color: 'bg-yellow-300' },
  { id: '9', name: 'Sweet Cake', price: 9, emoji: '🍰', color: 'bg-pink-100' },
  { id: '10', name: 'Orange Juice', price: 4, emoji: '🧃', color: 'bg-orange-100' },
];

export const BROADCAST_CHANNEL_NAME = 'happy_kitchen_channel';
