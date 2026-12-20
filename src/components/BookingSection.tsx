import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import type { PaintOption, TrimOption } from '../data/carData';

interface BookingSectionProps {
  selectedPaint: PaintOption;
  selectedTrim: TrimOption;
  totalPrice: number;
}

const SHOWROOMS = ['Москва — Кутузовский', 'Санкт-Петербург — Крестовский', 'Сочи — Автодром', 'Дубай — DIFC'];

export function BookingSection({
  selectedPaint,
  selectedTrim,
  totalPrice,
}: BookingSectionProps) {
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [showroom, setShowroom] = useState(SHOWROOMS[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const formattedPrice = new Intl.NumberFormat('ru-RU').format(totalPrice) + ' ₽';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedContact = contact.trim();

    if (trimmedName.length < 2) {
      setError('Пожалуйста, укажите ваше имя.');
      return;
    }

    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact);
    const digitsOnly = trimmedContact.replace(/\D/g, '');
    const looksLikePhone = digitsOnly.length >= 10;

    if (!looksLikeEmail && !looksLikePhone) {
      setError('Введите корректный номер телефона или адрес электронной почты.');
      return;
    }

    setError(null);
    setSubmitted(true);
  };

  return (
    <section
      id="booking"
      className="border-t border-white/8 bg-[#07080A] py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Editorial Statement */}
          <div className="lg:col-span-5">
            <p className="font-mono text-xs tracking-[0.2em] text-[#D99B52]">
              Закрытый показ
            </p>
            <h2 className="mt-3 font-display text-4xl md:text-5xl font-semibold tracking-wide text-[#F8F5EE]">
              Личное знакомство с VALEN GT
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A8A49B]">
              Оставьте заявку на индивидуальную презентацию и подбор материалов отделки
              с инженером ателье. Квота текущего производственного года ограничена 48
              автомобилями.
            </p>

            {/* Selected Configuration Summary */}
            <div className="mt-8 rounded-xl border border-white/10 bg-[#101216] p-6">
              <p className="text-xs font-medium text-[#9A968E]">
                Выбранная спецификация
              </p>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-white/8 pb-3">
                  <dt className="text-[#A8A49B]">Кузов</dt>
                  <dd className="font-medium text-white">
                    {selectedPaint.name} ({selectedPaint.code})
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-white/8 pb-3">
                  <dt className="text-[#A8A49B]">Салон</dt>
                  <dd className="font-medium text-white">{selectedTrim.name}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#A8A49B]">Оценка стоимости</dt>
                  <dd className="font-mono font-medium text-[#D99B52] tabular-nums">
                    {formattedPrice}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="rounded-xl border border-white/10 bg-[#101216] p-7 md:p-9 lg:col-span-7">
            {submitted ? (
              <div className="py-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D99B52]/40 bg-[#D99B52]/15 text-[#D99B52]">
                  <Check className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-display text-3xl font-semibold tracking-wide text-white">
                  Заявка принята
                </h3>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#C9C5BC]">
                  Благодарим, {fullName}. Персональный менеджер ателье свяжется с вами по
                  контакту <span className="text-white">{contact}</span> для согласования
                  времени показа в салоне «{showroom}».
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-[#9A968E]">
                  <span>Кузов: {selectedPaint.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>Салон: {selectedTrim.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#D99B52]">
                    {formattedPrice}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFullName('');
                    setContact('');
                  }}
                  className="mt-8 rounded-md border border-white/18 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#D99B52] hover:text-[#D99B52] cursor-pointer"
                >
                  Отправить новую заявку
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="block text-xs font-medium text-[#D0CCC3]"
                  >
                    Имя и фамилия
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Александр Волков"
                    className="mt-2 w-full rounded-md border border-white/12 bg-[#07080A] px-4 py-3 text-sm text-white placeholder-[#6A6760] focus:border-[#D99B52] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-contact"
                    className="block text-xs font-medium text-[#D0CCC3]"
                  >
                    Телефон или электронная почта
                  </label>
                  <input
                    id="booking-contact"
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="+7 (999) 123-45-67 или name@domain.ru"
                    className="mt-2 w-full rounded-md border border-white/12 bg-[#07080A] px-4 py-3 text-sm text-white placeholder-[#6A6760] focus:border-[#D99B52] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-showroom"
                    className="block text-xs font-medium text-[#D0CCC3]"
                  >
                    Ателье для закрытого показа
                  </label>
                  <select
                    id="booking-showroom"
                    value={showroom}
                    onChange={(e) => setShowroom(e.target.value)}
                    className="mt-2 w-full rounded-md border border-white/12 bg-[#07080A] px-4 py-3 text-sm text-white focus:border-[#D99B52] focus:outline-none"
                  >
                    {SHOWROOMS.map((city) => (
                      <option key={city} value={city} className="bg-[#0B0D11]">
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#E07A5F]">
                    {error}
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full rounded-md bg-[#D99B52] px-6 py-3.5 text-sm font-semibold text-[#0A0B0E] transition-colors hover:bg-[#E5AA63] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    Запросить приглашение на показ
                  </button>
                  <p className="mt-3 text-xs text-[#7E7A72]">
                    Нажимая кнопку, вы соглашаетесь на обработку контактных данных для
                    организации презентации.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
