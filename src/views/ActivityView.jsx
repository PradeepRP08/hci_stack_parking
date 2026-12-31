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
    const rows = filtered.map((r) => [r.timestamp, r.event, r.plate, r.vehicleType, r.bayId, r.amount ?? '']);
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'skybay-activity-log.csv';
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filtered.length} records.`, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.18em] ink-muted">Audit Trail</span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight ink-1">Activity Log</h1>
        </div>
        <div className="flex items-center gap-2.5 tabular">
          <span className="state-open inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 font-mono text-sm font-semibold">
            <IndianRupee className="h-4 w-4" />
            {revenueToday.toLocaleString('en-IN')}
          </span>
          <button
            type="button"
            onClick={exportCsv}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="nav-track flex flex-wrap gap-1 rounded-xl p-1">
          {EVENT_FILTERS.map((evt) => (
            <button
              key={evt}
              type="button"
              onClick={() => setFilter(evt)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                filter === evt ? 'nav-active' : 'nav-idle'
              }`}
            >
              {evt}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ink-dim" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter plate or bay..."
            className="glass-inset w-full rounded-xl py-2.5 pl-9 pr-3 font-mono text-sm placeholder:font-sans focus:border-[#4c7eff] focus:outline-none"
          />
        </div>
      </div>

      <div className="glass-panel overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular">
            <thead className="hairline-b font-mono text-xs uppercase tracking-wider ink-dim">
              <tr>
                <th className="px-6 py-4">Time</th>
                <th className="px-6 py-4">Event</th>
                <th className="px-6 py-4">Plate</th>
                <th className="px-6 py-4">Class</th>
                <th className="px-6 py-4">Bay</th>
                <th className="px-6 py-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="hairline-divide">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center ink-muted">
                    No records match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="transition hover:bg-[var(--ghost-bg)]">
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs ink-muted">{row.timestamp}</td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] uppercase font-medium ${
                          row.event === 'Parked'
                            ? 'state-open'
                            : row.event === 'Exited'
                              ? 'state-ev'
                              : row.event === 'Reserved'
                                ? 'state-reserved'
                                : 'state-occupied'
                        }`}
                      >
                        {row.event}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono font-semibold ink-1">
                      {row.plate}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 ink-2">
                      {VEHICLE_CATALOG[row.vehicleType]?.name || row.vehicleType}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono txt-occ font-medium">
                      {row.bayId}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right font-mono font-semibold txt-open">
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
