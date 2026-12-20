export const IAP_STORES = [
  {
    id: 'bazaar',
    name: 'کافه‌بازار',
    shortName: 'بازار',
    badge: 'پرداخت امن بازار',
    currency: 'تومان',
    packageHint: 'Poolakey / CafeBazaar IAB'
  },
  {
    id: 'myket',
    name: 'مایکت',
    shortName: 'مایکت',
    badge: 'پرداخت امن مایکت',
    currency: 'تومان',
    packageHint: 'Myket IAB SDK'
  }
];

export const STORE_PRODUCTS = [
  {
    id: 'starter_pack',
    sku: {
      bazaar: 'bongahdar_starter_pack',
      myket: 'bongahdar_starter_pack'
    },
    type: 'starter',
    oneTime: true,
    badge: 'پیشنهاد ویژه شروع (یک‌بار)',
    title: 'استارترپک شروع حرفه‌ای',
    subtitle: 'جهش سریع سرمایه و پرسنل در روزهای اول',
    priceToman: 49000,
    priceLabel: '۴۹٬۰۰۰ تومان',
    oldPriceLabel: '۹۵٬۰۰۰ تومان',
    cashReward: 600,
    grantStaff: 'teaBoy',
    reputationDelta: 10,
    perks: [
      '+۶۰۰ میلیون سرمایه نقدی فوری',
      'استخدام رایگان آبدارچی (آقا حسین)',
      '+۱۰ امتیاز اعتبار بنگاه'
    ],
    icon: 'star'
  },
  {
    id: 'cash_pack_small',
    sku: {
      bazaar: 'bongahdar_cash_500m',
      myket: 'bongahdar_cash_500m'
    },
    type: 'cash',
    oneTime: false,
    badge: 'پرفروش',
    title: 'کیف پول کاسب',
    subtitle: '+۵۰۰ میلیون سرمایه نقدی فوری',
    priceToman: 39000,
    priceLabel: '۳۹٬۰۰۰ تومان',
    cashReward: 500,
    perks: ['واریز آنی ۵۰۰ میلیون تومان به حساب بنگاه'],
    icon: 'cash'
  },
  {
    id: 'cash_pack_mid',
    sku: {
      bazaar: 'bongahdar_cash_1500m',
      myket: 'bongahdar_cash_1500m'
    },
    type: 'cash',
    oneTime: false,
    badge: 'به‌صرفه‌تر (+۱۵٪ هدیه)',
    title: 'چمدان سرمایه‌دار',
    subtitle: '+۱٫۵ میلیارد سرمایه نقدی فوری',
    priceToman: 99000,
    priceLabel: '۹۹٬۰۰۰ تومان',
    cashReward: 1500,
    perks: ['واریز آنی ۱٫۵ میلیارد تومان برای خرید ماشین‌های رده‌بالا'],
    icon: 'cash'
  },
  {
    id: 'cash_pack_mega',
    sku: {
      bazaar: 'bongahdar_cash_4000m',
      myket: 'bongahdar_cash_4000m'
    },
    type: 'cash',
    oneTime: false,
    badge: 'ویژه اتوگالری‌ها',
    title: 'گاوصندوق اتوگالری',
    subtitle: '+۴ میلیارد سرمایه نقدی فوری',
    priceToman: 219000,
    priceLabel: '۲۱۹٬۰۰۰ تومان',
    cashReward: 4000,
    perks: ['واریز آنی ۴ میلیارد تومان برای فتح شهرهای جدید'],
    icon: 'cash'
  }
];

export function getStoreInfo(storeId) {
  return IAP_STORES.find((s) => s.id === storeId) || IAP_STORES[0];
}

export function getStoreProduct(productId) {
  return STORE_PRODUCTS.find((p) => p.id === productId) || null;
}

export function detectNativeBillingBridge(storeId) {
  if (typeof window === 'undefined') return null;

  if (storeId === 'bazaar') {
    if (window.BazaarIAB && typeof window.BazaarIAB.purchase === 'function') {
      return { kind: 'bazaar_js', purchase: (sku, payload) => window.BazaarIAB.purchase(sku, payload) };
    }
    if (window.AndroidBilling && typeof window.AndroidBilling.purchaseBazaar === 'function') {
      return { kind: 'android_bazaar', purchase: (sku, payload) => window.AndroidBilling.purchaseBazaar(sku, payload) };
    }
    if (window.Capacitor?.Plugins?.CafeBazaarBilling?.purchase) {
      return {
        kind: 'capacitor_bazaar',
        purchase: (sku, payload) => window.Capacitor.Plugins.CafeBazaarBilling.purchase({ sku, payload })
      };
    }
  }

  if (storeId === 'myket') {
    if (window.MyketIAB && typeof window.MyketIAB.purchase === 'function') {
      return { kind: 'myket_js', purchase: (sku, payload) => window.MyketIAB.purchase(sku, payload) };
    }
    if (window.AndroidBilling && typeof window.AndroidBilling.purchaseMyket === 'function') {
      return { kind: 'android_myket', purchase: (sku, payload) => window.AndroidBilling.purchaseMyket(sku, payload) };
    }
    if (window.Capacitor?.Plugins?.MyketBilling?.purchase) {
      return {
        kind: 'capacitor_myket',
        purchase: (sku, payload) => window.Capacitor.Plugins.MyketBilling.purchase({ sku, payload })
      };
    }
  }

  if (window.AndroidBilling && typeof window.AndroidBilling.purchase === 'function') {
    return {
      kind: 'android_generic',
      purchase: (sku, payload) => window.AndroidBilling.purchase(storeId, sku, payload)
    };
  }

  return null;
}

export async function launchStorePurchase(storeId, productId) {
  const store = getStoreInfo(storeId);
  const product = getStoreProduct(productId);
  if (!product) {
    return { ok: false, cancelled: false, reason: 'بسته انتخاب‌شده معتبر نیست.' };
  }

  const sku = product.sku?.[store.id] || product.id;
  const payload = JSON.stringify({
    productId: product.id,
    storeId: store.id,
    ts: Date.now()
  });

  const nativeBridge = detectNativeBillingBridge(store.id);
  if (nativeBridge) {
    try {
      const rawRes = await Promise.resolve(nativeBridge.purchase(sku, payload));
      const parsed = typeof rawRes === 'string' ? JSON.parse(rawRes) : (rawRes || {});
      if (parsed.success === false || parsed.cancelled) {
        return {
          ok: false,
          cancelled: !!parsed.cancelled,
          mode: 'native',
          storeId: store.id,
          sku,
          reason: parsed.message || 'پرداخت لغو شد.'
        };
      }
      return {
        ok: true,
        mode: 'native',
        storeId: store.id,
        sku,
        orderId: parsed.orderId || parsed.purchaseToken || `${store.id}_${Date.now()}`
      };
    } catch (err) {
      return {
        ok: false,
        cancelled: false,
        mode: 'native',
        storeId: store.id,
        sku,
        reason: err?.message || `خطا در ارتباط با درگاه ${store.name}`
      };
    }
  }

  return {
    ok: true,
    mode: 'preview',
    storeId: store.id,
    sku,
    orderId: `preview_${store.id}_${Date.now()}`
  };
}
