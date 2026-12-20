import { useState } from 'react';
import {
  CAR_ASSETS,
  EXTERIOR_PAINTS,
  INTERIOR_TRIMS,
  type PaintOption,
  type TrimOption,
} from '../data/carData';

const BASE_PRICE_RUB = 42500000;

export interface SelectedBuild {
  paint: PaintOption;
  trim: TrimOption;
  totalPrice: number;
}

interface ConfiguratorSectionProps {
  selectedPaint: PaintOption;
  selectedTrim: TrimOption;
  onSelectPaint: (paint: PaintOption) => void;
  onSelectTrim: (trim: TrimOption) => void;
  onProceedToBooking: () => void;
}

function formatPriceRub(value: number): string {
  return new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
}

export function ConfiguratorSection({
  selectedPaint,
  selectedTrim,
  onSelectPaint,
  onSelectTrim,
  onProceedToBooking,
}: ConfiguratorSectionProps) {
  const [viewMode, setViewMode] = useState<'exterior' | 'doors' | 'interior'>('exterior');

  const totalPrice = BASE_PRICE_RUB + selectedPaint.priceDelta + selectedTrim.priceDelta;

  const previewSrc =
    viewMode === 'exterior'
      ? CAR_ASSETS.heroDay
      : viewMode === 'doors'
      ? CAR_ASSETS.doorsOpen
      : CAR_ASSETS.cabinCockpit;

  const previewFilter =
    viewMode === 'interior' ? selectedTrim.filter : selectedPaint.filter;

  return (
    <section
      id="configurator"
      className="border-t border-white/8 bg-[#0B0D11] py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-[#D99B52]">
              Индивидуальное ателье
            </p>
            <h2 className="mt-3 font-display text-4xl md:text-5xl font-semibold tracking-wide text-[#F8F5EE]">
              Соберите ваш VALEN GT
            </h2>
          </div>

          {/* Interactive View Switcher (segmented control) */}
          <div
            role="tablist"
            aria-label="Ракурс просмотра конфигурации"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#07080A] p-1 self-start md:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'exterior'}
              onClick={() => setViewMode('exterior')}
              className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'exterior'
                  ? 'bg-[#1D2028] text-white'
                  : 'text-[#9A968E] hover:text-white'
              }`}
            >
              Экстерьер
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'doors'}
              onClick={() => setViewMode('doors')}
              className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'doors'
                  ? 'bg-[#1D2028] text-white'
                  : 'text-[#9A968E] hover:text-white'
              }`}
            >
              Открытые двери
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'interior'}
              onClick={() => setViewMode('interior')}
              className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'interior'
                  ? 'bg-[#1D2028] text-white'
                  : 'text-[#9A968E] hover:text-white'
              }`}
            >
              Салон
            </button>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Preview Frame (7 cols) */}
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#07080A] lg:col-span-7 flex flex-col">
            <div className="relative aspect-[16/10] w-full flex-1 overflow-hidden">
              <img
                src={previewSrc}
                alt={`Конфигурация VALEN GT — ${selectedPaint.name}, салон ${selectedTrim.name}`}
                referrerPolicy="no-referrer"
                style={{ filter: previewFilter }}
                className="h-full w-full object-cover object-center transition-all duration-300"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#07080A]/90 to-transparent"
              />
              <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#D8D4CC]">
                <span>
                  Кузов: <strong className="font-semibold text-white">{selectedPaint.name}</strong>
                  <span aria-hidden="true" className="mx-2 text-white/30">
                    ·
                  </span>
                  Салон: <strong className="font-semibold text-white">{selectedTrim.name}</strong>
                </span>
                <span className="font-mono text-[#D99B52] tabular-nums">
                  {selectedPaint.code}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Controls (5 cols) */}
          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#101216] p-7 lg:col-span-5">
            <div className="space-y-8">
              {/* Exterior Paint Selector */}
              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold text-[#F8F5EE]">
                    01. Отделка кузова
                  </h3>
                  <span className="font-mono text-xs text-[#9D9990] tabular-nums">
                    {selectedPaint.priceDelta === 0
                      ? 'В базе'
                      : `+ ${formatPriceRub(selectedPaint.priceDelta)}`}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {EXTERIOR_PAINTS.map((paint) => {
                    const active = paint.id === selectedPaint.id;
                    return (
                      <button
                        key={paint.id}
                        type="button"
                        onClick={() => {
                          onSelectPaint(paint);
                          if (viewMode === 'interior') setViewMode('exterior');
                        }}
                        className={`flex items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D99B52] bg-white/[0.05] text-white'
                            : 'border-white/10 bg-[#0A0C0F] text-[#B8B4AC] hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-white/25"
                          style={{ backgroundColor: paint.swatch }}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold">
                            {paint.name}
                          </span>
                          <span className="block font-mono text-[11px] text-[#8D8980]">
                            {paint.code}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interior Trim Selector */}
              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold text-[#F8F5EE]">
                    02. Исполнение салона
                  </h3>
                  <span className="font-mono text-xs text-[#9D9990] tabular-nums">
                    {selectedTrim.priceDelta === 0
                      ? 'В базе'
                      : `+ ${formatPriceRub(selectedTrim.priceDelta)}`}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {INTERIOR_TRIMS.map((trim) => {
                    const active = trim.id === selectedTrim.id;
                    return (
                      <button
                        key={trim.id}
                        type="button"
                        onClick={() => {
                          onSelectTrim(trim);
                          setViewMode('interior');
                        }}
                        className={`flex w-full items-center gap-3.5 rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D99B52] bg-white/[0.05] text-white'
                            : 'border-white/10 bg-[#0A0C0F] text-[#B8B4AC] hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-white/25"
                          style={{ backgroundColor: trim.swatch }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold">{trim.name}</span>
                          <span className="block truncate text-[11px] text-[#8D8980]">
                            {trim.material}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pricing Summary & Action */}
            <div className="mt-8 border-t border-white/10 pt-6">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className="block text-xs text-[#9A968E]">
                    Ориентировочная стоимость
                  </span>
                  <span className="mt-1 block font-display text-3xl font-semibold tracking-wide text-white tabular-nums">
                    {formatPriceRub(totalPrice)}
                  </span>
                </div>
                <span className="text-xs text-[#A8A49B] text-right">
                  Срок сборки: 16 недель
                </span>
              </div>

              <button
                type="button"
                onClick={onProceedToBooking}
                className="mt-6 w-full rounded-md bg-[#D99B52] px-6 py-3.5 text-sm font-semibold text-[#0A0B0E] transition-colors hover:bg-[#E5AA63] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Зафиксировать конфигурацию
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
