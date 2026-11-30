export default function WhyStudio() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-panel font-body text-ink">
      <div className="absolute left-[6vw] top-[8vh]">
        <p className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-ink2">The challenge</p>
        <h2 className="mt-[1.2vh] text-[3.8vw] font-extrabold tracking-tight">Why a business plan studio</h2>
      </div>
      <div className="absolute left-[6vw] top-[32vh] w-[46vw] flex flex-col">
        <div className="flex items-start gap-[1.6vw] py-[3vh] border-t border-border">
          <span className="mt-[1vh] w-[1.2vw] h-[1.2vw] shrink-0 rounded-full bg-orange" />
          <p className="text-[2.2vw] leading-snug font-medium" style={{ textWrap: "pretty" }}>Utility business plans are often built in disconnected spreadsheets and documents</p>
        </div>
        <div className="flex items-start gap-[1.6vw] py-[3vh] border-t border-border">
          <span className="mt-[1vh] w-[1.2vw] h-[1.2vw] shrink-0 rounded-full bg-orange" />
          <p className="text-[2.2vw] leading-snug font-medium">Data gaps and assumptions are hard to trace</p>
        </div>
        <div className="flex items-start gap-[1.6vw] py-[3vh] border-y border-border">
          <span className="mt-[1vh] w-[1.2vw] h-[1.2vw] shrink-0 rounded-full bg-orange" />
          <p className="text-[2.2vw] leading-snug font-medium" style={{ textWrap: "pretty" }}>Tariff and financial analysis is difficult to review and update</p>
        </div>
      </div>
      <div className="absolute right-0 top-0 bottom-0 w-[38vw] bg-navy flex flex-col justify-center px-[4vw]">
        <svg viewBox="0 0 40 40" className="absolute -right-[10vw] -top-[10vh] w-[34vw] h-[34vw]" fill="none"><circle cx="20" cy="20" r="17" stroke="#1ED3D9" strokeOpacity="0.35" strokeWidth="0.4" /><path d="M20 20L33 20M20 20L26.5 31.26M20 20L13.5 31.26M20 20L7 20M20 20L13.5 8.74M20 20L26.5 8.74" stroke="#1ED3D9" strokeOpacity="0.3" strokeWidth="0.3" /></svg>
        <span className="relative h-[1vh] w-[4vw] bg-cyan" />
        <p className="relative mt-[4vh] text-[3.2vw] leading-[1.15] font-bold text-light" style={{ textWrap: "balance" }}>The Studio brings data, analysis, review and outputs into one workflow</p>
      </div>
    </div>
  );
}
