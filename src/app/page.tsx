import Link from "next/link";

const cards = [
  {
    href: "/radar",
    title: "2D-радар",
    description: "Карта и список бортов в радиусе 150 км от вашей точки.",
  },
  {
    href: "/ar",
    title: "AR-режим",
    description: "Камера и датчик ориентации: подписи самолётов прямо на небе.",
  },
] as const;

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col gap-10">
      <header className="flex flex-col gap-4 pt-8">
        <span className="w-fit rounded-full border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-medium tracking-wide text-sky-300 uppercase">
          MVP
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">FlyRADAR</h1>
        <p className="max-w-2xl text-base text-slate-400 sm:text-lg">
          Наведите телефон на небо — и увидите самолёты, которые сейчас над вами. Данные о рейсах
          приходят с OpenSky Network, AR-слой рисуется в браузере.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group rounded-2xl border border-slate-800 bg-slate-900/40 p-5 transition hover:border-sky-500/50 hover:bg-slate-900"
          >
            <h2 className="text-lg font-medium text-white group-hover:text-sky-300">
              {card.title}
            </h2>
            <p className="mt-2 text-sm text-slate-400">{card.description}</p>
          </Link>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/20 p-5 text-sm text-slate-400">
        <h2 className="mb-3 text-sm font-medium tracking-wide text-slate-300 uppercase">
          Как это работает
        </h2>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Браузер запрашивает геолокацию и определяет ваш сектор неба.</li>
          <li>Серверный прокси забирает состояния бортов у OpenSky и кэширует их на 12 секунд.</li>
          <li>AR-слой пересчитывает пеленг и угол места каждого борта в экранные координаты.</li>
          <li>Без ключей OpenSky приложение работает в демо-режиме на сгенерированных рейсах.</li>
        </ol>
      </section>
    </main>
  );
}
