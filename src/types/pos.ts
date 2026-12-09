export type UserRole = 'waiter' | 'kitchen' | 'counter' | 'admin';

export interface StaffSession {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  loggedInAt: string;
  mode: 'supabase' | 'demo';
}

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'done'
  | 'served'
  | 'paid'
  | 'cancelled';

export type ItemVariant = 'Regular' | 'Half' | 'Full';
export type PaymentMethod = 'cash' | 'upi' | 'card';

export interface MenuItem {
  id: string;
  categoryId: string;
  categoryEn: string;
  categoryMr: string;
  nameEn: string;
  nameMr: string;
  price?: number;
  halfPrice?: number;
  fullPrice?: number;
  isMrp?: boolean;
  isSpicy?: boolean;
  isChefSpecial?: boolean;
}

export interface MenuCategory {
  id: string;
  sectionEn: string;
  sectionMr: string;
  titleEn: string;
  titleMr: string;
}

export interface RestaurantTable {
  id: number;
  tableNumber: number;
  label: string;
  labelMr: string;
  capacity: number;
  section?: 'A' | 'B' | 'C' | 'D' | 'PARCEL';
  gridRow?: number;
  gridCol?: number;
  status: 'available' | 'occupied' | 'billing';
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  nameEn: string;
  nameMr: string;
  category: string;
  variant: ItemVariant;
  unitPrice: number;
  isMrp: boolean;
  quantity: number;
  notes: string;
  createdAt: string;
}

export interface Order {
  id: string;
  kotNumber: number;
  tableId: number;
  tableLabel: string;
  waiterName: string;
  status: OrderStatus;
  notes: string;
  billId: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface BillSnapshotItem {
  menuItemId: string;
  nameEn: string;
  nameMr: string;
  variant: ItemVariant;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isMrp: boolean;
}

export interface Bill {
  id: string;
  billNumber: string;
  tableId: number;
  tableLabel: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid';
  cashierName: string;
  itemsSnapshot: BillSnapshotItem[];
  createdAt: string;
}

export interface CartDraftItem {
  key: string;
  menuItemId: string;
  nameEn: string;
  nameMr: string;
  category: string;
  variant: ItemVariant;
  unitPrice: number;
  isMrp: boolean;
  quantity: number;
  notes: string;
}

export interface StockItem {
  id: string;
  name: string;
  nameMr: string;
  category: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  unitCost: number;
  updatedAt: string;
}

export type ExpenseCategory =
  | 'Vegetables & Fruits'
  | 'Dairy & Paneer'
  | 'Groceries & Spices'
  | 'Gas & Fuel'
  | 'Staff Salary'
  | 'Rent & Utilities'
  | 'Maintenance'
  | 'Other';

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  notes: string;
  recordedBy: string;
  createdAt: string;
}

export interface StaffAccount {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  hasPin: boolean;
  isActive: boolean;
}
