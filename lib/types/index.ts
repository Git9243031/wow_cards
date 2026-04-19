// =============================================================================
// WowCardBot — TypeScript типы
// =============================================================================

// --- Пользователь ---
export interface User {
  telegramId: string;
  username?: string;
  firstName: string;
  lastName?: string;
  balance: number;
  totalSpent: number;
  referralCode: string;
  referredBy?: string;
  createdAt: Date;
  trialUsed: boolean;
  languageCode?: string;
  isPremium?: boolean;
}

// --- Транзакция (ledger-паттерн, immutable) ---
export type TransactionType = 'purchase' | 'spend' | 'bonus' | 'manual' | 'referral' | 'trial';

export interface Transaction {
  id?: string;
  userId: string;
  type: TransactionType;
  amount: number;      // > 0 = пополнение, < 0 = списание
  description: string;
  adminId?: string;
  generationId?: string;
  createdAt: Date;
}

// --- Генерация карточки товара ---
export type GenerationStatus = 'pending' | 'manual_review' | 'done' | 'error';

export interface GenerationResult {
  content: string;   // готовый текст карточки товара (от администратора)
}

export interface Generation {
  id?: string;
  userId: string;
  prompt: string;          // описание товара от пользователя
  imagePreview: string | null;  // base64 JPEG фото товара
  result: GenerationResult | null;
  coinsSpent: number;
  status: GenerationStatus;
  createdAt: Date;
  completedAt?: Date;
  errorMessage?: string;
}

// --- Системные настройки ---
export interface SystemSettings {
  id: 'ai_config';
  freeMode: boolean;
  costGeneration: number;      // default: 1
  rateLimitPerHour: number;
  referralPartnerPercent: number;
  referralNewUserPercent: number;
  adminTelegramId?: string;
}

// --- Тарифный план ---
export interface Plan {
  id: string;
  name: string;
  coins: number;
  priceUSD: number;
  priceRUB: number;
  starsPrice: number;
  active: boolean;
  isPopular?: boolean;
  description?: string;
}

// --- Платёж ---
export type PaymentMethod = 'yookassa' | 'stars';
export type PaymentStatus = 'pending' | 'succeeded' | 'canceled' | 'failed';

export interface Payment {
  id?: string;
  userId: string;
  planId: string;
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: PaymentStatus;
  externalId?: string;
  createdAt: Date;
  confirmedAt?: Date;
}

// --- API типы ---
export interface GenerationRequest {
  userId: string;
  prompt: string;
  imageBase64?: string;
  initData?: string;
}

export interface GenerationResponse {
  success: boolean;
  generationId?: string;
  status?: GenerationStatus;
  result?: GenerationResult;
  error?: string;
  coinsRemaining?: number;
}

export interface ApiError {
  error: string;
  code?: string;
}
