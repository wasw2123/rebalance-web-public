import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripHorizontal } from "lucide-react";

interface SortableSectionProps {
  id: string;
  className?: string;
  children: React.ReactNode;
}

export function SortableSection({ id, className, children }: SortableSectionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : "auto",
    opacity: isDragging ? 0.8 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex flex-col ${className || ""}`}
    >
      <div
        {...attributes}
        {...listeners}
        className="absolute -top-6 left-1/2 -translate-x-1/2 cursor-grab text-muted-foreground opacity-0 transition-opacity hover:text-foreground active:cursor-grabbing group-hover:opacity-100 p-1 hidden lg:block"
        aria-label="Drag to reorder"
      >
        <GripHorizontal className="size-5" />
      </div>
      {children}
    </div>
  );
}
