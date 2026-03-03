export default function Container({ children, className = "" }) {
  return (
    <div className={`mx-auto w-full max-w-5xl px-4 py-6 ${className}`}>
      {children}
    </div>
  );
}