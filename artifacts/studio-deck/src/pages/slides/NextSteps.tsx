const base = import.meta.env.BASE_URL;

export default function NextSteps() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-navy font-body">
      <svg viewBox="0 0 40 40" className="absolute -right-[12vw] -bottom-[30vh] w-[60vw] h-[60vw]" fill="none"><circle cx="20" cy="20" r="17" stroke="#1ED3D9" strokeOpacity="0.35" strokeWidth="0.4" /><path d="M20 20L33 20M20 20L26.5 31.26M20 20L13.5 31.26M20 20L7 20M20 20L13.5 8.74M20 20L26.5 8.74" stroke="#1ED3D9" strokeOpacity="0.3" strokeWidth="0.3" /></svg>
      <img src={`${base}brand-hub.svg`} crossOrigin="anonymous" alt="Studio hub symbol" className="absolute right-[10vw] top-[16vh] w-[22vw] h-[22vw]" />
      <div className="absolute left-[6vw] top-[8vh]">
        <p className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-mutedlight">Business Plan Studio</p>
        <h2 className="mt-[1.2vh] text-[5.6vw] font-black tracking-tight text-light">Next steps</h2>
      </div>
      <div className="absolute left-[6vw] w-[50vw] top-[38vh] flex flex-col gap-[3.4vh]">
        <div className="flex items-center gap-[1.6vw]"><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-cyan" /><p className="text-[2.4vw] font-semibold text-light">Confirm pilot utility and focal point</p></div>
        <div className="flex items-center gap-[1.6vw]"><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-lime" /><p className="text-[2.4vw] font-semibold text-light">Agree data request and timeline</p></div>
        <div className="flex items-center gap-[1.6vw]"><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-orange" /><p className="text-[2.4vw] font-semibold text-light">Set up user accounts and access</p></div>
        <div className="flex items-center gap-[1.6vw]"><span className="w-[1.2vw] h-[1.2vw] rounded-full bg-cyan" /><p className="text-[2.4vw] font-bold text-cyan">Kick off the pilot in Q1 2027</p></div>
      </div>
    </div>
  );
}
