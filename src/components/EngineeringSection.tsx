import { CAR_ASSETS, ENGINEERING_BLOCKS, PERFORMANCE_METRICS } from '../data/carData';

interface EngineeringSectionProps {
  onExploreCabin: () => void;
}

export function EngineeringSection({ onExploreCabin }: EngineeringSectionProps) {
  return (
    <section
      id="engineering"
      className="relative border-t border-white/8 bg-[#07080A] py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        {/* Section Header */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.2em] text-[#D99B52]">
              Инженерия и динамика
            </p>
            <h2 className="mt-3 font-display text-4xl md:text-5xl font-semibold tracking-wide text-[#F8F5EE]">
              Конструкция без лишнего веса
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#A8A49B]">
            Каждая деталь шасси, тормозной системы и аэродинамики VALEN GT рассчитана
            на стабильность при скоростях свыше 300 км/ч и точную обратную связь на горных
            дорогах.
          </p>
        </div>

        {/* Asymmetric 2-Column Editorial Split (items-stretch for clean height balance) */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Dominant Visual Anchor: 7 cols */}
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#101216] lg:col-span-7 flex flex-col">
            <div className="relative min-h-[340px] flex-1">
              <img
                src={CAR_ASSETS.wheelDetail}
                alt="Кованый титановый диск VALEN GT с карбон-керамическим тормозным диском и бронзовым суппортом"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080A]/90 via-[#07080A]/20 to-transparent"
              />
              <div className="relative flex h-full flex-col justify-end p-7 md:p-8 lg:min-h-[480px]">
                <p className="font-mono text-xs text-[#D99B52] tabular-nums">
                  420 мм карбон-керамика · 6-поршневые моноблоки · Тормозной путь 31.2 м
                </p>
                <h3 className="mt-2 font-display text-2xl md:text-3xl font-semibold tracking-wide text-white">
                  Кованый титан и керамика
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#D4D0C8]">
                  Сверхлёгкие диски с центральной гайкой снижают неподрессоренную массу на
                  14.6 кг, а направленные карбоновые воздуховоды охлаждают суппорты при
                  серии жёстких торможений.
                </p>
              </div>
            </div>
          </div>

          {/* Stacked Editorial Specs: 5 cols */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            {ENGINEERING_BLOCKS.map((block) => (
              <article
                key={block.index}
                className="flex-1 rounded-xl border border-white/10 bg-[#101216] p-6 md:p-7 transition-colors duration-200 hover:border-white/20"
              >
                <div className="flex items-center justify-between gap-4 text-xs font-mono">
                  <span className="text-[#D99B52]">{block.index}.</span>
                  <span className="text-[#C9C5BC] tabular-nums">{block.metric}</span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-wide text-[#F8F5EE]">
                  {block.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A8A49B]">
                  {block.body}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Full-Width 4-Column Quantified Performance Strip */}
        <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-10 lg:grid-cols-4">
          {PERFORMANCE_METRICS.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <div className="font-display text-3xl md:text-4xl font-semibold tracking-wide text-[#F8F5EE] tabular-nums">
                {item.value}
              </div>
              <div className="text-sm font-medium text-[#D8D4CC]">{item.label}</div>
              <div className="text-xs text-[#8D8980]">{item.detail}</div>
            </div>
          ))}
        </div>

        {/* Return to Cabin Action */}
        <div className="mt-12 flex items-center justify-between border-t border-white/8 pt-8">
          <p className="text-sm text-[#9D9990]">
            Хотите ещё раз рассмотреть приборы, руль и подсветку кокпита?
          </p>
          <button
            type="button"
            onClick={onExploreCabin}
            className="rounded-md border border-white/18 px-5 py-2.5 text-xs font-semibold tracking-wide text-[#F8F5EE] transition-colors hover:border-[#D99B52] hover:text-[#D99B52] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Вернуться в салон
          </button>
        </div>
      </div>
    </section>
  );
}
