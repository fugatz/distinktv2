import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { QuestionnaireUserRole } from '@/types/questionnaire';

interface FormStateData {
  basicInfo?: any;
  professionalLinks?: any;
  creativeStyle?: any;
  projectPreferences?: any;
  workingStyle?: any;
  availability?: any;
  careerDevelopment?: any;
  openEnded?: any;
  integrations?: any;
}

interface FormStateContextType {
  formData: FormStateData;
  updateFormData: (section: string, data: any) => void;
  getFormData: (section: string) => any;
  clearFormData: () => void;
  initializeFormData: (initialData: any) => void;
}

const FormStateContext = createContext<FormStateContextType | undefined>(undefined);

interface FormStateProviderProps {
  children: ReactNode;
  role: QuestionnaireUserRole;
  initialData?: any;
}

export function FormStateProvider({ children, role, initialData }: FormStateProviderProps) {
  const [formData, setFormData] = useState<FormStateData>(() => {
    // Initialize with existing data if available
    return {
      basicInfo: initialData?.basicInfo || initialData,
      professionalLinks: initialData?.professionalLinks,
      creativeStyle: initialData?.creativeStyle || initialData?.creativestyle,
      projectPreferences: initialData?.projectPreferences || initialData?.projectpreferences,
      workingStyle: initialData?.workingStyle || initialData?.workingstyle,
      availability: initialData?.availability,
      careerDevelopment: initialData?.careerDevelopment || initialData?.careerdevelopment,
      openEnded: initialData?.openEnded || initialData?.openended,
      integrations: role === QuestionnaireUserRole.CREATOR ? initialData?.integrations : undefined,
    };
  });

  const updateFormData = useCallback((section: string, data: any) => {
    setFormData(prev => ({
      ...prev,
      [section]: { ...prev[section as keyof FormStateData], ...data }
    }));
  }, []);

  const getFormData = useCallback((section: string) => {
    return formData[section as keyof FormStateData] || {};
  }, [formData]);

  const clearFormData = useCallback(() => {
    setFormData({});
  }, []);

  const initializeFormData = useCallback((initialData: any) => {
    setFormData({
      basicInfo: initialData?.basicInfo || initialData,
      professionalLinks: initialData?.professionalLinks,
      creativeStyle: initialData?.creativeStyle || initialData?.creativestyle,
      projectPreferences: initialData?.projectPreferences || initialData?.projectpreferences,
      workingStyle: initialData?.workingStyle || initialData?.workingstyle,
      availability: initialData?.availability,
      careerDevelopment: initialData?.careerDevelopment || initialData?.careerdevelopment,
      openEnded: initialData?.openEnded || initialData?.openended,
      integrations: role === QuestionnaireUserRole.CREATOR ? initialData?.integrations : undefined,
    });
  }, [role]);

  const contextValue: FormStateContextType = {
    formData,
    updateFormData,
    getFormData,
    clearFormData,
    initializeFormData,
  };

  return (
    <FormStateContext.Provider value={contextValue}>
      {children}
    </FormStateContext.Provider>
  );
}

export function useFormState() {
  const context = useContext(FormStateContext);
  if (context === undefined) {
    throw new Error('useFormState must be used within a FormStateProvider');
  }
  return context;
}