const base = import.meta.env.BASE_URL;

export default function WhatItDoes() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-panel font-body text-ink">
      <div className="absolute left-[6vw] top-[8vh]">
        <p className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-ink2">The tool</p>
        <h2 className="mt-[1.2vh] text-[3.8vw] font-extrabold tracking-tight">What the tool does</h2>
      </div>
      <div className="absolute left-[6vw] top-[27vh] w-[40vw] flex flex-col gap-[1.8vh]">
        <div className="flex gap-[1.2vw]"><span className="mt-[1.3vh] w-[0.9vw] h-[0.9vw] shrink-0 rounded-full bg-cyan" /><p className="text-[2vw] leading-tight">Portfolio of utilities with a world map and latest activity</p></div>
        <div className="flex gap-[1.2vw]"><span className="mt-[1.3vh] w-[0.9vw] h-[0.9vw] shrink-0 rounded-full bg-cyan" /><p className="text-[2vw] leading-tight">Indicator baseline from editable source variables</p></div>
        <div className="flex gap-[1.2vw]"><span className="mt-[1.3vh] w-[0.9vw] h-[0.9vw] shrink-0 rounded-full bg-cyan" /><p className="text-[2vw] leading-tight">Three scenarios: Conservative, Base, Ambitious</p></div>
        <div className="flex gap-[1.2vw]"><span className="mt-[1.3vh] w-[0.9vw] h-[0.9vw] shrink-0 rounded-full bg-cyan" /><p className="text-[2vw] leading-tight">Tariff simulator: cash recovery with and without operational improvements</p></div>
        <div className="flex gap-[1.2vw]"><span className="mt-[1.3vh] w-[0.9vw] h-[0.9vw] shrink-0 rounded-full bg-cyan" /><p className="text-[2vw] leading-tight">Role-based review: editors submit, reviewers approve or return</p></div>
        <div className="flex gap-[1.2vw]"><span className="mt-[1.3vh] w-[0.9vw] h-[0.9vw] shrink-0 rounded-full bg-orange" /><p className="text-[2vw] leading-tight font-semibold">Missing data stays visible — never filled with assumptions</p></div>
      </div>
      <div className="absolute right-0 top-0 bottom-0 w-[48vw] bg-navy" />
      <div className="absolute right-[10vw] top-[7vh] w-[34vw]">
        <div className="rounded-[0.6vw] overflow-hidden border border-line shadow-2xl shadow-black/40 aspect-[1600/872]">
          <img src={`${base}studio-portfolio.jpg`} crossOrigin="anonymous" alt="Portfolio screen with world map" className="w-full h-full object-cover object-bottom" />
        </div>
        <p className="mt-[1.2vh] text-[1.5vw] text-mutedlight">Portfolio</p>
      </div>
      <div className="absolute right-[3vw] bottom-[7vh] w-[34vw]">
        <div className="rounded-[0.6vw] overflow-hidden border border-line shadow-2xl shadow-black/40 aspect-[1600/872]">
          <img src={`${base}studio-tariff.jpg`} crossOrigin="anonymous" alt="M6 tariff simulator screen" className="w-full h-full object-cover object-bottom" />
        </div>
        <p className="mt-[1.2vh] text-[1.5vw] text-mutedlight"><span className="font-mono text-cyan">M6</span> Tariff simulator</p>
      </div>
    </div>
  );
}
