export const GST_RATE = 0.18;
export const PLATFORM_FEE_RATE = 0.2;

export interface OrderPricing {
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  platformFeePaise: number;
  instructorPayoutPaise: number;
}

/** Course price is GST-exclusive; GST and the platform's cut are computed on top / out of it. */
export function computeOrderPricing(subtotalPaise: number): OrderPricing {
  const gstPaise = Math.round(subtotalPaise * GST_RATE);
  const totalPaise = subtotalPaise + gstPaise;
  const platformFeePaise = Math.round(subtotalPaise * PLATFORM_FEE_RATE);
  const instructorPayoutPaise = subtotalPaise - platformFeePaise;
  return { subtotalPaise, gstPaise, totalPaise, platformFeePaise, instructorPayoutPaise };
}

export function formatPaise(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
