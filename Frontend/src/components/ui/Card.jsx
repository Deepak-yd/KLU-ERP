import React from 'react';
import { twMerge } from 'tailwind-merge';

const Card = React.forwardRef(({ children, className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      {...props}
      className={twMerge(
        "liquid-glass-card spatial-surface group/card overflow-hidden rounded-2xl border border-white/10 transition-[box-shadow,border-color,transform] duration-300",
        className
      )}
    >
      {children}
    </div>
  );
});

Card.displayName = 'Card';

export default Card;
