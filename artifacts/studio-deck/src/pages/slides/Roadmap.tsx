export default function Roadmap() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-navy font-body">
      <svg viewBox="0 0 40 40" className="absolute -left-[16vw] -top-[30vh] w-[50vw] h-[50vw]" fill="none"><circle cx="20" cy="20" r="17" stroke="#1ED3D9" strokeOpacity="0.35" strokeWidth="0.4" /><path d="M20 20L33 20M20 20L26.5 31.26M20 20L13.5 31.26M20 20L7 20M20 20L13.5 8.74M20 20L26.5 8.74" stroke="#1ED3D9" strokeOpacity="0.3" strokeWidth="0.3" /></svg>
      <div className="absolute left-[6vw] top-[8vh]">
        <p className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-mutedlight">The plan</p>
        <h2 className="mt-[1.2vh] text-[3.8vw] font-extrabold tracking-tight text-light">Implementation roadmap</h2>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[38vh] grid grid-cols-[1.25fr_1fr_1fr] gap-[0.6vw]">
        <div className="h-[2vh] bg-cyan rounded-l-full" />
        <div className="h-[2vh] bg-lime" />
        <div className="h-[2vh] bg-orange rounded-r-full" />
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[46vh] grid grid-cols-[1.25fr_1fr_1fr] gap-[2.4vw]">
        <div className="bg-cyan rounded-[0.6vw] p-[2.4vw] h-[40vh] flex flex-col">
          <p className="font-mono text-[1.6vw] font-bold text-navy">PHASE 1</p>
          <p className="mt-[1vh] text-[4vw] leading-none font-black tracking-tight text-navy">Pilot</p>
          <p className="mt-auto text-[3vw] font-extrabold text-navy">Q1 2027</p>
          <p className="mt-[1vh] text-[2vw] text-navy">with one utility</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[2.4vw] h-[40vh] flex flex-col">
          <p className="font-mono text-[1.6vw] font-bold text-lime">PHASE 2</p>
          <p className="mt-[1vh] text-[4vw] leading-none font-black tracking-tight text-light">Adjust</p>
          <p className="mt-auto text-[2vw] leading-snug text-light">Refine the tool based on pilot feedback</p>
          <p className="mt-[1.6vh] text-[1.6vw] font-semibold text-mutedlight">[timing to agree]</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[2.4vw] h-[40vh] flex flex-col">
          <p className="font-mono text-[1.6vw] font-bold text-orange">PHASE 3</p>
          <p className="mt-[1vh] text-[4vw] leading-none font-black tracking-tight text-light">Replicate</p>
          <p className="mt-auto text-[2vw] leading-snug text-light">Roll out to additional utilities</p>
          <p className="mt-[1.6vh] text-[1.6vw] font-semibold text-mutedlight">[timing to agree]</p>
        </div>
      </div>
    </div>
  );
}
