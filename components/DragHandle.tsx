'use client';

export default function DragHandle({
  onClick,
  className = '',
}: {
  onClick: (e: React.MouseEvent | React.KeyboardEvent) => void;
  className?: string;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Kapat"
      data-drag-handle="true"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e);
        }
      }}
      className={`group flex w-full cursor-pointer items-center justify-center py-2.5 ${className}`}
    >
      <span className="h-1.5 w-12 rounded-full bg-stone-300 transition-colors group-hover:bg-stone-400 group-active:bg-stone-400 dark:bg-white/25 dark:group-hover:bg-stone-500" />
    </div>
  );
}
