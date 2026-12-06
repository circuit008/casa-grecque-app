export default function LogoMark({ size = 36, className = '' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 ${className}`}
      style={{ height: size }}
      data-testid="logo-mark"
    >
      <img
        src="/icons/icon-192.png"
        alt=""
        aria-hidden="true"
        style={{ width: Math.round(size * 0.68), height: Math.round(size * 0.68) }}
        className="shrink-0 rounded-md"
      />
      <img
        src="/icons/casa-grecque-wordmark.png"
        alt="Casa Grecque"
        style={{ height: Math.round(size * 0.62) }}
        className="w-auto"
      />
    </span>
  );
}
