interface SealProps {
  label: string;
  tone: "changed" | "record" | "none";
  small?: boolean;
}

export function sealTone(label: string): "changed" | "record" | "none" {
  if (label === "Position changed") return "changed";
  if (label === "Consistent with the record") return "record";
  return "none";
}

export function Seal({ label, tone, small = false }: SealProps) {
  return (
    <span className={`seal seal-${tone}${small ? " seal-small" : ""}`}>
      <span className="seal-ring" aria-hidden={true} />
      {label}
    </span>
  );
}
