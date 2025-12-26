export interface FoodItem {
  id: string;
  name: string;
  price: number;
  emoji: string;
  color: string; // Tailwind color class for background
}

export interface OrderItem extends FoodItem {
  served: boolean;
}

export interface Order {
  items: OrderItem[];
  totalPrice: number;
  customerName: string;
}

// Game Phases
// 1. SELECTING: Customer is choosing food. Restaurant is waiting.
// 2. COOKING: Customer placed order. Restaurant sees order and clicks to serve.
// 3. EATING: All food served. Customer is eating.
// 4. BILL_REQUESTED: Customer finished eating.
// 5. BILL_SENT: Restaurant sent the bill amount.
// 6. PAID: Customer paid. Restaurant sees success.
export type GamePhase = 
  | 'SELECTING' 
  | 'COOKING' 
  | 'EATING' 
  | 'BILL_REQUESTED' 
  | 'BILL_SENT' 
  | 'PAID';

// Communication Messages
export type BroadcastMessage = 
  | { type: 'NEW_ORDER'; payload: Order }
  | { type: 'ITEM_SERVED'; payload: { itemId: string } }
  | { type: 'FINISHED_EATING' }
  | { type: 'SEND_BILL'; payload: { amount: number } }
  | { type: 'PAYMENT_SUCCESS' }
  | { type: 'RESET_GAME' }
  | { type: 'UPDATE_MENU'; payload: { menuItems: FoodItem[] } };
