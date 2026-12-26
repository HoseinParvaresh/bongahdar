// آداپتور پرداخت درون‌برنامه‌ای اختصاصی کافه‌بازار (Poolakey 2.3.0)
// این فایل فقط در خروجی بیلد کافه‌بازار باندل می‌شود.
import { getStoreProduct } from './products.js';

export const STORE_INFO = {
  id: 'bazaar',
  name: 'کافه‌بازار',
  shortName: 'بازار',
  badge: 'پرداخت امن کافه‌بازار',
  sdkLabel: 'Poolakey 2.3.0',
  bannerBg: '#ecfdf5',
  accentColor: '#047857',
  logoSvg: `<svg viewBox="0 0 32 32"><rect x="4" y="4" width="24" height="24" rx="7" fill="#16a34a" stroke="#2b211a" stroke-width="2.2"/><path d="M11 12 H21 L22 22 H10 Z" fill="#ffffff" stroke="#2b211a" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.5 12 V10 A2.5 2.5 0 0 1 18.5 10 V12" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/></svg>`
};

export function detectNativeBillingBridge() {
  if (typeof window === 'undefined') return null;

  if (window.BazaarIAB && typeof window.BazaarIAB.purchase === 'function') {
    return {
      kind: 'bazaar_js',
      purchase: (sku, payload) => window.BazaarIAB.purchase(sku, payload)
    };
  }
  if (window.AndroidBilling && typeof window.AndroidBilling.purchaseBazaar === 'function') {
    return {
      kind: 'android_bazaar',
      purchase: (sku, payload) => window.AndroidBilling.purchaseBazaar(sku, payload)
    };
  }
  if (window.Capacitor?.Plugins?.CafeBazaarBilling?.purchase) {
    return {
      kind: 'capacitor_bazaar',
      purchase: (sku, payload) => window.Capacitor.Plugins.CafeBazaarBilling.purchase({ sku, payload })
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
          reason: parsed.message || 'پرداخت در کافه‌بازار لغو شد.'
        };
      }
      return {
        ok: true,
        mode: 'native',
        storeId: STORE_INFO.id,
        sku,
        orderId: parsed.purchaseToken || parsed.orderId || `bazaar_${Date.now()}`
      };
    } catch (err) {
      return {
        ok: false,
        cancelled: false,
        mode: 'native',
        storeId: STORE_INFO.id,
        sku,
        reason: err?.message || 'خطا در ارتباط با سرویس کافه‌بازار'
      };
    }
  }

  return {
    ok: true,
    mode: 'preview',
    storeId: STORE_INFO.id,
    sku,
    orderId: `preview_bazaar_${Date.now()}`
  };
}
