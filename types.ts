export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  totalSupplied: number;
  totalPaid: number;
}

export interface Vehicle {
  id: string;
  number: string;
  capacity?: string;
  tripsCount: number;
  lastTripDate?: string;
}

export enum PaymentStatus {
  PENDING = 'Pending',
  PARTIAL = 'Partially Paid',
  PAID = 'Paid'
}

export interface Trip {
  id: string;
  date: string;
  vehicleNumber: string;
  driverName: string;
  material: string;
  source: string;
  destination: string;
  quantity: number;
  unit: string;
  rate: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  customerId: string;
  notes?: string;
}

export interface JCBJob {
  id: string;
  date: string;
  site: string;
  operatorName: string;
  hours: number;
  ratePerHour: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  customerId: string;
  notes?: string;
}

export interface Payment {
  id: string;
  date: string;
  amount: number;
  method: string;
  notes?: string;
  tripId?: string;
  jcbId?: string;
  customerId: string;
}

export interface DashboardStats {
  todayTrips: number;
  todayIncome: number;
  pendingPaymentsCount: number;
}

export interface User {
  id: string;
  username: string;
  role: 'admin' | 'operator';
}