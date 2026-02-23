import { Injectable } from '@nestjs/common';
import { BondInputDto, BondOutputDto, CashFlowEntryDto } from './bond.dto';

@Injectable()
export class BondService {
  calculateBond(input: BondInputDto): BondOutputDto {
    const {
      faceValue,
      annualCouponRate,
      marketPrice,
      yearsToMaturity,
      couponFrequency,
    } = input;

    const periods = Math.round(yearsToMaturity * couponFrequency);
    const rateDecimal = annualCouponRate / 100;
    const couponPayment = (faceValue * rateDecimal) / couponFrequency;
    const currentYield = ((couponPayment * couponFrequency) / marketPrice) * 100;
    const totalInterest = couponPayment * periods;
    const premiumOrDiscount =
      marketPrice > faceValue
        ? 'premium'
        : marketPrice < faceValue
          ? 'discount'
          : 'par';

    const yieldToMaturity = this.calculateYtm({
      marketPrice,
      faceValue,
      couponPayment,
      periods,
      couponFrequency,
    });

    const cashFlows = this.buildCashFlows({
      periods,
      couponPayment,
      faceValue,
      couponFrequency,
    });

    return {
      currentYield: this.roundToTwo(currentYield),
      yieldToMaturity: this.roundToTwo(yieldToMaturity),
      totalInterest: this.roundToTwo(totalInterest),
      premiumOrDiscount,
      cashFlows,
    };
  }

  private calculateYtm(params: {
    marketPrice: number;
    faceValue: number;
    couponPayment: number;
    periods: number;
    couponFrequency: number;
  }): number {
    const { marketPrice, faceValue, couponPayment, periods, couponFrequency } =
      params;

    const presentValue = (rate: number): number => {
      let total = 0;
      for (let period = 1; period <= periods; period += 1) {
        total += couponPayment / Math.pow(1 + rate, period);
      }
      total += faceValue / Math.pow(1 + rate, periods);
      return total;
    };

    const target = marketPrice;
    let lower = -0.99;
    let upper = 1;
    let lowerValue = presentValue(lower) - target;
    let upperValue = presentValue(upper) - target;

    let attempts = 0;
    while (upperValue > 0 && attempts < 20) {
      upper *= 2;
      upperValue = presentValue(upper) - target;
      attempts += 1;
    }

    if (lowerValue < 0) {
      lower = -0.5;
      lowerValue = presentValue(lower) - target;
    }

    if (lowerValue * upperValue > 0) {
      return (upper / 1) * couponFrequency * 100;
    }

    for (let i = 0; i < 100; i += 1) {
      const mid = (lower + upper) / 2;
      const midValue = presentValue(mid) - target;
      if (midValue > 0) {
        lower = mid;
        lowerValue = midValue;
      } else {
        upper = mid;
        upperValue = midValue;
      }
    }

    const ratePerPeriod = (lower + upper) / 2;
    return ratePerPeriod * couponFrequency * 100;
  }

  private buildCashFlows(params: {
    periods: number;
    couponPayment: number;
    faceValue: number;
    couponFrequency: number;
  }): CashFlowEntryDto[] {
    const { periods, couponPayment, faceValue, couponFrequency } = params;
    const cashFlows: CashFlowEntryDto[] = [];
    const monthsPerPeriod = 12 / couponFrequency;
    let cumulativeInterest = 0;
    let currentDate = new Date();

    for (let period = 1; period <= periods; period += 1) {
      currentDate = this.addMonths(currentDate, monthsPerPeriod);
      cumulativeInterest += couponPayment;
      const remainingPrincipal = period === periods ? 0 : faceValue;

      cashFlows.push({
        period,
        paymentDate: currentDate.toISOString().split('T')[0],
        couponPayment: this.roundToTwo(couponPayment),
        cumulativeInterest: this.roundToTwo(cumulativeInterest),
        remainingPrincipal: this.roundToTwo(remainingPrincipal),
      });
    }

    return cashFlows;
  }

  private roundToTwo(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  private addMonths(date: Date, months: number): Date {
    const next = new Date(date.getTime());
    const desiredMonth = next.getMonth() + months;
    next.setMonth(desiredMonth);
    return next;
  }
}
