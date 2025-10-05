import { useState, useCallback } from 'react';
import { StoreService } from '@/lib/supabase/stores';

interface StoreFormData {
  name: string;
  address: string;
}

interface StoreFormErrors {
  name?: string;
  address?: string;
  general?: string;
}

interface UseStoreRegistrationReturn {
  formData: StoreFormData;
  errors: StoreFormErrors;
  isSubmitting: boolean;
  createdStore: { id: string; name: string; address: string; qr_code: string } | null;
  showSuccess: boolean;
  setFormData: (data: StoreFormData) => void;
  setErrors: (errors: StoreFormErrors) => void;
  handleInputChange: (field: keyof StoreFormData, value: string) => void;
  validateForm: () => boolean;
  submitForm: () => Promise<void>;
  resetForm: () => void;
  resetSuccess: () => void;
}

export function useStoreRegistration(): UseStoreRegistrationReturn {
  const [formData, setFormData] = useState<StoreFormData>({
    name: '',
    address: '',
  });
  const [errors, setErrors] = useState<StoreFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdStore, setCreatedStore] = useState<{ id: string; name: string; address: string; qr_code: string } | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // Generate QR Code ID (UUID v4)
  const generateQRCode = useCallback((): string => {
    return crypto.randomUUID();
  }, []);

  // Validate form data
  const validateForm = useCallback((): boolean => {
    const newErrors: StoreFormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome da loja é obrigatório';
    } else if (formData.name.length > 255) {
      newErrors.name = 'Nome deve ter no máximo 255 caracteres';
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Endereço é obrigatório';
    } else if (formData.address.length > 500) {
      newErrors.address = 'Endereço deve ter no máximo 500 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Handle input changes
  const handleInputChange = useCallback((field: keyof StoreFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear field error when user starts typing
    setErrors(prev => {
      if (prev[field]) {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      }
      return prev;
    });
  }, []);

  // Submit form
  const submitForm = useCallback(async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const qrCode = generateQRCode();
      
      const result = await StoreService.createStore({
        name: formData.name.trim(),
        address: formData.address.trim(),
        qr_code: qrCode,
      });

      if (result.success && result.data) {
        setCreatedStore(result.data);
        setShowSuccess(true);
        setFormData({ name: '', address: '' });
      } else {
        setErrors({ general: result.error || 'Erro ao criar loja' });
      }
    } catch (error) {
      console.error('Error creating store:', error);
      setErrors({ 
        general: error instanceof Error ? error.message : 'Erro inesperado ao criar loja' 
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, validateForm, generateQRCode]);

  // Reset form
  const resetForm = useCallback(() => {
    setFormData({ name: '', address: '' });
    setErrors({});
  }, []);

  // Reset success state
  const resetSuccess = useCallback(() => {
    setShowSuccess(false);
    setCreatedStore(null);
  }, []);

  return {
    formData,
    errors,
    isSubmitting,
    createdStore,
    showSuccess,
    setFormData,
    setErrors,
    handleInputChange,
    validateForm,
    submitForm,
    resetForm,
    resetSuccess,
  };
}