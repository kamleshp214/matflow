import React, { useState } from 'react';
import { api } from '../services/api';
import { User } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Truck } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    const user = await api.login(username, password);
    setLoading(false);
    
    if (user) {
      onLogin(user);
    } else {
      setError('Invalid credentials. Try admin/admin or operator/operator');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-100 p-3 rounded-full mb-4 text-blue-600">
            <Truck size={40} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">MatFlow Login</h1>
          <p className="text-gray-500">Transport Management System</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input 
            label="Username" 
            value={username} 
            onChange={e => setUsername(e.target.value)} 
            placeholder="admin"
            required
          />
          <Input 
            label="Password" 
            type="password" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            placeholder="admin"
            required
          />
          
          {error && <div className="text-red-500 text-sm text-center bg-red-50 p-2 rounded">{error}</div>}

          <Button type="submit" className="w-full" size="lg" isLoading={loading}>
            Sign In
          </Button>

          <div className="text-center text-xs text-gray-400 mt-4">
            Use admin/admin or operator/operator
          </div>
        </form>
      </div>
    </div>
  );
};
