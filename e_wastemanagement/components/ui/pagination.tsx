import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const Pagination = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  return <nav role="navigation" aria-label="pagination" className={cn("flex justify-center", className)} {...props} />;
};
Pagination.displayName = "Pagination";

const PaginationContent = React.forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(
  ({ className, ...props }, ref) => (
    <ul ref={ref} className={cn("flex items-center gap-2", className)} {...props} />
  )
);
PaginationContent.displayName = "PaginationContent";

const PaginationItem = React.forwardRef<HTMLLIElement, React.HTMLAttributes<HTMLLIElement>>(
  ({ className, ...props }, ref) => <li ref={ref} className={cn("", className)} {...props} />
);
PaginationItem.displayName = "PaginationItem";

interface PaginationControlProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  direction: "previous" | "next";
}

const PaginationControl = React.forwardRef<HTMLButtonElement, PaginationControlProps>(
  ({ direction, className, ...props }, ref) => {
    const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
    const label = direction === "previous" ? "Previous" : "Next";

    return (
      <Button
        ref={ref}
        variant="outline"
        size="icon"
        aria-label={label}
        className={cn("h-8 w-8", className)}
        {...props}
      >
        <Icon className="h-4 w-4" />
      </Button>
    );
  }
);
PaginationControl.displayName = "PaginationControl";

const PaginationPrevious = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  (props, ref) => <PaginationControl ref={ref} direction="previous" {...props} />
);
PaginationPrevious.displayName = "PaginationPrevious";

const PaginationNext = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  (props, ref) => <PaginationControl ref={ref} direction="next" {...props} />
);
PaginationNext.displayName = "PaginationNext";

export {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
};
