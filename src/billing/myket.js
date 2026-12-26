// آداپتور پرداخت درون‌برنامه‌ای اختصاصی مایکت (Myket Billing 2.3)
// این فایل فقط در خروجی بیلد مایکت باندل می‌شود.
import { getStoreProduct } from './products.js';

export const STORE_INFO = {
  id: 'myket',
  name: 'مایکت',
  shortName: 'مایکت',
  badge: 'پرداخت امن مایکت',
  sdkLabel: 'Myket Billing 2.3',
  bannerBg: '#eff6ff',
  accentColor: '#1d4ed8',
  logoSvg: `<svg viewBox="0 0 32 32"><rect x="4" y="4" width="24" height="24" rx="7" fill="#0284c7" stroke="#2b211a" stroke-width="2.2"/><path d="M9 21 V11 L16 17 L23 11 V21" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};

export function detectNativeBillingBridge() {
  if (typeof window === 'undefined') return null;

  if (window.MyketIAB && typeof window.MyketIAB.purchase === 'function') {
    return {
      kind: 'myket_js',
      purchase: (sku, payload) => window.MyketIAB.purchase(sku, payload)
    };
  }
  if (window.AndroidBilling && typeof window.AndroidBilling.purchaseMyket === 'function') {
    return {
      kind: 'android_myket',
      purchase: (sku, payload) => window.AndroidBilling.purchaseMyket(sku, payload)
    };
  }
  if (window.Capacitor?.Plugins?.MyketBilling?.purchase) {
    return {
      kind: 'capacitor_myket',
      purchase: (sku, payload) => window.Capacitor.Plugins.MyketBilling.purchase({ sku, payload })
    };
  }
  return null;
}

export async function launchStorePurchase(productId) {
  const product = getStoreProduct(productId);
  if (!product) {
    return { ok: false, cancelled: false, reason: 'بسته انتخاب‌شده معتبر نیست.' };
  }

  const sku = product.sku || product.id;
  const payload = JSON.stringify({
    productId: product.id,
    storeId: STORE_INFO.id,
    ts: Date.now()
  });

  const nativeBridge = detectNativeBillingBridge();
  if (nativeBridge) {
    try {
      const rawRes = await Promise.resolve(nativeBridge.purchase(sku, payload));
      const parsed = typeof rawRes === 'string' ? JSON.parse(rawRes) : (rawRes || {});
      if (parsed.success === false || parsed.cancelled) {
        return {
          ok: false,
          cancelled: !!parsed.cancelled,
          mode: 'native',
          storeId: STORE_INFO.id,
          sku,
          reason: parsed.message || 'پرداخت در مایکت لغو شد.'
        };
      }
      return {
        ok: true,
        mode: 'native',
        storeId: STORE_INFO.id,
        sku,
        orderId: parsed.purchaseToken || parsed.orderId || `myket_${Date.now()}`
      };
    } catch (err) {
      return {
        ok: false,
        cancelled: false,
        mode: 'native',
        storeId: STORE_INFO.id,
        sku,
        reason: err?.message || 'خطا در ارتباط با سرویس مایکت'
      };
    }
  }

  return {
    ok: true,
    mode: 'preview',
    storeId: STORE_INFO.id,
    sku,
    orderId: `preview_myket_${Date.now()}`
  };
}
