import { useState, useEffect } from 'react';
import { Truck, MapPin, Phone, CheckCircle2, Building2, Loader2 } from 'lucide-react';
import {
  fetchTcsCities,
  fetchSellerTcsCostCenters,
  registerSellerTcsCostCenter,
} from '../../../../api/sellerApi';
import './TcsPickupCenterCard.css';

const FALLBACK_CITIES = [
  { citycode: 'LHE', cityname: 'LAHORE' },
  { citycode: 'KHI', cityname: 'KARACHI' },
  { citycode: 'ISB', cityname: 'ISLAMABAD' },
  { citycode: 'RWP', cityname: 'RAWALPINDI' },
  { citycode: 'FSD', cityname: 'FAISALABAD' },
  { citycode: 'MUX', cityname: 'MULTAN' },
  { citycode: 'PEW', cityname: 'PESHAWAR' },
  { citycode: 'SKT', cityname: 'SIALKOT' },
  { citycode: 'GUJ', cityname: 'GUJRANWALA' },
];

export default function TcsPickupCenterCard({
  vendorId,
  storeName,
  initialPickupAddress = '',
  onRegistered,
  onShowToast,
}) {
  const [cities, setCities] = useState(FALLBACK_CITIES);
  const [form, setForm] = useState({
    costcentercityname: 'LAHORE',
    costcentercode: '',
    costcentername: storeName || '',
    pickupaddress: initialPickupAddress || '',
    returnaddress: initialPickupAddress || '',
    phoneNumber: '',
  });
  const [registeredCode, setRegisteredCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [citiesRes, ccRes] = await Promise.allSettled([
          fetchTcsCities(),
          vendorId ? fetchSellerTcsCostCenters(vendorId) : Promise.resolve(null),
        ]);
        if (!active) return;
        if (citiesRes.status === 'fulfilled' && Array.isArray(citiesRes.value?.cities)) {
          setCities(citiesRes.value.cities);
        }
        if (ccRes.status === 'fulfilled' && ccRes.value?.vendorCostCenter) {
          const vc = ccRes.value.vendorCostCenter;
          setRegisteredCode(vc.costcentercode || '');
          setForm((prev) => ({
            ...prev,
            costcentercityname: (vc.pickupCityName || 'LAHORE').toUpperCase(),
            costcentercode: vc.costcentercode || prev.costcentercode,
            costcentername: storeName || prev.costcentername,
            pickupaddress: vc.pickupAddress || initialPickupAddress || prev.pickupaddress,
            returnaddress: vc.returnAddress || vc.pickupAddress || initialPickupAddress || prev.returnaddress,
            phoneNumber: vc.pickupMobile || prev.phoneNumber,
          }));
        }
      } catch {
        // Keep form defaults
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [vendorId, storeName, initialPickupAddress]);

  const handleRegisterCostCenter = async () => {
    if (!vendorId) {
      onShowToast?.('Sign in as a Seller to register your TCS Cost Center.');
      return;
    }
    if (!form.pickupaddress.trim() || form.pickupaddress.trim().length < 3) {
      onShowToast?.('Enter a valid pickup warehouse address (min 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerSellerTcsCostCenter(vendorId, form);
      const code = res?.costcentercode || '';
      setRegisteredCode(code);
      setForm((prev) => ({ ...prev, costcentercode: code }));
      onRegistered?.(res?.vendor);
      onShowToast?.(res?.message || `TCS Cost Center ${code} registered.`);
    } catch (err) {
      onShowToast?.(err.message || 'Failed to register TCS pickup cost center.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="tcs-pickup-card settings-card">
      <div className="tcs-pickup-card__head">
        <div>
          <div className="tcs-pickup-card__title-row">
            <Truck size={18} className="tcs-pickup-card__icon" />
            <h3>TCS Pickup Warehouse &amp; Cost Center (`costcentercode`)</h3>
            {registeredCode && (
              <span className="tcs-cc-active-pill">
                <CheckCircle2 size={12} />
                Code: {registeredCode}
              </span>
            )}
          </div>
          <p>
            Register your vendor pickup address with TCS Express (`POST /ecom/api/booking/createcostcentercode`) so riders collect COD &amp; Prepaid parcels automatically
          </p>
        </div>
      </div>

      <div className="tcs-pickup-grid">
        <label className="tcs-pickup-field">
          <span>
            <MapPin size={12} /> Pickup City (`costcentercityname`)
          </span>
          <select
            value={form.costcentercityname}
            onChange={(e) => setForm((p) => ({ ...p, costcentercityname: e.target.value }))}
          >
            {cities.map((c) => (
              <option key={c.citycode} value={c.cityname}>
                {c.cityname} ({c.citycode})
              </option>
            ))}
          </select>
        </label>

        <label className="tcs-pickup-field">
          <span>
            <Phone size={12} /> 11-Digit Pickup Mobile (`0300xxxxxxx`)
          </span>
          <input
            type="text"
            placeholder="03001234567"
            value={form.phoneNumber}
            onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
          />
        </label>

        <label className="tcs-pickup-field">
          <span>
            <Building2 size={12} /> Cost Center Name
          </span>
          <input
            type="text"
            placeholder="Store Warehouse Name"
            value={form.costcentername}
            onChange={(e) => setForm((p) => ({ ...p, costcentername: e.target.value }))}
          />
        </label>

        <label className="tcs-pickup-field">
          <span>Cost Center Code (auto-generated if blank)</span>
          <input
            type="text"
            placeholder="e.g. CC-LHE-101"
            value={form.costcentercode}
            onChange={(e) => setForm((p) => ({ ...p, costcentercode: e.target.value }))}
          />
        </label>

        <label className="tcs-pickup-field tcs-pickup-field--full">
          <span>Pickup Warehouse Address (`pickupaddress`)</span>
          <input
            type="text"
            placeholder="Plot 14, Industrial Estate, Kot Lakhpat, Lahore"
            value={form.pickupaddress}
            onChange={(e) => setForm((p) => ({ ...p, pickupaddress: e.target.value }))}
          />
        </label>

        <label className="tcs-pickup-field tcs-pickup-field--full">
          <span>Return-To-Origin Warehouse Address (`returnaddress`)</span>
          <input
            type="text"
            placeholder="Same as pickup warehouse if omitted"
            value={form.returnaddress}
            onChange={(e) => setForm((p) => ({ ...p, returnaddress: e.target.value }))}
          />
        </label>
      </div>

      <div className="tcs-pickup-card__footer">
        <button
          type="button"
          className="tcs-pickup-submit-btn"
          onClick={handleRegisterCostCenter}
          disabled={submitting}
        >
          {submitting ? <Loader2 size={14} className="tcs-pickup-spin" /> : <Truck size={14} />}
          <span>
            {submitting
              ? 'Registering Cost Center...'
              : registeredCode
              ? 'Update TCS Pickup Cost Center'
              : 'Register TCS Pickup Cost Center'}
          </span>
        </button>
      </div>
    </section>
  );
}
