export default function WhatIsNeeded() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-panel font-body text-ink">
      <div className="absolute right-0 top-0 bottom-0 w-[50vw] bg-navy" />
      <div className="absolute left-[6vw] top-[8vh]">
        <h2 className="text-[3.8vw] font-extrabold tracking-tight">What is needed</h2>
      </div>
      <div className="absolute left-[6vw] w-[40vw] top-[22vh]">
        <p className="text-[1.6vw] font-bold tracking-[0.12em] uppercase text-ink2">From the client</p>
        <div className="mt-[2vh] py-[2vh] border-t border-border">
          <p className="text-[2.4vw] font-extrabold">Data</p>
          <p className="mt-[0.4vh] text-[1.9vw] leading-tight text-ink2">Operational, commercial and financial records, tariff schedules, investment plans</p>
        </div>
        <div className="py-[2vh] border-t border-border">
          <p className="text-[2.4vw] font-extrabold">Focal point</p>
          <p className="mt-[0.4vh] text-[1.9vw] leading-tight text-ink2">A named counterpart to coordinate data and reviews</p>
        </div>
        <div className="py-[2vh] border-y border-border">
          <p className="text-[2.4vw] font-extrabold">Time</p>
          <p className="mt-[0.4vh] text-[1.9vw] leading-tight text-ink2">Staff availability for data entry, workshops and review</p>
        </div>
      </div>
      <div className="absolute left-[56vw] right-[6vw] top-[8vh]">
        <p className="text-[1.6vw] font-bold tracking-[0.12em] uppercase text-cyan">From the WB</p>
        <div className="mt-[3vh] py-[2.4vh] border-t border-line flex gap-[2vw]">
          <p className="w-[12vw] shrink-0 text-[2.4vw] font-extrabold text-light">Licences</p>
          <p className="text-[1.9vw] leading-snug text-mutedlight">Platform hosting and software</p>
        </div>
        <div className="py-[2.4vh] border-t border-line flex gap-[2vw]">
          <p className="w-[12vw] shrink-0 text-[2.4vw] font-extrabold text-light">Users</p>
          <p className="text-[1.9vw] leading-snug text-mutedlight">Accounts and roles for utility and WB staff</p>
        </div>
        <div className="py-[2.4vh] border-t border-line flex gap-[2vw]">
          <p className="w-[12vw] shrink-0 text-[2.4vw] font-extrabold text-light">Access</p>
          <p className="text-[1.9vw] leading-snug text-mutedlight">Secure sign-in and data permissions</p>
        </div>
        <div className="py-[2.4vh] border-y border-line flex gap-[2vw]">
          <p className="w-[12vw] shrink-0 text-[2.4vw] font-extrabold text-light">Support</p>
          <p className="text-[1.9vw] leading-snug text-mutedlight">Training, technical assistance and quality review</p>
        </div>
      </div>
    </div>
  );
}
