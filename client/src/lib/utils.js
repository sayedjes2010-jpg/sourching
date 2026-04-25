export const cn = (...classes) => classes.filter(Boolean).join(' ');

export const formatCurrency = (value, currency = 'USD') => {
  if (value == null) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(value);
};

export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const slugify = (text) =>
  text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').trim();

export const statusColors = {
  // Product statuses
  sourcing: 'bg-blue-50 text-blue-700 border-blue-200',
  sampling: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  active: 'bg-green-50 text-green-700 border-green-200',
  inactive: 'bg-slate-50 text-slate-600 border-slate-200',
  discontinued: 'bg-red-50 text-red-600 border-red-200',
  // Supplier statuses
  blacklisted: 'bg-red-50 text-red-700 border-red-200',
};

export const scoreColor = (score) => {
  if (!score) return 'text-slate-400';
  if (score >= 8) return 'text-green-600';
  if (score >= 5) return 'text-yellow-600';
  return 'text-red-500';
};

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CNY', 'JPY', 'AUD', 'CAD', 'CHF', 'HKD', 'SGD', 'KRW', 'INR', 'BDT', 'AED'];
export const COUNTRIES = [
  'Afghanistan','Albania','Algeria','Argentina','Australia','Austria','Bangladesh','Belgium','Brazil','Cambodia',
  'Canada','Chile','China','Colombia','Czech Republic','Denmark','Egypt','Ethiopia','Finland','France',
  'Germany','Ghana','Greece','Hong Kong','Hungary','India','Indonesia','Iran','Iraq','Ireland',
  'Israel','Italy','Japan','Jordan','Kenya','South Korea','Malaysia','Mexico','Morocco','Netherlands',
  'New Zealand','Nigeria','Norway','Pakistan','Peru','Philippines','Poland','Portugal','Romania','Russia',
  'Saudi Arabia','Singapore','South Africa','Spain','Sri Lanka','Sweden','Switzerland','Taiwan','Thailand',
  'Turkey','UAE','Ukraine','United Kingdom','United States','Vietnam','Others',
];
export const PAYMENT_TERMS = ['Net 30', 'Net 60', 'Net 90', 'COD', '50% Advance', '30% Advance', 'LC', 'Wire Transfer', 'PayPal'];

// China — all 34 provincial-level administrative divisions
export const CHINA_PROVINCES = [
  // Municipalities
  { value: 'Beijing',    label: 'Beijing · 北京',    sub: 'Municipality' },
  { value: 'Tianjin',   label: 'Tianjin · 天津',   sub: 'Municipality' },
  { value: 'Shanghai',  label: 'Shanghai · 上海',  sub: 'Municipality' },
  { value: 'Chongqing', label: 'Chongqing · 重庆', sub: 'Municipality' },
  // Provinces
  { value: 'Anhui',        label: 'Anhui · 安徽',        sub: 'Province' },
  { value: 'Fujian',       label: 'Fujian · 福建',       sub: 'Province' },
  { value: 'Gansu',        label: 'Gansu · 甘肃',        sub: 'Province' },
  { value: 'Guangdong',    label: 'Guangdong · 广东',    sub: 'Province' },
  { value: 'Guizhou',      label: 'Guizhou · 贵州',      sub: 'Province' },
  { value: 'Hainan',       label: 'Hainan · 海南',       sub: 'Province' },
  { value: 'Hebei',        label: 'Hebei · 河北',        sub: 'Province' },
  { value: 'Heilongjiang', label: 'Heilongjiang · 黑龙江', sub: 'Province' },
  { value: 'Henan',        label: 'Henan · 河南',        sub: 'Province' },
  { value: 'Hubei',        label: 'Hubei · 湖北',        sub: 'Province' },
  { value: 'Hunan',        label: 'Hunan · 湖南',        sub: 'Province' },
  { value: 'Jiangsu',      label: 'Jiangsu · 江苏',      sub: 'Province' },
  { value: 'Jiangxi',      label: 'Jiangxi · 江西',      sub: 'Province' },
  { value: 'Jilin',        label: 'Jilin · 吉林',        sub: 'Province' },
  { value: 'Liaoning',     label: 'Liaoning · 辽宁',     sub: 'Province' },
  { value: 'Qinghai',      label: 'Qinghai · 青海',      sub: 'Province' },
  { value: 'Shaanxi',      label: 'Shaanxi · 陕西',      sub: 'Province' },
  { value: 'Shandong',     label: 'Shandong · 山东',     sub: 'Province' },
  { value: 'Shanxi',       label: 'Shanxi · 山西',       sub: 'Province' },
  { value: 'Sichuan',      label: 'Sichuan · 四川',      sub: 'Province' },
  { value: 'Taiwan',       label: 'Taiwan · 台湾',       sub: 'Province' },
  { value: 'Yunnan',       label: 'Yunnan · 云南',       sub: 'Province' },
  { value: 'Zhejiang',     label: 'Zhejiang · 浙江',     sub: 'Province' },
  // Autonomous Regions
  { value: 'Guangxi',      label: 'Guangxi · 广西',           sub: 'Autonomous Region' },
  { value: 'Inner Mongolia', label: 'Inner Mongolia · 内蒙古', sub: 'Autonomous Region' },
  { value: 'Ningxia',      label: 'Ningxia · 宁夏',           sub: 'Autonomous Region' },
  { value: 'Tibet',        label: 'Tibet · 西藏',             sub: 'Autonomous Region' },
  { value: 'Xinjiang',     label: 'Xinjiang · 新疆',          sub: 'Autonomous Region' },
  // Special Administrative Regions
  { value: 'Hong Kong', label: 'Hong Kong · 香港', sub: 'SAR' },
  { value: 'Macau',     label: 'Macau · 澳门',     sub: 'SAR' },
];
