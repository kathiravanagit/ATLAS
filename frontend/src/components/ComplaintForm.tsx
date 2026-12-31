import { FormEvent, lazy, Suspense, useState } from 'react';
import { authFetch } from '@/lib/auth';
import type { Prediction } from '../types';

const VictimLocationPicker = lazy(() => import('./VictimLocationPicker'));

/** Districts with an ATM registry, mirroring backend/city_data.py. */
const DISTRICTS: Record<string, [number, number]> = {
  Puducherry: [11.9416, 79.8083],
  Chennai: [13.0827, 80.2707],
  'New Delhi': [28.7041, 77.1025],
  'Mumbai City': [19.076, 72.8777],
  'Bengaluru Urban': [12.9716, 77.5946],
  Kolkata: [22.5726, 88.3639],
  Hyderabad: [17.385, 78.4867],
  Ahmedabad: [23.0225, 72.5714],
};
const CATEGORIES = ['UPI Fraud', 'Card Cloning', 'Phishing', 'Investment Fraud', 'Identity Theft', 'SIM Swap', 'QR Code Fraud', 'Loan App Fraud', 'Card Skimming'];

interface FiledComplaint { case_id: string; status: string; prediction: Prediction }

/** The reference is the replay key: it stays fixed until a filing succeeds, so a retry cannot file twice. */
const newFiling = () => ({ ref: `DEMO-${Date.now().toString(36).toUpperCase()}`, at: new Date().toISOString() });

function errorMessage(status: number, body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') return detail[0].msg;
  const message = (detail as { message?: unknown } | undefined)?.message;
  return typeof message === 'string' ? message : `Complaint was not filed (${status}).`;
}

const field = 'mt-1 w-full rounded-lg border border-[#D2D1CA] bg-[#F6F6F3] px-3 py-2 text-sm text-[#1A1C1F] focus:border-[#8A8D90] focus:outline-none';
const label = 'block text-xs text-[#43474C]';

export default function ComplaintForm({ onOpenCase }: { onOpenCase: (caseId: string) => void }) {
  const [filing, setFiling] = useState(newFiling);
  const [district, setDistrict] = useState('Chennai');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState('48000');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [filed, setFiled] = useState<FiledComplaint | null>(null);

  const hasPoint = lat.trim() !== '' && lng.trim() !== '' && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!hasPoint) {
      setError('Set the victim location: click the map or enter latitude and longitude.');
      return;
    }
    setBusy(true);
    setError('');
    setFiled(null);
    try {
      const res = await authFetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          external_ref: filing.ref, incident_at: filing.at, district, category,
          amount: Number(amount), victim_lat: Number(lat), victim_lng: Number(lng),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(errorMessage(res.status, body));
      setFiled(body as FiledComplaint);
      setFiling(newFiling());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Complaint was not filed.');
    } finally {
      setBusy(false);
    }
  };

  const basis = filed?.prediction.location_basis;

  return (
    <section className="card p-5" aria-labelledby="file-complaint">
      <h3 id="file-complaint" className="text-sm font-semibold text-[#1A1C1F]">File a complaint</h3>
      <p className="mb-4 mt-1 text-[11px] text-[#5F6368]">
        ATMs are ranked from the victim location you set. Use test details only; the ATM registry and model are synthetic.
      </p>
      <form onSubmit={submit} className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <label className={label}>District
            <select className={field} value={district} onChange={e => { setDistrict(e.target.value); setLat(''); setLng(''); }}>
              {Object.keys(DISTRICTS).map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className={label}>Category
            <select className={field} value={category} onChange={e => setCategory(e.target.value)}>
              {CATEGORIES.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className={label}>Amount (₹)
            <input className={field} type="number" min="1" max="100000000" step="any" required value={amount} onChange={e => setAmount(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>Victim latitude
              <input className={field} type="number" min="-90" max="90" step="any" value={lat} onChange={e => setLat(e.target.value)} />
            </label>
            <label className={label}>Victim longitude
              <input className={field} type="number" min="-180" max="180" step="any" value={lng} onChange={e => setLng(e.target.value)} />
            </label>
          </div>
          <button type="submit" disabled={busy} className="rounded-lg bg-[#17406F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#12355B] disabled:opacity-50">
            {busy ? 'Filing…' : 'File and rank ATMs'}
          </button>
          {error && <p role="alert" className="text-sm text-[#B91C1C]">{error}</p>}
        </div>
        <div>
          <p className="mb-1 text-xs text-[#43474C]">Click the map to set the victim location</p>
          <Suspense fallback={<div className="h-64 rounded-lg border border-[#D2D1CA] bg-[#F6F6F3]" />}>
            <VictimLocationPicker
              center={DISTRICTS[district]}
              point={hasPoint ? [Number(lat), Number(lng)] : null}
              onPick={([a, b]) => { setLat(a.toFixed(5)); setLng(b.toFixed(5)); }}
            />
          </Suspense>
        </div>
      </form>

      {filed && (
        <div role="status" className="mt-4 rounded-lg border border-[#D2D1CA] bg-[#F6F6F3] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-[#1A1C1F]">Case {filed.case_id}: check these ATMs first</p>
            <button type="button" onClick={() => onOpenCase(filed.case_id)} className="text-sm font-medium text-[#17406F] underline">Open case</button>
          </div>
          <ol className="mt-2 space-y-1 text-sm text-[#33373B]">
            {filed.prediction.ranked_locations.slice(0, 3).map(location => (
              <li key={location.atm_id}>{location.rank}. {location.location_name} ({location.atm_id}), {location.distance} from the victim</li>
            ))}
          </ol>
          {basis && !basis.within_trained_range && (
            <p className="mt-2 text-xs text-[#B45309]">
              The nearest ATM is {basis.nearest_atm_km} km away, further than the model was trained on. Treat this order as distance only.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
