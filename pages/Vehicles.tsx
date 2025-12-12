import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Vehicle } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Plus } from 'lucide-react';

export const Vehicles: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [newVehicle, setNewVehicle] = useState({ number: '', capacity: '' });

  const loadData = async () => {
    const v = await api.getVehicles();
    setVehicles(v);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.addVehicle(newVehicle);
    setShowForm(false);
    loadData();
    setNewVehicle({ number: '', capacity: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-100">Vehicles</h2>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus size={16} className="mr-2" /> Add Vehicle
        </Button>
      </div>

      {showForm && (
        <div className="bg-zinc-900 p-6 rounded-lg shadow mb-6 max-w-lg border border-zinc-800">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Vehicle Number" value={newVehicle.number} onChange={e => setNewVehicle({...newVehicle, number: e.target.value})} placeholder="MH-12-AB-1234" required />
            <Input label="Capacity (Optional)" value={newVehicle.capacity} onChange={e => setNewVehicle({...newVehicle, capacity: e.target.value})} placeholder="10 Ton" />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Save Vehicle</Button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vehicles.map((v) => (
          <div key={v.id} className="bg-zinc-900 p-6 rounded-lg shadow-sm border border-zinc-800 hover:border-orange-500/50 transition-colors">
            <h3 className="text-xl font-bold text-orange-500 mb-2">{v.number}</h3>
            <div className="space-y-2 text-sm text-gray-400">
              <div className="flex justify-between">
                <span>Capacity:</span>
                <span className="font-medium text-gray-200">{v.capacity || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Trips:</span>
                <span className="font-medium text-gray-200">{v.tripsCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Last Trip:</span>
                <span className="font-medium text-gray-200">{v.lastTripDate || 'Never'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};