// =============================================================================
// EssayAI — TypeScript типы (Firestore-совместимые)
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
  adminId?: string;    // если ручное начисление
  checkId?: string;    // если списание за проверку
  createdAt: Date;
}

// --- Проверка ---
export type CheckCategory = 'ielts' | 'toefl' | 'ege' | 'oge';
export type CheckType = 'writing' | 'speaking';
export type CheckStatus = 'pending' | 'processing' | 'done' | 'manual_review' | 'error';
export type AIModel = 'gpt-4o' | 'gemini-1.5-pro' | 'deepseek';

export interface Correction {
  original: string;
  corrected: string;
  explanation: string;
}

export interface CheckResult {
  score: number;
  breakdown: Record<string, number>;
  feedback: string;
  corrections: Correction[];
  aiModel: AIModel;
}

export interface Check {
  id?: string;
  userId: string;
  category: CheckCategory;
  type: CheckType;
  inputText?: string;
  audioUrl?: string;
  transcription?: string;
  imageUrl?: string;
  result?: CheckResult;
  coinsSpent: number;
  status: CheckStatus;
  createdAt: Date;
  completedAt?: Date;
  errorMessage?: string;
}

// --- AI Промпт (хранится в Firestore, редактируется в Админке) ---
export interface AIPrompt {
  id: string;           // 'ielts_writing' | 'ielts_speaking' | ...
  systemPrompt: string;
  criteria: string[];
  maxScore: number;
  updatedAt: Date;
  updatedBy: string;
}

// --- Системные настройки ---
export interface SystemSettings {
  id: 'ai_config';
  activeModel: AIModel;
  ocrModel: 'gemini' | 'google-vision';
  manualMode: boolean;
  freeMode: boolean;
  rateLimitPerHour: number;
  referralPartnerPercent: number;   // default: 15
  referralNewUserPercent: number;   // default: 10
  costWritingText: number;          // default: 1
  costWritingPhoto: number;         // default: 1.5
  costSpeaking: number;             // default: 2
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
export interface CheckRequest {
  userId: string;
  category: CheckCategory;
  type: CheckType;
  text?: string;
  audioBase64?: string;
  imageBase64?: string;
  initData?: string;   // Telegram WebApp initData
}

export interface CheckResponse {
  success: boolean;
  checkId?: string;
  result?: CheckResult;
  error?: string;
  coinsRemaining?: number;
}

export interface ApiError {
  error: string;
  code?: string;
}
