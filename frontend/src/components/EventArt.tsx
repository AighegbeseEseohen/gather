// AI-found events rarely come with good images, so each category gets
// its own generated cover in the Gather palette.

const ART: Record<string, { bg: string; fg: string; accent: string; shape: "rings" | "dots" | "arches" | "stripes" }> = {
  music: { bg: "#5A0F1C", fg: "#F7C8C0", accent: "#2FA37A", shape: "rings" },
  tech: { bg: "#0F3D2E", fg: "#9BE3C4", accent: "#F7C8C0", shape: "dots" },
  business: { bg: "#2A0810", fg: "#E9B8A0", accent: "#2FA37A", shape: "stripes" },
  arts: { bg: "#F7C8C0", fg: "#5A0F1C", accent: "#2FA37A", shape: "arches" },
  food: { bg: "#B8432F", fg: "#FBF7F0", accent: "#F2C14E", shape: "dots" },
  nightlife: { bg: "#1A0509", fg: "#2FA37A", accent: "#F7C8C0", shape: "rings" },
  faith: { bg: "#FBF7F0", fg: "#5A0F1C", accent: "#C9A227", shape: "arches" },
  sports: { bg: "#2FA37A", fg: "#FBF7F0", accent: "#5A0F1C", shape: "stripes" },
  comedy: { bg: "#F2C14E", fg: "#5A0F1C", accent: "#2FA37A", shape: "dots" },
  fashion: { bg: "#7A1C2E", fg: "#F7C8C0", accent: "#FBF7F0", shape: "arches" },
  education: { bg: "#E4F2EA", fg: "#0F3D2E", accent: "#5A0F1C", shape: "stripes" },
  community: { bg: "#1F6B51", fg: "#F7C8C0", accent: "#FBF7F0", shape: "rings" },
};

export function EventArt({ category, seed, label }: { category: string; seed: number; label?: string }) {
  const a = ART[category] ?? ART.community;
  const r = (n: number) => ((seed * 9301 + n * 49297) % 233280) / 233280; // stable pseudo-random

  return (
    <svg className="event-art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="240" fill={a.bg} />
      {a.shape === "rings" &&
        [0, 1, 2, 3].map((i) => (
          <circle key={i} cx={260 + r(i) * 80} cy={120} r={40 + i * 34} fill="none" stroke={i % 2 ? a.accent : a.fg} strokeOpacity={0.55 - i * 0.1} strokeWidth={10} />
        ))}
      {a.shape === "dots" &&
        Array.from({ length: 36 }).map((_, i) => (
          <circle key={i} cx={200 + (i % 6) * 34} cy={20 + Math.floor(i / 6) * 38} r={4 + r(i) * 10} fill={i % 5 === 0 ? a.accent : a.fg} opacity={0.7} />
        ))}
      {a.shape === "arches" &&
        [0, 1, 2].map((i) => (
          <path key={i} d={`M ${180 + i * 70} 240 v -${90 + r(i) * 60} a 35 35 0 0 1 70 0 v ${90 + r(i) * 60} z`} fill={i === 1 ? a.accent : a.fg} opacity={0.75} />
        ))}
      {a.shape === "stripes" &&
        Array.from({ length: 7 }).map((_, i) => (
          <rect key={i} x={170 + i * 34} y={-40} width={16} height={340} fill={i % 3 === 0 ? a.accent : a.fg} opacity={0.6} transform={`rotate(${18 + r(1) * 10} 300 120)`} />
        ))}
      {label && (
        <text x="24" y="212" fill={a.fg} fontFamily="Fraunces, serif" fontStyle="italic" fontSize="30">
          {label}
        </text>
      )}
    </svg>
  );
}
