import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { JCBJob, Customer } from '../types';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { Plus } from 'lucide-react';

export const JCB: React.FC = () => {
  const [jobs, setJobs] = useState<JCBJob[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    site: '',
    operatorName: '',
    hours: 0,
    ratePerHour: 0,
    customerId: '',
    notes: ''
  });

  const loadData = async () => {
    const [j, c] = await Promise.all([api.getJcbJobs(), api.getCustomers()]);
    setJobs(j);
    setCustomers(c);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.addJcbJob({
      ...formData,
      hours: Number(formData.hours),
      ratePerHour: Number(formData.ratePerHour)
    });
    setShowForm(false);
    loadData();
    setFormData(prev => ({ ...prev, hours: 0, ratePerHour: 0 }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-100">JCB Jobs</h2>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus size={16} className="mr-2" /> Add Job
        </Button>
      </div>

      {showForm && (
        <div className="bg-zinc-900 p-6 rounded-lg shadow-md border border-zinc-800">
          <h3 className="text-lg font-semibold mb-4 text-orange-500">Log JCB Work</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Date" type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            <Input label="Site Name" value={formData.site} onChange={e => setFormData({...formData, site: e.target.value})} required />
            <Input label="Operator" value={formData.operatorName} onChange={e => setFormData({...formData, operatorName: e.target.value})} required />
            <Select 
              label="Customer" 
              value={formData.customerId} 
              onChange={e => setFormData({...formData, customerId: e.target.value})}
              options={customers.map(c => ({ value: c.id, label: c.name }))}
              required 
            />
            <Input label="Hours" type="number" step="0.5" value={formData.hours} onChange={e => setFormData({...formData, hours: Number(e.target.value)})} required />
            <Input label="Rate / Hour" type="number" value={formData.ratePerHour} onChange={e => setFormData({...formData, ratePerHour: Number(e.target.value)})} required />
            
            <div className="md:col-span-2 flex justify-end gap-3 mt-4">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Save Job</Button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-zinc-900 rounded-lg shadow overflow-hidden border border-zinc-800">
        <table className="min-w-full divide-y divide-zinc-800">
          <thead className="bg-zinc-800">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Customer & Site</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Operator</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase">Hours</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase">Total</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="bg-zinc-900 divide-y divide-zinc-800">
            {jobs.map((job) => (
              <tr key={job.id} className="hover:bg-zinc-800 transition-colors">
                <td className="px-6 py-4 text-sm text-gray-300">{job.date}</td>
                <td className="px-6 py-4 text-sm">
                  <div className="font-medium text-orange-400">{customers.find(c => c.id === job.customerId)?.name}</div>
                  <div className="text-gray-500">{job.site}</div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">{job.operatorName}</td>
                <td className="px-6 py-4 text-sm text-right text-gray-300">{job.hours} hrs</td>
                <td className="px-6 py-4 text-sm text-right font-bold text-gray-200">₹{job.totalAmount}</td>
                <td className="px-6 py-4 text-center">
                   <span className="px-2 text-xs leading-5 font-semibold rounded-full bg-yellow-900/50 text-yellow-400 border border-yellow-900">
                     {job.paymentStatus}
                   </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};