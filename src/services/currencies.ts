import env from '../env.js';
import { type CurrencyCode, CurrencyCodeSchema } from '../schemas/currencies.js';

interface ExchangeRateApiResponse {
  result: 'success' | 'error';
  conversion_rate?: number;
  conversion_result?: number;
  'error-type'?: string;
}

export const convertCurrency = async (
  amount: number,
  sourceCurrency: CurrencyCode,
  targetCurrency: CurrencyCode,
): Promise<number> => {
  CurrencyCodeSchema.parse(sourceCurrency);
  CurrencyCodeSchema.parse(targetCurrency);

  // If same currency, return the amount as-is
  if (sourceCurrency === targetCurrency) {
    return amount;
  }

  try {
    const url = `https://v6.exchangerate-api.com/v6/${env.EXCHANGE_RATE_API_KEY}/pair/${sourceCurrency}/${targetCurrency}/${amount}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`ExchangeRate-API request failed with status ${response.status}`);
    }

    const data = (await response.json()) as ExchangeRateApiResponse;

    if (data.result === 'error') {
      const errorType = data['error-type'] || 'unknown-error';
      throw new Error(`Currency conversion failed: ${errorType}`);
    }

    if (data.conversion_result === undefined) {
      throw new Error('Invalid response from ExchangeRate-API: missing conversion_result');
    }

    return data.conversion_result;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to convert currency: unknown error occurred');
  }
};
