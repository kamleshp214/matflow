import { 
  Trip, JCBJob, Customer, Payment, Vehicle, DashboardStats, PaymentStatus, User
} from '../types';
import { INITIAL_CUSTOMERS, INITIAL_TRIPS, INITIAL_JCB_JOBS, INITIAL_VEHICLES } from './mockData';

class LocalApiService {
  private getStorage<T>(key: string, initial: T): T {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }

  private setStorage<T>(key: string, data: T) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // --- Auth ---
  async login(username: string, password: string): Promise<User | null> {
    // Simple mock authentication for demo purposes
    if (username === 'admin' && password === 'admin') {
      return { id: '1', username: 'admin', role: 'admin' };
    }
    if (username === 'operator' && password === 'operator') {
      return { id: '2', username: 'operator', role: 'operator' };
    }
    return null;
  }

  // --- Dashboard ---
  async getDashboardStats(): Promise<DashboardStats> {
    const trips = this.getStorage<Trip[]>('trips', INITIAL_TRIPS);
    const jcbJobs = this.getStorage<JCBJob[]>('jcbJobs', INITIAL_JCB_JOBS);
    const today = new Date().toISOString().split('T')[0];

    const todayTrips = trips.filter(t => t.date === today);
    const todayJcb = jcbJobs.filter(j => j.date === today);

    // Calculate today's income (Total amount of today's work)
    const incomeTrips = todayTrips.reduce((sum, t) => sum + t.totalAmount, 0);
    const incomeJcb = todayJcb.reduce((sum, j) => sum + j.totalAmount, 0);

    const pendingTrips = trips.filter(t => t.paymentStatus !== PaymentStatus.PAID).length;
    const pendingJcb = jcbJobs.filter(j => j.paymentStatus !== PaymentStatus.PAID).length;

    return {
      todayTrips: todayTrips.length + todayJcb.length,
      todayIncome: incomeTrips + incomeJcb,
      pendingPaymentsCount: pendingTrips + pendingJcb
    };
  }

  // --- Customers ---
  async getCustomers(): Promise<Customer[]> {
    return this.getStorage<Customer[]>('customers', INITIAL_CUSTOMERS);
  }

  async addCustomer(customer: Omit<Customer, 'id' | 'totalSupplied' | 'totalPaid'>): Promise<Customer> {
    const customers = await this.getCustomers();
    const newCustomer: Customer = {
      ...customer,
      id: Date.now().toString(),
      totalSupplied: 0,
      totalPaid: 0
    };
    this.setStorage('customers', [...customers, newCustomer]);
    return newCustomer;
  }

  // --- Vehicles ---
  async getVehicles(): Promise<Vehicle[]> {
    return this.getStorage<Vehicle[]>('vehicles', INITIAL_VEHICLES);
  }

  async addVehicle(vehicle: Omit<Vehicle, 'id' | 'tripsCount'>): Promise<Vehicle> {
    const vehicles = await this.getVehicles();
    const newVehicle: Vehicle = {
      ...vehicle,
      id: Date.now().toString(),
      tripsCount: 0
    };
    this.setStorage('vehicles', [...vehicles, newVehicle]);
    return newVehicle;
  }

  // --- Trips ---
  async getTrips(filters?: { from?: string; to?: string; customerId?: string }): Promise<Trip[]> {
    let trips = this.getStorage<Trip[]>('trips', INITIAL_TRIPS);
    if (filters) {
      if (filters.from) trips = trips.filter(t => t.date >= filters.from!);
      if (filters.to) trips = trips.filter(t => t.date <= filters.to!);
      if (filters.customerId) trips = trips.filter(t => t.customerId === filters.customerId);
    }
    return trips.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async addTrip(tripData: Omit<Trip, 'id' | 'totalAmount' | 'paymentStatus'>): Promise<Trip> {
    const trips = await this.getTrips();
    const customers = await this.getCustomers();
    const vehicles = await this.getVehicles();

    const totalAmount = tripData.quantity * tripData.rate;
    const newTrip: Trip = {
      ...tripData,
      id: Date.now().toString(),
      totalAmount,
      paymentStatus: PaymentStatus.PENDING
    };

    // Update customer ledger
    const customerIndex = customers.findIndex(c => c.id === tripData.customerId);
    if (customerIndex >= 0) {
      customers[customerIndex].totalSupplied += totalAmount;
      this.setStorage('customers', customers);
    }

    // Update vehicle stats
    const vehicleIndex = vehicles.findIndex(v => v.number === tripData.vehicleNumber);
    if (vehicleIndex >= 0) {
      vehicles[vehicleIndex].tripsCount += 1;
      vehicles[vehicleIndex].lastTripDate = tripData.date;
      this.setStorage('vehicles', vehicles);
    }

    this.setStorage('trips', [newTrip, ...trips]);
    return newTrip;
  }

  // --- JCB ---
  async getJcbJobs(): Promise<JCBJob[]> {
    const jobs = this.getStorage<JCBJob[]>('jcbJobs', INITIAL_JCB_JOBS);
    return jobs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async addJcbJob(jobData: Omit<JCBJob, 'id' | 'totalAmount' | 'paymentStatus'>): Promise<JCBJob> {
    const jobs = await this.getJcbJobs();
    const customers = await this.getCustomers();

    const totalAmount = jobData.hours * jobData.ratePerHour;
    const newJob: JCBJob = {
      ...jobData,
      id: Date.now().toString(),
      totalAmount,
      paymentStatus: PaymentStatus.PENDING
    };

    // Update customer ledger
    const customerIndex = customers.findIndex(c => c.id === jobData.customerId);
    if (customerIndex >= 0) {
      customers[customerIndex].totalSupplied += totalAmount;
      this.setStorage('customers', customers);
    }

    this.setStorage('jcbJobs', [newJob, ...jobs]);
    return newJob;
  }

  // --- Payments ---
  async addPayment(paymentData: Omit<Payment, 'id'>): Promise<Payment> {
    const payments = this.getStorage<Payment[]>('payments', []);
    const customers = await this.getCustomers();
    
    const newPayment: Payment = {
      ...paymentData,
      id: Date.now().toString()
    };

    // Update Ledger
    const customerIndex = customers.findIndex(c => c.id === paymentData.customerId);
    if (customerIndex >= 0) {
      customers[customerIndex].totalPaid += paymentData.amount;
      this.setStorage('customers', customers);
    }

    // Update Trip or JCB status if linked
    if (paymentData.tripId) {
      const trips = await this.getTrips();
      const tripIndex = trips.findIndex(t => t.id === paymentData.tripId);
      if (tripIndex >= 0) {
        trips[tripIndex].paymentStatus = PaymentStatus.PAID;
        this.setStorage('trips', trips);
      }
    } else if (paymentData.jcbId) {
      const jobs = await this.getJcbJobs();
      const jobIndex = jobs.findIndex(j => j.id === paymentData.jcbId);
      if (jobIndex >= 0) {
        jobs[jobIndex].paymentStatus = PaymentStatus.PAID;
        this.setStorage('jcbJobs', jobs);
      }
    }

    this.setStorage('payments', [...payments, newPayment]);
    return newPayment;
  }
}

export const api = new LocalApiService();