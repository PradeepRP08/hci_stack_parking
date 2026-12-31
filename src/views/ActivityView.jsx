import React, { useMemo, useState } from 'react';
import { Download, IndianRupee, Search } from 'lucide-react';
import { useTower } from '../state/TowerStore';
import { VEHICLE_CATALOG, formatCurrency } from '../core/towerRules';

const EVENT_FILTERS = ['All', 'Parked', 'Exited', 'Reserved', 'Moved'];

export default function ActivityView() {
  const { activityLog, revenueToday, notify } = useTower();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    return activityLog.filter((item) => {
      const okFilter = filter === 'All' || item.event === filter;
      const okQuery =
        !q ||
        item.plate.toUpperCase().includes(q) ||
        item.bayId.toUpperCase().includes(q) ||
        item.event.toUpperCase().includes(q);
      return okFilter && okQuery;
    });
  }, [activityLog, filter, query]);

  const exportCsv = () => {
    const headers = ['Timestamp', 'Event', 'Plate', 'VehicleType', 'Bay', 'AmountINR'];
    const rows = filtered.map((r) => [
      r.timestamp,
      r.event,
      r.plate,
      r.vehicleType,
      r.bayId,
      r.amount ?? '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'skybay-activity-log.csv';
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filtered.length} records to CSV.`, 'success');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 hc-card">
        <div className="flex flex-wrap gap-1.5">
          {EVENT_FILTERS.map((evt) => (
            <button
              key={evt}
              type="button"
              onClick={() => setFilter(evt)}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                filter === evt
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
              }`}
            >
              {evt}
            </button>
          ))}
        </div>

        <div className="flex flex-1 items-center gap-2 sm:max-w-sm">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter plate or bay..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 font-mono text-xs font-extrabold text-emerald-800">
            <IndianRupee className="h-3.5 w-3.5" />
            {revenueToday.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white hc-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-mono text-[10px] uppercase tracking-wider text-slate-500 hc-subtle">
              <tr>
                <th className="px-5 py-3">Time</th>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">Plate</th>
                <th className="px-5 py-3">Class</th>
                <th className="px-5 py-3">Bay</th>
                <th className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No activity records match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-500">{row.timestamp}</td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          row.event === 'Parked'
                            ? 'bg-emerald-50 text-emerald-800'
                            : row.event === 'Exited'
                              ? 'bg-blue-50 text-blue-800'
                              : row.event === 'Reserved'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {row.event}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono font-bold text-slate-900 hc-ink">
                      {row.plate}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600 hc-text-muted">
                      {VEHICLE_CATALOG[row.vehicleType]?.name || row.vehicleType}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono font-semibold text-blue-700">
                      {row.bayId}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-mono font-bold text-emerald-700">
                      {row.amount != null ? formatCurrency(row.amount) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
