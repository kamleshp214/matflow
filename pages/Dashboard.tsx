import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { DashboardStats } from '../types';
import { Truck, Wallet, AlertCircle } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const data = await api.getDashboardStats();
      setStats(data);
      setLoading(false);
    };
    fetchStats();
  }, []);

  if (loading || !stats) return <div className="p-8 text-center text-gray-500">Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-100">Overview</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 flex items-center gap-4">
          <div className="p-3 bg-zinc-800 text-orange-500 rounded-lg border border-zinc-700">
            <Truck size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-400 font-medium">Today's Trips</p>
            <h3 className="text-2xl font-bold text-white">{stats.todayTrips}</h3>
          </div>
        </div>

        <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 flex items-center gap-4">
          <div className="p-3 bg-zinc-800 text-emerald-500 rounded-lg border border-zinc-700">
            <Wallet size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-400 font-medium">Today's Revenue</p>
            <h3 className="text-2xl font-bold text-white">₹{stats.todayIncome.toLocaleString()}</h3>
          </div>
        </div>

        <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 flex items-center gap-4">
          <div className="p-3 bg-zinc-800 text-red-500 rounded-lg border border-zinc-700">
            <AlertCircle size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-400 font-medium">Pending Payments</p>
            <h3 className="text-2xl font-bold text-white">{stats.pendingPaymentsCount}</h3>
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
        <h3 className="font-semibold text-orange-500">Quick Actions</h3>
        <p className="text-sm text-gray-400 mt-1">Use the sidebar to add new trips or record payments.</p>
      </div>
    </div>
  );
};