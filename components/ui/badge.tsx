import * as React from "react";

import { cn } from "@/lib/utils";

function Badge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-blue-400/30 bg-blue-400/10 px-2 py-0.5 text-xs font-medium text-blue-200",
        className
      )}
      {...props}
    />
  );
}

export { Badge };
