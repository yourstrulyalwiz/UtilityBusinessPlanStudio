const base = import.meta.env.BASE_URL;

export default function Cover() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-navy font-body">
      <svg viewBox="0 0 40 40" className="absolute -left-[12vw] -bottom-[30vh] w-[60vw] h-[60vw]" fill="none"><circle cx="20" cy="20" r="17" stroke="#1ED3D9" strokeOpacity="0.35" strokeWidth="0.4" /><path d="M20 20L33 20M20 20L26.5 31.26M20 20L13.5 31.26M20 20L7 20M20 20L13.5 8.74M20 20L26.5 8.74" stroke="#1ED3D9" strokeOpacity="0.3" strokeWidth="0.3" /></svg>
      <div className="absolute inset-y-0 right-0 w-[46vw] bg-deep" />
      <div className="absolute left-[6vw] top-[8vh] flex items-center gap-[1.2vw]">
        <img src={`${base}brand-hub.svg`} crossOrigin="anonymous" alt="Studio hub symbol" className="w-[4.2vw] h-[4.2vw]" />
        <span className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-mutedlight">Business Plan Studio</span>
      </div>
      <div className="absolute left-[6vw] top-[26vh] w-[40vw]">
        <h1 className="text-[4.4vw] leading-[1.05] font-extrabold tracking-tight text-light" style={{ textWrap: "balance" }}>Urban Water and Sanitation Service Optimization</h1>
        <p className="mt-[2.4vh] text-[2.6vw] font-bold text-cyan">Business Plan Studio</p>
        <p className="mt-[4vh] text-[2vw] leading-snug text-mutedlight" style={{ textWrap: "pretty" }}>A guided digital tool for building, reviewing and sharing utility business plans</p>
      </div>
      <div className="absolute left-[6vw] bottom-[8vh] flex items-center gap-[1.2vw]">
        <span className="h-[1.2vh] w-[3vw] bg-cyan" />
        <span className="text-[1.8vw] font-semibold text-light">Implementation proposal · Pilot Q1 2027</span>
      </div>
      <div className="absolute right-[4vw] top-[20vh] w-[46vw] rounded-[0.8vw] overflow-hidden border border-line shadow-2xl shadow-black/40 aspect-[1600/872]">
        <img src={`${base}studio-portfolio.jpg`} crossOrigin="anonymous" alt="Business Plan Studio portfolio screen" className="w-full h-full object-cover object-bottom" />
      </div>
      <div className="absolute right-[4vw] bottom-[8vh] flex gap-[0.8vw]">
        <span className="w-[1.2vw] h-[1.2vw] rounded-full bg-cyan" />
        <span className="w-[1.2vw] h-[1.2vw] rounded-full bg-lime" />
        <span className="w-[1.2vw] h-[1.2vw] rounded-full bg-orange" />
      </div>
    </div>
  );
}
