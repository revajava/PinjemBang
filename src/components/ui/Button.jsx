export default function Button({
  children,
  className = "",
  variant = "primary", // primary | secondary | outline | danger
  ...props
}) {
  const base =
    "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed";

  const styles = {
    primary: "bg-brand-primary text-white hover:bg-brand-secondary",
    secondary: "bg-brand-secondary text-white hover:brightness-95",
    outline:
      "border border-brand-secondary bg-white text-brand-primary hover:bg-brand-base/40",
    danger: "bg-red-600 text-white hover:bg-red-500",
  };

  return (
    <button className={`${base} ${styles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}