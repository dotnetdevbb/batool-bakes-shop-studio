import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminWorkspaceQuery, type AdminWorkspaceData } from "@/lib/admin-data";
import { formatPrice } from "@/lib/bakery";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, Json } from "@/integrations/supabase/types";

type LineDraft = { name: string; quantity: string; unitPrice: string };
type OrderStatus = Tables<"orders">["status"];
type DeliveryType = Tables<"orders">["delivery_type"];

const orderStatuses: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];

export function OrderManager({ data }: { data: AdminWorkspaceData }) {
  const queryClient = useQueryClient();
  const [lines, setLines] = useState<LineDraft[]>([{ name: "", quantity: "1", unitPrice: "" }]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const subtotal = lines.reduce((sum, line) => sum + Math.max(0, Number(line.quantity) || 0) * Math.max(0, Number(line.unitPrice) || 0), 0);

  function patchLine(index: number, patch: Partial<LineDraft>) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, ...patch } : line));
  }

  async function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanLines = lines.map((line) => ({
      name: line.name.trim(),
      quantity: Math.floor(Number(line.quantity)),
      unitPrice: Number(line.unitPrice),
    }));
    if (customerName.trim().length < 2) return toast.error("Enter the customer's name.");
    if (cleanLines.length === 0 || cleanLines.some((line) => !line.name || line.quantity < 1 || !Number.isFinite(line.unitPrice) || line.unitPrice < 0)) {
      return toast.error("Add an item, quantity, and valid price for every order line.");
    }
    if (deliveryType === "delivery" && deliveryAddress.trim().length < 3) return toast.error("Add a delivery address.");
    setSaving(true);
    const items = cleanLines.map((line) => ({
      name: line.name,
      quantity: line.quantity,
      unit_price: line.unitPrice,
      total: line.quantity * line.unitPrice,
    })) as Json;
    const { error } = await supabase.from("orders").insert({
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      items,
      subtotal,
      total: subtotal,
      order_notes: orderNotes.trim(),
      delivery_type: deliveryType,
      delivery_address: deliveryType === "delivery" ? deliveryAddress.trim() : "",
      status: "pending",
    });
    setSaving(false);
    if (error) return toast.error("The order could not be recorded.");
    await queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey });
    setLines([{ name: "", quantity: "1", unitPrice: "" }]);
    setCustomerName("");
    setCustomerPhone("");
    setDeliveryAddress("");
    setOrderNotes("");
    setDeliveryType("pickup");
    toast.success("Order recorded.");
  }

  async function updateStatus(order: Tables<"orders">, status: OrderStatus) {
    const { error } = await supabase.from("orders").update({ status, updated_at: new Date().toISOString() }).eq("id", order.id);
    if (error) return toast.error("The order status could not be changed.");
    await queryClient.invalidateQueries({ queryKey: adminWorkspaceQuery.queryKey });
    toast.success("Order status updated.");
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Studio records</p><h2 className="mt-2 font-display text-3xl">Orders</h2></div><p className="text-sm text-muted-foreground">WhatsApp remains the customer ordering channel.</p></div>
      <form className="admin-form" onSubmit={createOrder}>
        <div><h3 className="font-display text-2xl">Record an order</h3><p className="mt-1 text-xs text-muted-foreground">Add an order received by phone or in person.</p></div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="order-customer">Customer name</Label><Input id="order-customer" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required maxLength={120} /></div>
          <div className="space-y-2"><Label htmlFor="order-phone">Customer phone</Label><Input id="order-phone" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} maxLength={40} /></div>
        </div>
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between"><Label>Ordered items</Label><Button type="button" size="sm" variant="outline" onClick={() => setLines((current) => [...current, { name: "", quantity: "1", unitPrice: "" }])}><Plus aria-hidden="true" /> Add item</Button></div>
          {lines.map((line, index) => (
            <div key={index} className="grid gap-3 rounded-sm border border-border p-3 sm:grid-cols-[minmax(0,1fr)_100px_140px_40px] sm:items-end">
              <div className="space-y-2"><Label htmlFor={`order-item-${index}`}>Item</Label><Input id={`order-item-${index}`} value={line.name} onChange={(event) => patchLine(index, { name: event.target.value })} required maxLength={160} /></div>
              <div className="space-y-2"><Label htmlFor={`order-qty-${index}`}>Quantity</Label><Input id={`order-qty-${index}`} type="number" min="1" step="1" value={line.quantity} onChange={(event) => patchLine(index, { quantity: event.target.value })} required /></div>
              <div className="space-y-2"><Label htmlFor={`order-price-${index}`}>Unit price (PKR)</Label><Input id={`order-price-${index}`} type="number" min="0" step="1" value={line.unitPrice} onChange={(event) => patchLine(index, { unitPrice: event.target.value })} required /></div>
              <Button type="button" size="icon" variant="ghost" aria-label={`Remove item ${index + 1}`} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_item, itemIndex) => itemIndex !== index))}><Trash2 aria-hidden="true" /></Button>
            </div>
          ))}
          <p className="text-right text-sm font-medium">Order total: {formatPrice(subtotal)}</p>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="order-type">Fulfilment</Label><Select value={deliveryType} onValueChange={(value) => setDeliveryType(value as DeliveryType)}><SelectTrigger id="order-type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pickup">Pickup</SelectItem><SelectItem value="delivery">Delivery</SelectItem></SelectContent></Select></div>
          {deliveryType === "delivery" && <div className="space-y-2"><Label htmlFor="order-address">Delivery address</Label><Input id="order-address" value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} required maxLength={300} /></div>}
          <div className="space-y-2 md:col-span-2"><Label htmlFor="order-notes">Order notes</Label><Textarea id="order-notes" value={orderNotes} onChange={(event) => setOrderNotes(event.target.value)} rows={2} maxLength={1000} /></div>
        </div>
        <Button className="mt-5" type="submit" disabled={saving}>{saving ? "Recording…" : "Record order"}</Button>
      </form>

      {data.orders.length > 0 ? (
        <div className="divide-y divide-border border-y border-border">
          {data.orders.map((order) => (
            <article key={order.id} className="grid gap-4 py-4 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{order.customer_name}</h3><Badge variant="outline">{order.status}</Badge><span className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString("en-PK", { dateStyle: "medium", timeZone: "UTC" })}</span></div>
                <p className="mt-1 text-sm text-muted-foreground">{Array.isArray(order.items) ? order.items.map((item) => typeof item === "object" && item !== null && "name" in item && typeof item.name === "string" ? item.name : "Order item").join(", ") : "Order details"} · {formatPrice(order.total)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{order.delivery_type === "delivery" ? order.delivery_address || "Delivery" : "Pickup"}{order.customer_phone ? ` · ${order.customer_phone}` : ""}</p>
              </div>
              <div className="w-full max-w-[190px] space-y-1"><Label htmlFor={`status-${order.id}`} className="text-xs">Update status</Label><Select value={order.status} onValueChange={(value) => void updateStatus(order, value as OrderStatus)}><SelectTrigger id={`status-${order.id}`}><SelectValue /></SelectTrigger><SelectContent>{orderStatuses.map((status) => <SelectItem key={status} value={status}>{status[0]?.toUpperCase() + status.slice(1)}</SelectItem>)}</SelectContent></Select></div>
            </article>
          ))}
        </div>
      ) : <div className="empty-band">No orders have been recorded yet.</div>}
    </div>
  );
}
