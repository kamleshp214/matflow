import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Customer, Payment } from '../types';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { PAYMENT_METHODS } from '../constants';
import { Plus, IndianRupee } from 'lucide-react';

export const Customers: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  // Forms
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', address: '' });
  const [payment, setPayment] = useState({ amount: 0, date: new Date().toISOString().split('T')[0], method: 'Cash', notes: '' });

  const loadData = async () => {
    const c = await api.getCustomers();
    setCustomers(c);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.addCustomer(newCustomer);
    setShowAddCustomer(false);
    loadData();
    setNewCustomer({ name: '', phone: '', address: '' });
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    
    await api.addPayment({
      customerId: selectedCustomer.id,
      amount: Number(payment.amount),
      date: payment.date,
      method: payment.method,
      notes: payment.notes
    });

    setShowPaymentForm(false);
    loadData();
    // Refresh selected customer to update UI instantly
    const updated = await api.getCustomers();
    setSelectedCustomer(updated.find(c => c.id === selectedCustomer.id) || null);
    setPayment({ amount: 0, date: new Date().toISOString().split('T')[0], method: 'Cash', notes: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-100">Customers & Ledger</h2>
        <Button onClick={() => setShowAddCustomer(!showAddCustomer)}>
          <Plus size={16} className="mr-2" /> Add Customer
        </Button>
      </div>

      {showAddCustomer && (
        <div className="bg-zinc-900 p-6 rounded-lg shadow mb-6 border border-zinc-800">
          <form onSubmit={handleAddCustomer} className="flex flex-col md:flex-row gap-4 items-end">
            <Input label="Name" value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} required className="w-full md:w-1/3 mb-0" />
            <Input label="Phone" value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} required className="w-full md:w-1/4 mb-0" />
            <Input label="Address" value={newCustomer.address} onChange={e => setNewCustomer({...newCustomer, address: e.target.value})} className="w-full md:w-1/3 mb-0" />
            <Button type="submit">Save</Button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className="lg:col-span-2 bg-zinc-900 rounded-lg shadow overflow-hidden border border-zinc-800">
          <table className="min-w-full divide-y divide-zinc-800">
            <thead className="bg-zinc-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Customer</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase">Supplied</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase">Paid</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase">Balance</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="bg-zinc-900 divide-y divide-zinc-800">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-800 cursor-pointer transition-colors" onClick={() => setSelectedCustomer(c)}>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-200">{c.name}</div>
                    <div className="text-sm text-gray-500">{c.phone}</div>
                  </td>
                  <td className="px-6 py-4 text-right text-sm text-gray-300">₹{c.totalSupplied.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right text-sm text-green-500">₹{c.totalPaid.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right text-sm font-bold text-red-500">₹{(c.totalSupplied - c.totalPaid).toLocaleString()}</td>
                  <td className="px-6 py-4 text-right">
                    <Button size="sm" variant="secondary">View</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detail / Payment */}
        <div className="lg:col-span-1">
          {selectedCustomer ? (
            <div className="bg-zinc-900 p-6 rounded-lg shadow border border-orange-500/30">
              <h3 className="text-xl font-bold text-orange-500 mb-1">{selectedCustomer.name}</h3>
              <p className="text-gray-500 text-sm mb-4">{selectedCustomer.address || 'No address'}</p>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Total Work</span>
                  <span className="font-medium text-gray-200">₹{selectedCustomer.totalSupplied.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Total Paid</span>
                  <span className="font-medium text-green-500">₹{selectedCustomer.totalPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t border-zinc-700 pt-3">
                  <span className="text-gray-200">Balance Due</span>
                  <span className="text-red-500">₹{(selectedCustomer.totalSupplied - selectedCustomer.totalPaid).toLocaleString()}</span>
                </div>
              </div>

              <Button className="w-full" onClick={() => setShowPaymentForm(true)}>
                <IndianRupee size={16} className="mr-2" /> Record Payment
              </Button>

              {showPaymentForm && (
                <form onSubmit={handleAddPayment} className="mt-6 pt-6 border-t border-zinc-700 animate-fade-in">
                  <h4 className="font-medium mb-3 text-gray-200">Add Payment</h4>
                  <Input label="Date" type="date" value={payment.date} onChange={e => setPayment({...payment, date: e.target.value})} required />
                  <Input label="Amount (₹)" type="number" value={payment.amount} onChange={e => setPayment({...payment, amount: Number(e.target.value)})} required />
                  <Select 
                    label="Method" 
                    value={payment.method} 
                    onChange={e => setPayment({...payment, method: e.target.value})}
                    options={PAYMENT_METHODS.map(m => ({ value: m, label: m }))} 
                  />
                  <div className="flex gap-2 mt-4">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setShowPaymentForm(false)} className="flex-1">Cancel</Button>
                    <Button type="submit" size="sm" className="flex-1">Save</Button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="bg-zinc-900 p-8 rounded-lg border border-dashed border-zinc-700 text-center text-gray-500">
              Select a customer to view ledger or add payment.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};