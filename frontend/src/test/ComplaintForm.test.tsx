import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ComplaintForm from '@/components/ComplaintForm';

const authFetch = vi.fn();
vi.mock('@/lib/auth', () => ({ authFetch: (...args: unknown[]) => authFetch(...args) }));
vi.mock('@/components/VictimLocationPicker', () => ({
  default: ({ onPick }: { onPick: (p: [number, number]) => void }) => <button type="button" onClick={() => onPick([13.0405, 80.2342])}>map</button>,
}));

const ok = (basis = { source: 'reported', nearest_atm_km: 0.2, within_trained_range: true }) => ({
  ok: true, status: 201,
  json: async () => ({ case_id: 'CC-2026-0200', status: 'created', prediction: {
    location_basis: basis,
    ranked_locations: [{ rank: 1, atm_id: 'CHN-001', location_name: 'T Nagar Main Road', distance: '0.2 km' }],
  } }),
});
const file = () => fireEvent.click(screen.getByRole('button', { name: 'File and rank ATMs' }));
const sent = (call: number) => JSON.parse(authFetch.mock.calls[call][1].body);

beforeEach(() => authFetch.mockReset());

describe('ComplaintForm', () => {
  it('does not file without a victim location', () => {
    render(<ComplaintForm onOpenCase={vi.fn()} />);
    file();
    expect(screen.getByRole('alert')).toHaveTextContent('Set the victim location');
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('sends the picked point and opens the created case', async () => {
    authFetch.mockResolvedValue(ok());
    const onOpenCase = vi.fn();
    render(<ComplaintForm onOpenCase={onOpenCase} />);
    fireEvent.click(await screen.findByText('map'));
    file();
    expect(await screen.findByText(/T Nagar Main Road/)).toBeInTheDocument();
    expect(sent(0)).toMatchObject({ district: 'Chennai', victim_lat: 13.0405, victim_lng: 80.2342 });
    fireEvent.click(screen.getByRole('button', { name: 'Open case' }));
    expect(onOpenCase).toHaveBeenCalledWith('CC-2026-0200');
  });

  it('shows the server reason and retries under the same reference', async () => {
    authFetch.mockResolvedValueOnce({ ok: false, status: 422, json: async () => ({ detail: { message: 'Victim location is 1700 km away' } }) });
    render(<ComplaintForm onOpenCase={vi.fn()} />);
    fireEvent.click(await screen.findByText('map'));
    file();
    expect(await screen.findByRole('alert')).toHaveTextContent('1700 km');
    authFetch.mockResolvedValueOnce(ok());
    file();
    await waitFor(() => expect(authFetch).toHaveBeenCalledTimes(2));
    expect(sent(1).external_ref).toBe(sent(0).external_ref);
  });

  it('warns when the point is outside the trained range', async () => {
    authFetch.mockResolvedValue(ok({ source: 'reported', nearest_atm_km: 20.4, within_trained_range: false }));
    render(<ComplaintForm onOpenCase={vi.fn()} />);
    fireEvent.click(await screen.findByText('map'));
    file();
    expect(await screen.findByText(/20.4 km away/)).toBeInTheDocument();
  });
});
