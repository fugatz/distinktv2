import React from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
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
    window.scrollTo(0, 0);
  };

  const navigateToClientRegister = () => {
    navigate(ROUTES.REGISTER_CLIENT);
    window.scrollTo(0, 0);
  };

  return (
    <div className={`flex flex-col md:flex-row gap-4 w-full max-w-xl mx-auto ${className}`}>
      <motion.button
        onClick={navigateToDirectorRegister}
        className="flex-1 py-5 px-6 border border-[#6A8D8D] rounded-lg bg-transparent hover:bg-[#f9f7f3] transition-colors flex items-center justify-center text-xl font-medium text-gray-700"
        whileTap={{ scale: 0.85 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        <VideoIcon className="w-5 h-5 mr-2 text-[#6A8D8D]" />
        I'm Talent
      </motion.button>
      
      <motion.button
        onClick={navigateToClientRegister}
        className="flex-1 py-5 px-6 bg-[#6A8D8D] rounded-lg hover:bg-[#5a7a7a] transition-colors flex items-center justify-center text-xl font-medium text-white"
        whileTap={{ scale: 0.85 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        I'm a Client
      </motion.button>
    </div>
  );
};

export default AccountTypeSelector;