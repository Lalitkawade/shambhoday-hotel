interface DeveloperFooterProps {
  subtitle?: string;
}

export function DeveloperFooter({ subtitle }: DeveloperFooterProps) {
  return (
    <footer className="no-print relative z-10 px-4 pb-4 pt-2 text-center text-[11px] font-medium text-[#7A5945]">
      {subtitle && <div className="mb-1">{subtitle}</div>}
      <div>
        Developed by{' '}
        <span className="font-bold text-[#4F2612]">LK Digital Solution</span>{' '}
        •{' '}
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
