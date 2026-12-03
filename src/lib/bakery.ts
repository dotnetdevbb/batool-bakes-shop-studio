export const BAKERY_CURRENCY = "PKR";

export type OrderSelections = {
  size?: string;
  flavour?: string;
  customization?: string;
  quantity: number;
  unitPrice: number | null;
};

export function formatPrice(price: number | null | undefined) {
  if (price == null) return "Price on request";
  return `${BAKERY_CURRENCY} ${new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 0,
  }).format(price)}`;
}

export function normalizePhoneNumber(phone: string | null | undefined) {
  return (phone ?? "").replace(/\D/g, "");
}

export function createWhatsAppUrl(phone: string | null | undefined, message: string) {
  const normalizedPhone = normalizePhoneNumber(phone);
  if (!normalizedPhone) return null;
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export function buildOrderMessage(productName: string, selection: OrderSelections) {
  const lines = ["Hello Batool Bakes Studio, I'd like to order:", `• ${productName}`];
  if (selection.size) lines.push(`Size: ${selection.size}`);
  if (selection.flavour) lines.push(`Flavour: ${selection.flavour}`);
  if (selection.customization?.trim()) lines.push(`Personalization: ${selection.customization.trim()}`);
  lines.push(`Quantity: ${Math.max(1, Math.floor(selection.quantity))}`);
  lines.push(
    `Unit price: ${selection.unitPrice == null ? "Please confirm" : formatPrice(selection.unitPrice)}`,
  );
  return lines.join("\n");
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseCommaSeparatedValues(value: string) {
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
}

export function safeExternalUrl(value: string | null | undefined) {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function toPendingReviewInsert(input: {
  customerName: string;
  rating: number;
  comment: string;
  productId?: string;
  productName?: string;
  imagePaths: string[];
}) {
  return {
    customer_name: input.customerName.trim(),
    rating: input.rating,
    comment: input.comment.trim(),
    product_id: input.productId || null,
    product_name: input.productName || null,
    image_paths: input.imagePaths,
    status: "pending" as const,
  };
}

export function isAllowedReviewImage(file: File) {
  return ["image/jpeg", "image/png", "image/webp"].includes(file.type) && file.size <= 5 * 1024 * 1024;
}
