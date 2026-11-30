export default function Modules() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-navy font-body">
      <svg viewBox="0 0 40 40" className="absolute -right-[14vw] -bottom-[40vh] w-[50vw] h-[50vw]" fill="none"><circle cx="20" cy="20" r="17" stroke="#1ED3D9" strokeOpacity="0.35" strokeWidth="0.4" /><path d="M20 20L33 20M20 20L26.5 31.26M20 20L13.5 31.26M20 20L7 20M20 20L13.5 8.74M20 20L26.5 8.74" stroke="#1ED3D9" strokeOpacity="0.3" strokeWidth="0.3" /></svg>
      <div className="absolute left-[6vw] top-[8vh]">
        <p className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-mutedlight">The structure</p>
        <h2 className="mt-[1.2vh] text-[3.8vw] font-extrabold tracking-tight text-light">Eight modules, one plan</h2>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[32vh] bottom-[10vh] grid grid-cols-4 grid-rows-2 gap-[1.6vw]">
        <div className="bg-card border border-line rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-cyan">M1</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-cyan" /></div>
          <p className="text-[2.1vw] leading-tight font-semibold text-light">Utility baseline</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-cyan">M2</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-lime" /></div>
          <p className="text-[2.1vw] leading-tight font-semibold text-light">Strategic direction</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-cyan">M3</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-orange" /></div>
          <p className="text-[2.1vw] leading-tight font-semibold text-light">Utility assessment</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-cyan">M4</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-green" /></div>
          <p className="text-[2.1vw] leading-tight font-semibold text-light">Goals, strategies & actions</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-cyan">M5</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-cyan" /></div>
          <p className="text-[2.1vw] leading-tight font-semibold text-light">Financial plan</p>
        </div>
        <div className="bg-cyan rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-navy">M6</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-navy" /></div>
          <p className="text-[2.1vw] leading-tight font-bold text-navy">Tariffs & affordability</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-cyan">M7</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-lime" /></div>
          <p className="text-[2.1vw] leading-tight font-semibold text-light">Implementation & monitoring</p>
        </div>
        <div className="bg-card border border-line rounded-[0.6vw] p-[1.8vw] flex flex-col justify-between">
          <div className="flex items-center justify-between"><span className="font-mono text-[1.8vw] font-bold text-cyan">M8</span><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-orange" /></div>
          <p className="text-[2.1vw] leading-tight font-semibold text-light">Review & outputs</p>
        </div>
      </div>
    </div>
  );
}
