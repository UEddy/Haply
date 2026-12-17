interface IconProps {
  size?: number;
}

export function PlayIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden={true}>
      <path d="M4 2.5 L13 8 L4 13.5 Z" fill="currentColor" />
    </svg>
  );
}

export function PauseIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden={true}>
      <rect x="3.5" y="2.5" width="3" height="11" fill="currentColor" />
      <rect x="9.5" y="2.5" width="3" height="11" fill="currentColor" />
    </svg>
  );
}

export function CopyIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden={true}>
      <rect x="5.5" y="5.5" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M3.5 10.5 H2.5 V2.5 H10.5 V3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function CheckIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden={true}>
      <path d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function ExternalIcon({ size = 12 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden={true}>
      <path d="M6.5 3.5 H12.5 V9.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M12.5 3.5 L5.5 10.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M9.5 12.5 H3.5 V6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function ChevronIcon({ size = 12, open = false }: IconProps & { open?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden={true}
     
      className={open ? "chevron is-open" : "chevron"}
    >
      <path d="M4 6 L8 10 L12 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ArrowIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden={true}>
      <path d="M3 12 H20" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M14.5 6.5 L20 12 L14.5 17.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
