import React from 'react';
import { useLocation } from 'wouter';
import { ROUTES } from '@/lib/constants';
import { VideoIcon } from 'lucide-react';

interface AccountTypeSelectorProps {
  className?: string;
}

const AccountTypeSelector: React.FC<AccountTypeSelectorProps> = ({ 
  className = "" 
}) => {
  const [, navigate] = useLocation();

  const navigateToDirectorRegister = () => {
    navigate(ROUTES.REGISTER_DIRECTOR);
  };

  const navigateToClientRegister = () => {
    navigate(ROUTES.REGISTER_CLIENT);
  };

  return (
    <div className={`flex flex-col md:flex-row gap-4 w-full max-w-xl mx-auto ${className}`}>
      <button
        onClick={navigateToClientRegister}
        className="flex-1 py-5 px-6 bg-[#6A8D8D] rounded-lg hover:bg-[#5a7a7a] transition-colors flex items-center justify-center text-xl font-medium text-white"
      >
        I'm a Client
      </button>
      
      <button
        onClick={navigateToDirectorRegister}
        className="flex-1 py-5 px-6 border border-[#6A8D8D] rounded-lg bg-transparent hover:bg-[#f9f7f3] transition-colors flex items-center justify-center text-xl font-medium text-gray-700"
      >
        <VideoIcon className="w-5 h-5 mr-2 text-[#6A8D8D]" />
        I'm a Director
      </button>
    </div>
  );
};

export default AccountTypeSelector;