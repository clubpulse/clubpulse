'use client';

import { useState } from 'react';
import '@/components/phase09c/p9c.css';

type ClubProfileFormProps = {
  clubId: string;
  club: {
    id: string;
    name: string;
    sport: string;
    ground_lat: number | null;
    ground_lng: number | null;
    [k: string]: unknown;
  };
};

export function ClubProfileForm({ clubId, club }: ClubProfileFormProps) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const [form, setForm] = useState({
    name: (club.name as string) ?? '',
    short_name: (club.short_name as string) ?? '',
    sport: (club.sport as string) ?? '',
    location_address: (club.location_address as string) ?? '',
    location_city: (club.location_city as string) ?? '',
    location_postcode: (club.location_postcode as string) ?? '',
    ground_lat: club.ground_lat != null ? String(club.ground_lat) : '',
    ground_lng: club.ground_lng != null ? String(club.ground_lng) : '',
    primary_colour: (club.primary_colour as string) ?? '#00C853',
    secondary_colour: (club.secondary_colour as string) ?? '#0C1220',
  });

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const body: Record<string, unknown> = { ...form };
      if (body.ground_lat) body.ground_lat = parseFloat(body.ground_lat as string);
      else delete body.ground_lat;
      if (body.ground_lng) body.ground_lng = parseFloat(body.ground_lng as string);
      else delete body.ground_lng;

      const res = await fetch(`/api/club/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.success) {
        setMessage({ text: 'Profile saved', ok: true });
      } else {
        setMessage({ text: json.error ?? 'Save failed', ok: false });
      }
    } catch {
      setMessage({ text: 'Network error', ok: false });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="p9c-plate p9c-pad p9c" style={{ display: 'grid', gap: 16 }}>
      <div>
        <h2 className="p9c-h2">Club profile</h2>
        <p className="p9c-muted">Basic info, location, and club colours</p>
      </div>

      <div className="p9c-form">
        <div>
          <label className="p9c-label" htmlFor="cp-name">Club name</label>
          <input id="cp-name" className="p9c-field" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Fairwick CC" />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-short_name">Short name</label>
          <input id="cp-short_name" className="p9c-field" value={form.short_name} onChange={(e) => set('short_name', e.target.value)} placeholder="e.g. HCC" maxLength={20} />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-sport">Sport</label>
          <input id="cp-sport" className="p9c-field" value={form.sport} onChange={(e) => set('sport', e.target.value)} placeholder="Cricket" />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-location_address">Address</label>
          <input id="cp-location_address" className="p9c-field" value={form.location_address} onChange={(e) => set('location_address', e.target.value)} placeholder="123 Pitch Lane" />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-location_city">City</label>
          <input id="cp-location_city" className="p9c-field" value={form.location_city} onChange={(e) => set('location_city', e.target.value)} placeholder="Manchester" />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-location_postcode">Postcode</label>
          <input id="cp-location_postcode" className="p9c-field" value={form.location_postcode} onChange={(e) => set('location_postcode', e.target.value)} placeholder="M1 2AB" maxLength={10} />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-ground_lat">Ground latitude</label>
          <input id="cp-ground_lat" className="p9c-field" value={form.ground_lat} onChange={(e) => set('ground_lat', e.target.value)} placeholder="53.4808" type="number" step="any" />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-ground_lng">Ground longitude</label>
          <input id="cp-ground_lng" className="p9c-field" value={form.ground_lng} onChange={(e) => set('ground_lng', e.target.value)} placeholder="-2.2426" type="number" step="any" />
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-primary_colour">Primary colour</label>
          <div className="p9c-colour">
            <input type="color" aria-label="Primary colour picker" value={form.primary_colour} onChange={(e) => set('primary_colour', e.target.value)} />
            <input id="cp-primary_colour" className="p9c-field" value={form.primary_colour} onChange={(e) => set('primary_colour', e.target.value)} maxLength={7} />
          </div>
        </div>
        <div>
          <label className="p9c-label" htmlFor="cp-secondary_colour">Secondary colour</label>
          <div className="p9c-colour">
            <input type="color" aria-label="Secondary colour picker" value={form.secondary_colour} onChange={(e) => set('secondary_colour', e.target.value)} />
            <input id="cp-secondary_colour" className="p9c-field" value={form.secondary_colour} onChange={(e) => set('secondary_colour', e.target.value)} maxLength={7} />
          </div>
        </div>
      </div>

      <div className="p9c-actions">
        <button type="button" className="p9c-btn primary" disabled={saving} onClick={handleSave}>
          {saving ? 'Saving…' : 'Save profile'}
        </button>
        {message && <p className="p9c-status" data-kind={message.ok ? 'ok' : 'err'} role="status">{message.text}</p>}
      </div>
    </section>
  );
}
