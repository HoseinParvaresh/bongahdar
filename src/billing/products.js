// کاتالوگ مستقل از مارکت (بدون هیچ‌گونه نام یا کد اختصاصی فروشگاه‌های هدف)
// قیمت‌ها نمایش داده نمی‌شوند و در نسخه نیتیو مستقیماً از درگاه فعال دریافت می‌شوند.
export const STORE_PRODUCTS = [
  {
    id: 'starter_pack',
    sku: 'bongahdar_starter_pack',
    type: 'starter',
    oneTime: true,
    badge: 'پیشنهاد ویژه شروع • یک‌بار',
    title: 'استارترپک شروع طوفانی',
    subtitle: 'جهش سریع سرمایه، پرسنل و اعتبار در روزهای نخست',
    image: './assets/store/starter_pack.png',
    cashReward: 600,
    grantStaff: 'teaBoy',
    reputationDelta: 10,
    perks: [
      '+۶۰۰ میلیون سرمایه نقدی فوری',
      'استخدام رایگان آبدارچی (آقا حسین)',
      '+۱۰ امتیاز اعتبار بنگاه'
    ]
  },
  {
    id: 'cash_pack_small',
    sku: 'bongahdar_cash_500m',
    type: 'cash',
    oneTime: false,
    badge: 'شروع اقتصادی',
    title: 'کیف پول بندر',
    subtitle: 'مناسب برای شکار سریع ماشین‌های اقتصادی و روزمره',
    image: './assets/store/cash_pack_small.png',
    cashReward: 500,
    perks: ['واریز آنی ۵۰۰ میلیون تومان به حساب بنگاه']
  },
  {
    id: 'cash_pack_mid',
    sku: 'bongahdar_cash_1500m',
    type: 'cash',
    oneTime: false,
    badge: 'محبوب نمایشگاه‌داران',
    title: 'چمدان کاسب',
    subtitle: 'سرمایه آماده برای گسترش پارکینگ و خرید دنا و ۲۰۶',
    image: './assets/store/cash_pack_mid.png',
    cashReward: 1500,
    perks: ['واریز آنی ۱٫۵ میلیارد تومان به حساب بنگاه']
  },
  {
    id: 'cash_pack_mega',
    sku: 'bongahdar_cash_4000m',
    type: 'cash',
    oneTime: false,
    badge: 'ویژه اتوگالری‌ها',
    title: 'گاوصندوق اتوگالری',
    subtitle: 'سرمایه کلان برای فتح بازار سانتافه، تیگو و شهرهای جدید',
    image: './assets/store/cash_pack_mega.png',
    cashReward: 4000,
    perks: ['واریز آنی ۴ میلیارد تومان به حساب بنگاه']
  },
  {
    id: 'dealer_pro_pack',
    sku: 'bongahdar_dealer_pro',
    type: 'bundle',
    oneTime: true,
    badge: 'پک تخصصی • یک‌بار',
    title: 'پک حرفه‌ای مچ‌گیر',
    subtitle: 'ابزار کامل کارشناسی حرفه‌ای + سرمایه نقدی جهشی',
    image: './assets/store/dealer_pro_pack.png',
    cashReward: 1000,
    grantStaffList: ['diagScanner', 'expert'],
    reputationDelta: 10,
    perks: [
      '+۱ میلیارد سرمایه نقدی فوری',
      'دستگاه دیاگ و ضخامت‌سنج رایگان',
      'استخدام رایگان کارشناس ثابت',
      '+۱۰ امتیاز اعتبار بنگاه'
    ]
  }
];

export function getStoreProduct(productId) {
  return STORE_PRODUCTS.find((p) => p.id === productId) || null;
}

export function isOneTimeProductPurchased(billingState, product) {
  if (!product?.oneTime) return false;
  const list = Array.isArray(billingState?.purchasedOneTime) ? billingState.purchasedOneTime : [];
  if (list.includes(product.id)) return true;
  if (product.id === 'starter_pack' && billingState?.starterPackPurchased) return true;
  return false;
}
