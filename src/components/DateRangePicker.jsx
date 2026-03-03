import { DayPicker } from "react-day-picker";

export default function DateRangePicker({ value, onChange, disabled = [] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <DayPicker
        mode="range"
        selected={value}
        onSelect={onChange}
        disabled={disabled}
        numberOfMonths={1}
        showOutsideDays
      />
      <div className="mt-2 text-xs text-slate-500">
        Pilih tanggal mulai dan selesai.
      </div>
    </div>
  );
}