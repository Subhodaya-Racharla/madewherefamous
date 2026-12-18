// Shows the real photo when one is uploaded; otherwise a warm illustrated placeholder.
const palettes: Record<string, [string, string, string]> = {
  Atreyapuram: ["#f6e7c8", "#e9c98d", "#b9822f"],
  Tapeswaram: ["#f7dcc2", "#e7a96b", "#a5521f"],
  Bandar: ["#f8e2b0", "#efbf4a", "#9b6a08"],
  Kakinada: ["#f4d6cf", "#e19b8a", "#9a3b2a"],
};

export function FoodArt({
  src,
  town,
  name,
  className = "",
  large = false,
  showTown = true,
}: {
  src?: string | null;
  town: string;
  name: string;
  className?: string;
  large?: boolean;
  showTown?: boolean;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} className={`object-cover ${className}`} loading="lazy" />;
  }
  const [bg, mid, deep] = palettes[town] ?? ["#f2e8d8", "#dcc7a5", "#8a6a3e"];
  return (
    <div
      role="img"
      aria-label={name}
      className={`relative overflow-hidden ${className}`}
      style={{ background: `radial-gradient(120% 90% at 20% 10%, ${bg} 0%, ${mid} 70%, ${deep} 140%)` }}
    >
      {/* layered sheets motif */}
      <svg viewBox="0 0 200 120" className="absolute inset-0 h-full w-full opacity-60" preserveAspectRatio="xMidYMid slice">
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M-10 ${70 + i * 9} C 40 ${58 + i * 9}, 90 ${82 + i * 9}, 210 ${64 + i * 9}`}
            fill="none"
            stroke={i % 2 ? "#fffaf0" : deep}
            strokeOpacity={i % 2 ? 0.8 : 0.25}
            strokeWidth={i % 2 ? 3 : 1.5}
          />
        ))}
      </svg>
      {showTown && (<span
        className={`absolute font-display italic text-white/90 drop-shadow ${
          large ? "bottom-3 left-4 text-4xl" : "left-2 top-1 text-base"
        }`}
      >
        {town}
      </span>)}
    </div>
  );
}
