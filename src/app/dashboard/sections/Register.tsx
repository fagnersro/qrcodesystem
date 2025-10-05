'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth/AuthContext';
import { StoreService } from '@/lib/supabase/stores';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QRCodeDisplay } from '@/components/ui/qr-code-display';
import { 
  Store, 
  MapPin, 
  QrCode, 
  Plus, 
  CheckCircle, 
  AlertCircle,
  Building2
} from 'lucide-react';

interface FormData {
  name: string;
  address: string;
}

interface FormErrors {
  name?: string;
  address?: string;
  general?: string;
}

export default function Register() {
  const { user, loading: authLoading } = useAuth();
  const [formData, setFormData] = useState<FormData>({
    name: '',
    address: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdStore, setCreatedStore] = useState<{ id: string; name: string; address: string; qr_code: string } | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // Generate QR Code ID (UUID v4)
  const generateQRCode = (): string => {
    return crypto.randomUUID();
  };

  // Validate form data
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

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
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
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
  };

  // Handle input changes
  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };



  // Reset success state
  const resetSuccess = () => {
    setShowSuccess(false);
    setCreatedStore(null);
  };

  if (authLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto">
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            Autenticação Necessária
          </h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6">
            Faça login para cadastrar lojas.
          </p>
          <Button onClick={() => window.location.href = '/auth/login'}>
            Fazer Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-green-100 rounded-lg">
            <Building2 className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Cadastrar Loja</h1>
            <p className="text-gray-600">
              Adicione uma nova loja ao sistema e gere seu QR code
            </p>
          </div>
        </div>
      </div>

      {/* Success Message */}
      {showSuccess && createdStore && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <CardTitle className="text-green-800">Loja Criada com Sucesso!</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="font-semibold text-green-800 mb-2">Informações da Loja</h3>
                <div className="space-y-1 text-sm">
                  <p><strong>Nome:</strong> {createdStore.name}</p>
                  <p><strong>Endereço:</strong> {createdStore.address}</p>
                  <p><strong>ID:</strong> {createdStore.id}</p>
                </div>
              </div>
              
              <div>
                <h3 className="font-semibold text-green-800 mb-2">QR Code</h3>
                <QRCodeDisplay
                  qrCode={createdStore.qr_code}
                  storeName={createdStore.name}
                  size={128}
                  showControls={true}
                />
              </div>
            </div>
            
            <div className="flex gap-2 pt-4 border-t border-green-200">
              <Button
                onClick={() => window.location.href = `/store/${createdStore.id}`}
                className="bg-green-600 hover:bg-green-700"
              >
                <Store className="w-4 h-4 mr-2" />
                Ver Loja
              </Button>
              <Button
                variant="outline"
                onClick={resetSuccess}
                className="border-green-300 text-green-700 hover:bg-green-50"
              >
                Cadastrar Outra Loja
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Registration Form */}
      {!showSuccess && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Nova Loja
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* General Error */}
              {errors.general && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <p className="text-red-700 text-sm">{errors.general}</p>
                  </div>
                </div>
              )}

              {/* Store Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Nome da Loja *
                </label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                      errors.name ? 'border-red-300 bg-red-50' : 'border-gray-300'
                    }`}
                    placeholder="Ex: Loja Centro, Filial Norte..."
                    maxLength={255}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              {/* Store Address */}
              <div>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-2">
                  Endereço *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    rows={3}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none ${
                      errors.address ? 'border-red-300 bg-red-50' : 'border-gray-300'
                    }`}
                    placeholder="Rua das Flores, 123 - Centro - São Paulo - SP"
                    maxLength={500}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.address && (
                  <p className="mt-1 text-sm text-red-600">{errors.address}</p>
                )}
              </div>

              {/* QR Code Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <QrCode className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-blue-800 mb-1">QR Code</h3>
                    <p className="text-sm text-blue-700">
                      Um QR code único será gerado automaticamente para esta loja. 
                      Você poderá baixá-lo após o cadastro.
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex gap-3 pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Criando Loja...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Criar Loja
                    </>
                  )}
                </Button>
                
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormData({ name: '', address: '' })}
                  disabled={isSubmitting}
                  className="flex-shrink-0"
                >
                  Limpar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card className="bg-gray-50">
        <CardHeader>
          <CardTitle className="text-lg">Como usar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-xs font-semibold text-green-600">1</span>
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Preencha os dados</h3>
                <p className="text-sm text-gray-600">
                  Insira o nome e endereço completo da loja
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-xs font-semibold text-green-600">2</span>
              </div>
              <div>
                <h3 className="font-medium text-gray-900">QR Code gerado</h3>
                <p className="text-sm text-gray-600">
                  Um QR code único será criado automaticamente
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-xs font-semibold text-green-600">3</span>
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Baixe e imprima</h3>
                <p className="text-sm text-gray-600">
                  Baixe o QR code e coloque na loja para facilitar o acesso
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}