import { useState, useEffect } from 'react';
import {
  Truck,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  MapPin,
} from 'lucide-react';
import {
  fetchTcsConfigApi,
  updateTcsConfigApi,
  testTcsAuthApi,
  fetchTcsCitiesApi,
  getAuthToken,
} from '../../../../api/adminApi';
import './TcsMasterConfigCard.css';

const DEFAULT_TCS_CONFIG = {
  env: 'sandbox',
  clientId: '',
  clientSecret: '',
  username: '',
  password: '',
  accountNo: '',
  shipperName: 'Trusify Marketplace',
  shipperCityCode: 'LHE',
  shipperCityName: 'Lahore',
  shipperAddress: 'Trusify Fulfillment Hub, Gulberg III, Lahore',
  shipperMobile: '03001234567',
};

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

export default function TcsMasterConfigCard({ onShowToast }) {
  const [config, setConfig] = useState(DEFAULT_TCS_CONFIG);
  const [cities, setCities] = useState(FALLBACK_CITIES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authResult, setAuthResult] = useState(null);

  useEffect(() => {
    let active = true;
    const loadTcsMaster = async () => {
      setLoading(true);
      try {
        const [citiesRes, cfgRes] = await Promise.allSettled([
          fetchTcsCitiesApi(),
          getAuthToken() ? fetchTcsConfigApi() : Promise.resolve(null),
        ]);
        if (!active) return;
        if (citiesRes.status === 'fulfilled' && Array.isArray(citiesRes.value?.cities)) {
          setCities(citiesRes.value.cities);
        }
        if (cfgRes.status === 'fulfilled' && cfgRes.value?.tcsConfig) {
          setConfig({
            ...DEFAULT_TCS_CONFIG,
            ...cfgRes.value.tcsConfig,
          });
        }
      } catch {
        // Keep default fallback form state
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTcsMaster();
    return () => {
      active = false;
    };
  }, []);

  const handleFieldChange = (field, value) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  const handleCitySelect = (code) => {
    const found = cities.find((c) => c.citycode === code);
    const titleName = found
      ? found.cityname.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase())
      : code;
    setConfig((prev) => ({
      ...prev,
      shipperCityCode: code,
      shipperCityName: titleName,
    }));
  };

  const handleSaveConfig = async () => {
    if (!getAuthToken()) {
      onShowToast?.('Sign in as Super Admin to save TCS Master credentials.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const res = await updateTcsConfigApi(config);
      if (res?.tcsConfig) {
        setConfig({ ...DEFAULT_TCS_CONFIG, ...res.tcsConfig });
      }
      onShowToast?.(res?.message || 'TCS Express configuration saved.', 'success');
    } catch (err) {
      onShowToast?.(err.message || 'Failed to save TCS configuration.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleTestAuth = async () => {
    if (!getAuthToken()) {
      onShowToast?.('Sign in as Super Admin to test live TCS tokens.', 'warning');
      return;
    }
    setTesting(true);
    setAuthResult(null);
    try {
      const res = await testTcsAuthApi(config);
      setAuthResult({
        ok: true,
        mode: res.mode,
        environment: res.environment,
        message: res.message,
      });
      onShowToast?.(res.message, res.mode === 'live' ? 'success' : 'warning');
    } catch (err) {
      setAuthResult({
        ok: false,
        mode: 'error',
        message: err.message || 'TCS Authentication failed.',
      });
      onShowToast?.(err.message || 'TCS authentication test failed.', 'danger');
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="tcs-master-card" aria-label="TCS Express & COD Rider API Configuration">
      <header className="tcs-master-card__head">
        <div>
          <div className="tcs-master-card__title-row">
            <Truck size={18} className="tcs-master-card__icon" />
            <h3>TCS Express E-Com API v1.0 &amp; Master Shipper</h3>
            <span
              className={`tcs-env-badge ${
                config.env === 'production' ? 'is-prod' : 'is-sandbox'
              }`}
            >
              {config.env === 'production' ? 'Production Live' : 'Sandbox UAT'}
            </span>
          </div>
          <p>
            Two-step Bearer + E-Com Access Token gateway (`devconnect.tcscourier.com` / `ociconnect.tcscourier.com`) shared by all vendors
          </p>
        </div>

        <div className="tcs-env-switch" role="group" aria-label="TCS Environment">
          <button
            type="button"
            className={`tcs-env-switch__btn ${config.env === 'sandbox' ? 'is-active' : ''}`}
            onClick={() => handleFieldChange('env', 'sandbox')}
          >
            Sandbox
          </button>
          <button
            type="button"
            className={`tcs-env-switch__btn ${config.env === 'production' ? 'is-active' : ''}`}
            onClick={() => handleFieldChange('env', 'production')}
          >
            Production
          </button>
        </div>
      </header>

      <div className="tcs-master-card__grid">
        <label className="tcs-field">
          <span className="tcs-field__label">
            <KeyRound size={12} /> Client ID (`clientid`)
          </span>
          <input
            type="text"
            className="tcs-field__input"
            placeholder="e.g. 205659575"
            value={config.clientId}
            onChange={(e) => handleFieldChange('clientId', e.target.value)}
            disabled={loading}
          />
        </label>

        <label className="tcs-field">
          <span className="tcs-field__label">
            <KeyRound size={12} /> Client Secret (`clientsecret`)
          </span>
          <div className="tcs-secret-wrap">
            <input
              type={showSecret ? 'text' : 'password'}
              className="tcs-field__input"
              placeholder="Provided by TCS API team"
              value={config.clientSecret}
              onChange={(e) => handleFieldChange('clientSecret', e.target.value)}
              disabled={loading}
            />
            <button
              type="button"
              className="tcs-eye-btn"
              onClick={() => setShowSecret((p) => !p)}
              aria-label="Toggle client secret"
            >
              {showSecret ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </label>

        <label className="tcs-field">
          <span className="tcs-field__label">
            <ShieldCheck size={12} /> E-Com Username (`username`)
          </span>
          <input
            type="text"
            className="tcs-field__input"
            placeholder="TCS Envio username"
            value={config.username}
            onChange={(e) => handleFieldChange('username', e.target.value)}
            disabled={loading}
          />
        </label>

        <label className="tcs-field">
          <span className="tcs-field__label">
            <ShieldCheck size={12} /> E-Com Password (`password`)
          </span>
          <div className="tcs-secret-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              className="tcs-field__input"
              placeholder="TCS Envio password"
              value={config.password}
              onChange={(e) => handleFieldChange('password', e.target.value)}
              disabled={loading}
            />
            <button
              type="button"
              className="tcs-eye-btn"
              onClick={() => setShowPassword((p) => !p)}
              aria-label="Toggle password"
            >
              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </label>

        <label className="tcs-field">
          <span className="tcs-field__label">TCS Account Number (`tcsaccount`)</span>
          <input
            type="text"
            className="tcs-field__input"
            placeholder="e.g. 04011K1"
            value={config.accountNo}
            onChange={(e) => handleFieldChange('accountNo', e.target.value)}
            disabled={loading}
          />
        </label>

        <label className="tcs-field">
          <span className="tcs-field__label">Master Shipper Name (`shippername`)</span>
          <input
            type="text"
            className="tcs-field__input"
            placeholder="Trusify Marketplace"
            value={config.shipperName}
            onChange={(e) => handleFieldChange('shipperName', e.target.value)}
            disabled={loading}
          />
        </label>

        <label className="tcs-field">
          <span className="tcs-field__label">
            <MapPin size={12} /> Hub City (`citycode`)
          </span>
          <select
            className="tcs-field__input"
            value={config.shipperCityCode}
            onChange={(e) => handleCitySelect(e.target.value)}
            disabled={loading}
          >
            {cities.map((c) => (
              <option key={c.citycode} value={c.citycode}>
                {c.cityname} ({c.citycode})
              </option>
            ))}
          </select>
        </label>

        <label className="tcs-field">
          <span className="tcs-field__label">Hub Mobile (`0300xxxxxxx`)</span>
          <input
            type="text"
            className="tcs-field__input"
            placeholder="03001234567"
            value={config.shipperMobile}
            onChange={(e) => handleFieldChange('shipperMobile', e.target.value)}
            disabled={loading}
          />
        </label>

        <label className="tcs-field tcs-field--full">
          <span className="tcs-field__label">Master Shipper Hub Address (`address1`)</span>
          <input
            type="text"
            className="tcs-field__input"
            placeholder="Trusify Fulfillment Hub, Gulberg III, Lahore"
            value={config.shipperAddress}
            onChange={(e) => handleFieldChange('shipperAddress', e.target.value)}
            disabled={loading}
          />
        </label>
      </div>

      {authResult && (
        <div
          className={`tcs-auth-status ${
            authResult.ok && authResult.mode === 'live'
              ? 'is-live'
              : authResult.ok
              ? 'is-fallback'
              : 'is-error'
          }`}
          role="status"
        >
          {authResult.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{authResult.message}</span>
        </div>
      )}

      <div className="tcs-master-card__actions">
        <button
          type="button"
          className="tcs-btn tcs-btn--test"
          onClick={handleTestAuth}
          disabled={testing || loading}
        >
          {testing ? <Loader2 size={14} className="tcs-spin" /> : <ShieldCheck size={14} />}
          <span>{testing ? 'Verifying Tokens...' : 'Test TCS Auth Connection'}</span>
        </button>

        <button
          type="button"
          className="tcs-btn tcs-btn--save"
          onClick={handleSaveConfig}
          disabled={saving || loading}
        >
          <Save size={14} />
          <span>{saving ? 'Saving TCS Settings...' : 'Save TCS Config'}</span>
        </button>
      </div>
    </section>
  );
}
