import { z } from 'zod';

const ISO_4217_CURRENCY_CODES = [
  'USD', // US Dollar
  'EUR', // Euro
  'GBP', // British Pound
  'JPY', // Japanese Yen
  'AUD', // Australian Dollar
  'CAD', // Canadian Dollar
  'CHF', // Swiss Franc
  'CNY', // Chinese Yuan
  'SEK', // Swedish Krona
  'NZD', // New Zealand Dollar
  'MXN', // Mexican Peso
  'SGD', // Singapore Dollar
  'HKD', // Hong Kong Dollar
  'NOK', // Norwegian Krone
  'KRW', // South Korean Won
  'TRY', // Turkish Lira
  'RUB', // Russian Ruble
  'INR', // Indian Rupee
  'BRL', // Brazilian Real
  'ZAR', // South African Rand
  'DKK', // Danish Krone
  'PLN', // Polish Zloty
  'TWD', // Taiwan Dollar
  'THB', // Thai Baht
  'MYR', // Malaysian Ringgit
  'EGP', // Egyptian Pound
  'ILS', // Israeli Shekel
  'PHP', // Philippine Peso
  'IDR', // Indonesian Rupiah
  'CZK', // Czech Koruna
  'HUF', // Hungarian Forint
  'CLP', // Chilean Peso
  'PKR', // Pakistani Rupee
  'BGN', // Bulgarian Lev
  'RON', // Romanian Leu
  'AED', // UAE Dirham
  'SAR', // Saudi Riyal
  'QAR', // Qatari Riyal
  'KWD', // Kuwaiti Dinar
  'BHD', // Bahraini Dinar
  'OMR', // Omani Rial
  'JOD', // Jordanian Dinar
  'LBP', // Lebanese Pound
  'IQD', // Iraqi Dinar
  'DZD', // Algerian Dinar
  'MAD', // Moroccan Dirham
  'TND', // Tunisian Dinar
  'LYD', // Libyan Dinar
  'SDG', // Sudanese Pound
  'ETB', // Ethiopian Birr
  'KES', // Kenyan Shilling
  'UGX', // Ugandan Shilling
  'TZS', // Tanzanian Shilling
  'RWF', // Rwandan Franc
  'GHS', // Ghanaian Cedi
  'NGN', // Nigerian Naira
  'XOF', // West African CFA Franc
  'XAF', // Central African CFA Franc
  'AOA', // Angolan Kwanza
  'MZN', // Mozambican Metical
  'ZMW', // Zambian Kwacha
  'BWP', // Botswana Pula
  'NAD', // Namibian Dollar
  'SZL', // Swazi Lilangeni
  'LSL', // Lesotho Loti
  'MGA', // Malagasy Ariary
  'MUR', // Mauritian Rupee
  'SCR', // Seychellois Rupee
  'DJF', // Djiboutian Franc
  'ERN', // Eritrean Nakfa
  'SSP', // South Sudanese Pound
] as const;

export const CurrencyCodeSchema = z.enum(ISO_4217_CURRENCY_CODES);

export type CurrencyCode = (typeof ISO_4217_CURRENCY_CODES)[number];
