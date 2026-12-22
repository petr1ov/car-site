export const CAR_ASSETS = {
  heroDay: '/src/assets/images/car_hero_day_1797776731316.jpg',
  heroNight: '/src/assets/images/car_hero_night_v2_1797780036624.jpg',
  doorsOpen: '/src/assets/images/car_doors_open_v3_1797780672603.jpg',
  cabinEntry: '/src/assets/images/car_cabin_entry_v2_1797780672307.jpg',
  cabinCockpit: '/src/assets/images/car_cabin_cockpit_v2_1797780674031.jpg',
  wheelDetail: '/src/assets/images/car_wheel_detail_1797776742166.jpg',
} as const;

export interface ScrollChapter {
  id: string;
  index: string;
  label: string;
  title: string;
  description: string;
  targetProgress: number;
  range: [number, number];
  specs: { label: string; value: string }[];
}

export const SCROLL_CHAPTERS: ScrollChapter[] = [
  {
    id: 'horizon',
    index: '01',
    label: 'Горизонт',
    title: 'Силуэт, рождённый потоком',
    description:
      'Низкий центр тяжести, цельный карбоновый монокок и скульптурная линия крыши растворяются на фоне прибрежного хребта.',
    targetProgress: 0.02,
    range: [0, 0.27],
    specs: [
      { label: 'Коэффициент Cx', value: '0.26' },
      { label: 'Высота кузова', value: '1 118 мм' },
    ],
  },
  {
    id: 'night',
    index: '02',
    label: 'Ночной свет',
    title: 'Лазерная матрица сумерек',
    description:
      'С наступлением темноты активируются узкие светодиодные лезвия с дальностью 600 метров и адаптивная подсветка поворотов.',
    targetProgress: 0.38,
    range: [0.27, 0.50],
    specs: [
      { label: 'Дальность света', value: '600 м' },
      { label: 'Мощность V12', value: '780 л.с.' },
    ],
  },
  {
    id: 'doors',
    index: '03',
    label: 'Двери',
    title: 'Диэдральный подъём',
    description:
      'Электрогидравлические двери-бабочки поднимаются на 68°, открывая широкий карбоновый порог и тёплое освещение кокпита.',
    targetProgress: 0.60,
    range: [0.50, 0.74],
    specs: [
      { label: 'Угол открытия', value: '68°' },
      { label: 'Масса двери', value: '11.4 кг' },
    ],
  },
  {
    id: 'cabin',
    index: '04',
    label: 'Салон',
    title: 'Архитектура кокпита',
    description:
      'Камера переходит за порог — прямо на место пилота. Кованый карбон, коньячная кожа Nappa, титановые тумблеры и прямой взгляд на серпантин.',
    targetProgress: 0.94,
    range: [0.74, 1.0],
    specs: [
      { label: 'Отделка', value: 'Nappa / Карбон' },
      { label: 'Дисплей', value: 'OLED 12.6"' },
    ],
  },
];

export interface CabinHotspot {
  id: string;
  xPercent: number;
  yPercent: number;
  title: string;
  subtitle: string;
  detail: string;
}

export const CABIN_HOTSPOTS: CabinHotspot[] = [
  {
    id: 'wheel',
    xPercent: 49.5,
    yPercent: 68,
    title: 'Руль из кованого карбона',
    subtitle: 'Масса 940 г · Алкантара',
    detail:
      'Сплющенный нижний сектор, встроенные селекторы режимов движения и фрезерованные титановые лепестки переключения передач.',
  },
  {
    id: 'cluster',
    xPercent: 50,
    yPercent: 53,
    title: 'Цифровой кластер OLED',
    subtitle: '120 Гц · Антибликовое стекло',
    detail:
      'Контрастная телеметрия оборотов, выбранной передачи и температуры шин без лишних визуальных отвлечений на ночной трассе.',
  },
  {
    id: 'console',
    xPercent: 76,
    yPercent: 74,
    title: 'Титановая консоль управления',
    subtitle: 'ЧПУ-фрезеровка · Тактильный клик',
    detail:
      'Физические переключатели климата, подъёма передней оси и трековой стабилизации с калиброванным усилием нажатия.',
  },
  {
    id: 'windshield',
    xPercent: 50,
    yPercent: 27,
    title: 'Панорамное остекление',
    subtitle: 'Акустический триплекс',
    detail:
      'Стойки минимальной толщины из высокомодульного углеволокна обеспечивают широкий обзор апексов на ночном серпантине.',
  },
];

export interface AmbientMode {
  id: 'amber' | 'titanium' | 'track';
  name: string;
  swatch: string;
  overlayStyle: string;
  tintOpacity: number;
}

export const CABIN_AMBIENT_MODES: AmbientMode[] = [
  {
    id: 'amber',
    name: 'Янтарь',
    swatch: '#D99B52',
    overlayStyle: 'radial-gradient(circle at 50% 72%, rgba(217,155,82,0.16), transparent 65%)',
    tintOpacity: 0.9,
  },
  {
    id: 'titanium',
    name: 'Титан',
    swatch: '#94A3B8',
    overlayStyle: 'radial-gradient(circle at 50% 72%, rgba(148,163,184,0.22), rgba(15,23,42,0.12) 70%)',
    tintOpacity: 1,
  },
  {
    id: 'track',
    name: 'Трек',
    swatch: '#C84B31',
    overlayStyle: 'radial-gradient(circle at 50% 72%, rgba(200,75,49,0.24), transparent 68%)',
    tintOpacity: 1,
  },
];

export interface PaintOption {
  id: string;
  name: string;
  code: string;
  swatch: string;
  priceDelta: number;
  filter: string;
}

export const EXTERIOR_PAINTS: PaintOption[] = [
  {
    id: 'obsidian',
    name: 'Обсидиан матовый',
    code: 'VN-01',
    swatch: '#1B1D21',
    priceDelta: 0,
    filter: 'saturate(1) brightness(1) hue-rotate(0deg)',
  },
  {
    id: 'titanium',
    name: 'Титановый графит',
    code: 'VN-04',
    swatch: '#525864',
    priceDelta: 480000,
    filter: 'saturate(0.75) brightness(1.12) contrast(1.04)',
  },
  {
    id: 'emerald',
    name: 'Ночной изумруд',
    code: 'VN-07',
    swatch: '#18362E',
    priceDelta: 690000,
    filter: 'hue-rotate(115deg) saturate(1.12) brightness(0.98)',
  },
  {
    id: 'bronze',
    name: 'Бронзовый базальт',
    code: 'VN-11',
    swatch: '#4A392B',
    priceDelta: 740000,
    filter: 'sepia(0.32) saturate(1.15) brightness(1.02)',
  },
];

export interface TrimOption {
  id: string;
  name: string;
  material: string;
  swatch: string;
  priceDelta: number;
  filter: string;
}

export const INTERIOR_TRIMS: TrimOption[] = [
  {
    id: 'cognac',
    name: 'Коньячная Nappa',
    material: 'Кожа ручной выделки и матовый карбон',
    swatch: '#9E5E32',
    priceDelta: 0,
    filter: 'saturate(1) brightness(1)',
  },
  {
    id: 'anthracite',
    name: 'Антрацит Alcantara',
    material: 'Трековая замша и тёмный титан',
    swatch: '#272A30',
    priceDelta: 350000,
    filter: 'saturate(0.32) contrast(1.08) brightness(0.95)',
  },
  {
    id: 'sandstone',
    name: 'Тёплый песок',
    material: 'Светлая анилиновая кожа и сатиновая бронза',
    swatch: '#C2A88B',
    priceDelta: 520000,
    filter: 'sepia(0.18) brightness(1.09) saturate(0.82)',
  },
];

export const PERFORMANCE_METRICS = [
  { value: '2.7 с', label: 'Разгон 0–100 км/ч', detail: 'С системой Launch Control' },
  { value: '342 км/ч', label: 'Максимальная скорость', detail: 'В режиме V-Max Aero' },
  { value: '1 340 кг', label: 'Сухая масса', detail: 'Монокок из препрег-карбона' },
  { value: '48 шт.', label: 'Лимитированный выпуск', detail: 'Ручная сборка по предзаказу' },
] as const;

export const ENGINEERING_BLOCKS = [
  {
    index: '01',
    title: 'Атмосферный V12 и осевой электромотор',
    metric: '780 л.с. · 9 200 об/мин',
    body: 'Рабочий объём 6.5 литра дополнен компактным электроприводом на трансмиссии для мгновенного отклика без турбозадержек.',
  },
  {
    index: '02',
    title: 'Карбоновый монокок и подвеска Push-Rod',
    metric: '52 000 Н·м/град',
    body: 'Горизонтальные амортизаторы с электронным управлением жёсткостью поддерживают ровный клиренс при перегрузках до 2.1 G.',
  },
  {
    index: '03',
    title: 'Активная аэродинамика кузова',
    metric: '410 кг при 250 км/ч',
    body: 'Передние заслонки днища и выдвижное антикрыло перестраивают баланс прижимной силы за 120 миллисекунд.',
  },
] as const;
