import React, { useEffect, useState, useRef } from 'react';
import { api } from '../services/api';
import { aiService } from '../services/ai';
import { Trip, Customer, Vehicle, PaymentStatus } from '../types';
import { MATERIALS, TRIP_UNITS } from '../constants';
import { Button } from '../components/Button';
import { Input, Select } from '../components/Input';
import { Download, Plus, FileText, Sparkles, X, Mic, MicOff } from 'lucide-react';

export const Trips: React.FC = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // AI State
  const [showAiEntry, setShowAiEntry] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Filter states
  const [filterDate, setFilterDate] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    vehicleNumber: '',
    driverName: '',
    material: '',
    source: '',
    destination: '',
    quantity: 1,
    unit: 'Dumper', // Default unit
    rate: 0,
    customerId: '',
    notes: ''
  });

  const loadData = async () => {
    setLoading(true);
    const [t, c, v] = await Promise.all([
      api.getTrips({ from: filterDate || undefined, customerId: filterCustomer || undefined }),
      api.getCustomers(),
      api.getVehicles()
    ]);
    setTrips(t);
    setCustomers(c);
    setVehicles(v);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterDate, filterCustomer]);

  // Voice Input Setup
  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        alert("Voice input not supported in this browser.");
        return;
      }
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN'; // or 'hi-IN' for Hindi
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setAiInput((prev) => prev + (prev ? ' ' : '') + transcript);
      };
      
      recognitionRef.current = recognition;
      recognition.start();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId || !formData.vehicleNumber) return;

    await api.addTrip({
      ...formData,
      quantity: Number(formData.quantity),
      rate: Number(formData.rate)
    });
    setShowForm(false);
    setShowAiEntry(false);
    setAiInput('');
    loadData();
    setFormData(prev => ({ 
      ...prev, 
      quantity: 1, 
      rate: 0, 
      notes: '',
      date: new Date().toISOString().split('T')[0]
    }));
  };

  const handleAiParse = async () => {
    if (!aiInput.trim()) return;
    setIsAiLoading(true);
    
    try {
      const result = await aiService.parseTripEntry(aiInput, customers, vehicles);
      
      if (result) {
        setFormData(prev => ({
          ...prev,
          date: result.date || prev.date,
          vehicleNumber: result.vehicleNumber || prev.vehicleNumber,
          customerId: result.customerId || prev.customerId,
          material: result.material || prev.material,
          quantity: result.quantity || prev.quantity,
          unit: result.unit || prev.unit,
          rate: result.rate || prev.rate,
          source: result.source || prev.source,
          destination: result.destination || prev.destination,
          driverName: result.driverName || prev.driverName
        }));
        setShowAiEntry(false);
        setShowForm(true); // Open the main form with pre-filled data
      }
    } catch (e) {
      console.error("Failed to parse");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleExport = () => {
    const headers = ['Date', 'Vehicle', 'Customer', 'Material', 'Qty', 'Unit', 'Rate', 'Total', 'Status'];
    const rows = trips.map(t => [
      t.date, t.vehicleNumber, customers.find(c => c.id === t.customerId)?.name || 'Unknown',
      t.material, t.quantity, t.unit, t.rate, t.totalAmount, t.paymentStatus
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "trips_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const printInvoice = (trip: Trip) => {
    const w = window.open('', '_blank');
    if(w) {
      w.document.write(`
        <html>
          <head>
            <title>Invoice #${trip.id}</title>
            <style>
              body { font-family: sans-serif; padding: 20px; }
              .header { text-align: center; margin-bottom: 30px; }
              .row { display: flex; justify-content: space-between; margin-bottom: 10px; }
              .total { font-weight: bold; font-size: 1.2em; border-top: 1px solid #000; padding-top: 10px; margin-top: 20px;}
            </style>
          </head>
          <body>
            <div class="header">
              <h1>INVOICE</h1>
              <p>MatFlow Transport Services</p>
            </div>
            <div class="row"><span>Date:</span> <span>${trip.date}</span></div>
            <div class="row"><span>Vehicle:</span> <span>${trip.vehicleNumber}</span></div>
            <div class="row"><span>Customer:</span> <span>${customers.find(c => c.id === trip.customerId)?.name}</span></div>
            <div class="row"><span>Material:</span> <span>${trip.material}</span></div>
            <div class="row"><span>Type/Qty:</span> <span>${trip.quantity} ${trip.unit}</span></div>
            <div class="row"><span>Rate:</span> <span>₹${trip.rate}</span></div>
            <div class="row total"><span>Total:</span> <span>₹${trip.totalAmount}</span></div>
            <br/>
            <button onclick="window.print()">Print</button>
          </body>
        </html>
      `);
      w.document.close();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-100">Trips</h2>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleExport}>
            <Download size={16} className="mr-2" /> Export CSV
          </Button>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus size={16} className="mr-2" /> New Trip
          </Button>
        </div>
      </div>

      {/* AI Smart Entry Box */}
      {!showForm && !showAiEntry && (
        <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-lg flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="bg-zinc-800 p-2 rounded-full text-orange-500 border border-zinc-700">
              <Sparkles size={20} />
            </div>
            <div>
              <p className="font-semibold text-gray-200">Smart Entry</p>
              <p className="text-sm text-gray-500">Type or Speak naturally (e.g. "Kal 2 Hyva Gitti Sharma ko")</p>
            </div>
          </div>
          <Button size="sm" onClick={() => setShowAiEntry(true)}>Try AI</Button>
        </div>
      )}

      {showAiEntry && (
        <div className="bg-zinc-900 p-6 rounded-lg shadow-md border border-orange-500/30 animate-fade-in relative">
          <button 
            onClick={() => setShowAiEntry(false)}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-300"
          >
            <X size={20} />
          </button>
          <div className="flex items-center gap-2 mb-3 text-orange-500">
            <Sparkles size={18} />
            <span className="font-semibold">Describe the trip</span>
          </div>
          
          <div className="relative">
            <textarea
              className="w-full p-3 border border-zinc-700 bg-black text-white rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none mb-3 pr-10"
              rows={3}
              placeholder="Example: MH-12-AB-1234 se aaj 2 Hyva Gitti Rahul Home site par deliver ki, rate 8500."
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
            />
            <button 
              onClick={toggleListening}
              className={`absolute bottom-5 right-3 p-1.5 rounded-full transition-colors ${
                isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-zinc-800 text-gray-400 hover:text-white'
              }`}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowAiEntry(false)}>Cancel</Button>
            <Button onClick={handleAiParse} isLoading={isAiLoading} disabled={!aiInput}>
              Auto-Fill Form
            </Button>
          </div>
        </div>
      )}

      {showForm && (
        <div className="bg-zinc-900 p-6 rounded-lg shadow-md border border-zinc-800 animate-fade-in">
          <h3 className="text-lg font-semibold mb-4 text-orange-500">Add New Trip</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Date" type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            
            <Select 
              label="Vehicle" 
              value={formData.vehicleNumber} 
              onChange={e => setFormData({...formData, vehicleNumber: e.target.value})}
              options={vehicles.map(v => ({ value: v.number, label: v.number }))}
              required 
            />

            <Select 
              label="Customer" 
              value={formData.customerId} 
              onChange={e => setFormData({...formData, customerId: e.target.value})}
              options={customers.map(c => ({ value: c.id, label: c.name }))}
              required 
            />

            <Input label="Driver Name" value={formData.driverName} onChange={e => setFormData({...formData, driverName: e.target.value})} required />

            <Select 
              label="Material" 
              value={formData.material} 
              onChange={e => setFormData({...formData, material: e.target.value})}
              options={MATERIALS.map(m => ({ value: m, label: m }))}
              required 
            />

            <div className="grid grid-cols-2 gap-2">
              <Input label="Quantity" type="number" step="0.01" value={formData.quantity} onChange={e => setFormData({...formData, quantity: Number(e.target.value)})} required />
              <Select 
                label="Type/Unit" 
                value={formData.unit} 
                onChange={e => setFormData({...formData, unit: e.target.value})}
                options={TRIP_UNITS.map(u => ({ value: u, label: u }))}
              />
            </div>

            <Input label="Rate" type="number" value={formData.rate} onChange={e => setFormData({...formData, rate: Number(e.target.value)})} required />
            
            <Input label="Source (Optional)" value={formData.source} onChange={e => setFormData({...formData, source: e.target.value})} />
            <Input label="Destination (Optional)" value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} />

            <div className="md:col-span-2 flex justify-end gap-3 mt-4">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Save Trip</Button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="bg-zinc-900 p-4 rounded-lg shadow-sm border border-zinc-800 flex flex-wrap gap-4 items-end">
        <Input 
          label="Filter Date" 
          type="date" 
          value={filterDate} 
          onChange={e => setFilterDate(e.target.value)} 
          className="mb-0 w-40"
        />
        <Select 
          label="Filter Customer" 
          value={filterCustomer}
          onChange={e => setFilterCustomer(e.target.value)}
          options={customers.map(c => ({ value: c.id, label: c.name }))}
          className="mb-0 w-48"
        />
        <Button variant="ghost" onClick={() => { setFilterDate(''); setFilterCustomer(''); }}>Clear</Button>
      </div>

      {/* List */}
      <div className="bg-zinc-900 rounded-lg shadow overflow-hidden border border-zinc-800">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-800">
            <thead className="bg-zinc-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Vehicle</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Details</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">Total</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-zinc-900 divide-y divide-zinc-800">
              {trips.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-4 text-center text-gray-500">No trips found.</td></tr>
              ) : trips.map((trip) => (
                <tr key={trip.id} className="hover:bg-zinc-800 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{trip.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{trip.vehicleNumber}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-orange-400">
                    {customers.find(c => c.id === trip.customerId)?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                    {trip.quantity} {trip.unit} {trip.material}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-gray-200">
                    ₹{trip.totalAmount.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${trip.paymentStatus === PaymentStatus.PAID ? 'bg-green-900/50 text-green-400 border border-green-900' : 
                        trip.paymentStatus === PaymentStatus.PARTIAL ? 'bg-yellow-900/50 text-yellow-400 border border-yellow-900' : 
                        'bg-red-900/50 text-red-400 border border-red-900'}`}>
                      {trip.paymentStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                    <button onClick={() => printInvoice(trip)} className="text-gray-500 hover:text-orange-500 transition-colors">
                      <FileText size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};