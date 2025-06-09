import React from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ROUTES } from '@/lib/constants';
import { VideoIcon, BriefcaseIcon } from 'lucide-react';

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
        className="flex-1 py-6 px-8 border-2 border-[#6A8D8D] rounded-lg bg-white hover:bg-[#6A8D8D] hover:text-white transition-all duration-200 flex items-center justify-center text-xl font-semibold text-[#6A8D8D] shadow-md hover:shadow-lg"
        whileTap={{ scale: 0.85 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        <VideoIcon className="w-6 h-6 mr-3" />
        I'm Talent
      </motion.button>
      
      <motion.button
        onClick={navigateToClientRegister}
        className="flex-1 py-6 px-8 bg-[#6A8D8D] rounded-lg hover:bg-[#FFA500] transition-all duration-200 flex items-center justify-center text-xl font-semibold text-white shadow-md hover:shadow-lg border-2 border-[#6A8D8D] hover:border-[#FFA500]"
        whileTap={{ scale: 0.85 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        <BriefcaseIcon className="w-6 h-6 mr-3" />
        I'm a Client
      </motion.button>
    </div>
  );
};

export default AccountTypeSelector;