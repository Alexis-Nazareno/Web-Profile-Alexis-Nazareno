export default function AdminFieldLabel({ children, id, required = false }) {
  return (
    <span id={id} className="relative mb-1.5 inline-flex max-w-full flex-wrap items-center gap-x-1 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#527068] transition-colors duration-200 group-hover/field:text-[#168e78] group-focus-within/field:text-[#168e78] dark:text-white/70 dark:group-hover/field:text-[#69e2c2] dark:group-focus-within/field:text-[#69e2c2]">
      <span>{children}</span>
      {required && (
        <span aria-label="required" className="text-[#d84a4a] dark:text-[#ff8c8c]">
          *
        </span>
      )}
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-0.5 w-5 rounded-full bg-gradient-to-r from-[#21b995] to-[#a5e5ce] transition-[width] duration-300 group-hover/field:w-full group-focus-within/field:w-full motion-reduce:transition-none dark:from-[#5be0bf] dark:to-[#a5e5ce]"
      />
    </span>
  );
}
