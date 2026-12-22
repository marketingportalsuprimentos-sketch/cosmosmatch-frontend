// src/services/api.ts
import axios, { AxiosError } from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api',
  withCredentials: true,
});

const redirectWithoutReloadLoop = (targetPath: string) => {
  if (window.location.pathname !== targetPath) {
    window.location.replace(targetPath);
  }
};

// Interceptor de REQUEST
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cosmosmatch_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Interceptor de RESPONSE
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Caso 1: Pagamento necessário (402) - Paywall
    if (error.response?.status === 402) {
      const errorData = error.response.data as { message?: string };
      console.warn(
        'PAYWALL INTERCEPTOR: Limite atingido. Redirecionando...',
        errorData?.message,
      );
      redirectWithoutReloadLoop('/premium');
    }
    // Caso 2: Email não verificado (403)
    else if (error.response?.status === 403) {
      const errorData = error.response.data as { message?: string };
      const verificationMessage =
        'Por favor, verifique o seu email para continuar a usar a aplicação.';

      const requestUrl = error.config?.url ?? '';
      const isVerificationFixUrl =
        requestUrl.endsWith('/auth/resend-verification-email') ||
        requestUrl.endsWith('/auth/update-unverified-email');

      if (errorData?.message === verificationMessage && !isVerificationFixUrl) {
        console.warn(
          'VERIFICATION INTERCEPTOR: Bloqueio de segurança. Redirecionando...',
        );
        redirectWithoutReloadLoop('/please-verify');
      }
    }

    return Promise.reject(error);
  },
);
