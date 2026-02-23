export class BondInputDto {
  faceValue: number;
  annualCouponRate: number;
  marketPrice: number;
  yearsToMaturity: number;
  couponFrequency: number; // 1 or 2
}

export class CashFlowEntryDto {
  period: number;
  paymentDate: string;
  couponPayment: number;
  cumulativeInterest: number;
  remainingPrincipal: number;
}

export class BondOutputDto {
  currentYield: number;
  yieldToMaturity: number;
  totalInterest: number;
  premiumOrDiscount: 'premium' | 'discount' | 'par';
  cashFlows: CashFlowEntryDto[];
}
