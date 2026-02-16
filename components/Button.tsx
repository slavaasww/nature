import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'icon';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  isLoading, 
  className = '', 
  ...props 
}) => {
  const baseStyle = "transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center font-medium";
  
  const variants = {
    primary: "bg-slate-900 text-white rounded-full h-14 px-8 shadow-lg hover:bg-slate-800",
    secondary: "bg-white text-slate-900 rounded-full h-12 px-6 shadow-sm border border-slate-200 hover:bg-slate-50",
    icon: "bg-white/90 backdrop-blur text-slate-900 rounded-full p-3 shadow-md hover:bg-white"
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${className}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ) : children}
    </button>
  );
};