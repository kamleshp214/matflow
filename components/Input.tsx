import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, className = '', ...props }) => {
  return (
    <div className={`mb-4 ${className}`}>
      <label className="block text-sm font-medium text-gray-400 mb-1">
        {label}
      </label>
      <input
        className={`appearance-none block w-full px-3 py-2 border ${
          error ? 'border-red-900/50' : 'border-zinc-700'
        } bg-zinc-900 text-white rounded-md shadow-sm placeholder-zinc-600 focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  error?: string;
}

export const Select: React.FC<SelectProps> = ({ label, options, error, className = '', ...props }) => {
  return (
    <div className={`mb-4 ${className}`}>
      <label className="block text-sm font-medium text-gray-400 mb-1">
        {label}
      </label>
      <select
        className={`block w-full px-3 py-2 border ${
          error ? 'border-red-900/50' : 'border-zinc-700'
        } bg-zinc-900 text-white rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm`}
        {...props}
      >
        <option value="" className="bg-zinc-900 text-gray-500">Select {label}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-zinc-900 text-white">{opt.label}</option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  );
};