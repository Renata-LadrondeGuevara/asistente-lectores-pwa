export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5001'
    : `http://${window.location.hostname}:5001`);
    export const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BHVeGEvalwG5LTbFtPphITnNOdm6d5ICNrE-m_IEDkkI7nBW98_KHSkCvHo5jQhcH6CY7c5_Q02MWC6GmVeCr98';