import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-8 px-6 text-center">
      <p className="text-sm uppercase tracking-[0.4em] text-amber-300">Bingo convencional</p>
      <h1 className="font-display text-5xl font-black text-amber-50 sm:text-7xl">BINGO</h1>
      <p className="max-w-md text-emerald-100/80">
        Substitui globo, bolas, tábua e cartelas de papel. A Mesa sorteia; o jogador entra pelo QR Code.
      </p>
      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <Link to="/mesa" className="flex-1 rounded-2xl bg-amber-400 px-6 py-4 text-lg font-black text-emerald-950">
          Abrir a Mesa
        </Link>
        <Link to="/jogador" className="flex-1 rounded-2xl border border-amber-400/40 px-6 py-4 text-lg font-bold text-amber-100">
          Sou jogador
        </Link>
      </div>
      <div>
        <p>@by ebesaraujo@gmail.com</p>
      </div>
    </main>
  );
}
