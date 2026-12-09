interface DeveloperFooterProps {
  subtitle?: string;
}

export function DeveloperFooter({ subtitle }: DeveloperFooterProps) {
  return (
    <footer className="no-print relative z-10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 text-center text-xs font-medium text-[#7A5945]">
      {subtitle && <div className="mb-1 text-[11px] opacity-85">{subtitle}</div>}
      <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/60 bg-white/45 px-3.5 py-1 backdrop-blur-md">
        <span>Developed by</span>
        <span className="font-bold text-[#4F2612]">LK Digital Solution</span>
        <span>•</span>
        <a
          href="tel:9270138287"
          className="font-bold text-[#A04E25] hover:underline"
        >
          9270138287
        </a>
      </div>
    </footer>
  );
}
