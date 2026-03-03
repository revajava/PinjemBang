export default function StarRating({ value = 0, count = 0 }) {
  const filled = Math.round(Number(value) || 0);

  return (
    <div className="flex items-center gap-2">
      <div className="flex">
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            className={i < filled ? "text-brand-accent" : "text-slate-300"}
          >
            ★
          </span>
        ))}
      </div>
      <div className="text-xs text-slate-600">
        {count > 0 ? `${value}/5 (${count})` : "-"}
      </div>
    </div>
  );
}