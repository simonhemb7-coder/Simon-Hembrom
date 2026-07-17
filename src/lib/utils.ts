export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export const GST_RATE = 0.18;
export const PLATFORM_FEE_RATE = 0.2;

export function computeGst(subtotalPaise: number) {
  const gstPaise = Math.round(subtotalPaise * GST_RATE);
  return { gstPaise, totalPaise: subtotalPaise + gstPaise };
}
