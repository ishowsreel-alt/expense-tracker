import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { formatMoney } from '../lib/finance';
import {
  type CurrencyCode,
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from '../types';

interface ExpenseTrackerViewProps {
  expenses: Expense[];
  currency: CurrencyCode;
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => Promise<void>;
}

export function ExpenseTrackerView({
  expenses,
  currency,
  onAdd,
  onEdit,
  onDelete,
}: ExpenseTrackerViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'all' | 'essential' | 'non-essential'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses
      .filter((e) => {
        if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
        if (typeFilter === 'essential' && !e.isEssential) return false;
        if (typeFilter === 'non-essential' && e.isEssential) return false;
        if (q && !`${e.description} ${e.category} ${e.paymentMethod}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'amount') return b.amount - a.amount;
        return b.date.localeCompare(a.date);
      });
  }, [expenses, search, categoryFilter, typeFilter, sortBy]);

  const totals = useMemo(() => {
    const sum = filtered.reduce((s, e) => s + e.amount, 0);
    const essential = filtered.filter((e) => e.isEssential).reduce((s, e) => s + e.amount, 0);
    const nonEssential = sum - essential;
    return { sum, essential, nonEssential };
  }, [filtered]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-lg text-slate-900">Transaction History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {filtered.length} transactions · Total {formatMoney(totals.sum, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coffee, Swiggy, metro, books..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | 'ALL')}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="ALL">All Categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'amount')}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="date">Newest First</option>
              <option value="amount">Highest Amount</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center p-1 bg-slate-100 rounded-lg">
            {(['all', 'essential', 'non-essential'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors capitalize ${
                  typeFilter === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {t === 'non-essential' ? 'Want' : t === 'essential' ? 'Need' : 'All'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Filtered Total</p>
          <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-1">
            {formatMoney(totals.sum, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Essential Spending</p>
          <p className="font-display text-xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatMoney(totals.essential, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Non-Essential Spending</p>
          <p className="font-display text-xl font-bold text-amber-700 tabular-nums mt-1">
            {formatMoney(totals.nonEssential, currency)}
          </p>
        </div>
      </div>

      {/* Expense Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">No matching expenses found</p>
            <p className="text-xs text-slate-500 mt-1">
              {expenses.length === 0
                ? 'Log your first expense to start tracking where your pocket money goes.'
                : 'Try clearing your search or category filter.'}
            </p>
            <button
              type="button"
              onClick={onAdd}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" />
              Add Expense
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {exp.date}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 max-w-[260px] truncate">
                      {exp.description}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{exp.category}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs">
                      <span className={exp.isEssential ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                        {exp.isEssential ? 'Essential' : 'Non-essential'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap text-xs">
                      {exp.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatMoney(exp.amount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(exp)}
                          aria-label={`Edit ${exp.description}`}
                          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(exp.id)}
                          disabled={deletingId === exp.id}
                          aria-label={`Delete ${exp.description}`}
                          className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
