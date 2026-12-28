"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HandCoins, ReceiptText, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { useToast } from "@/components/Toast";
import { useTranslation } from "@/components/I18nProvider";
import { usePasswordConfirm } from "@/components/PasswordConfirm";
import { useMe } from "@/hooks/useAuth";
import { isAdmin } from "@/lib/perm";
import { api, describeApiError } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { paymentMethodKey } from "@/lib/enumLabels";
import { PAYMENT_BUTTONS } from "@/lib/shopProfile";
import { queryKeys } from "@/lib/queryKeys";
import type { PaymentMethod } from "@/lib/types";

interface Entry {
  id: number;
  type: "BILL" | "PAYMENT";
  amount: number;
  method: PaymentMethod | null;
  reference: string | null;
  note: string | null;
  purchaseOrderId: number | null;
  createdAt: string;
  balance: number;
}
interface Account {
  supplier: { id: number; name: string; phone: string | null };
  owed: number;
  entries: Entry[];
}

export function SupplierAccountModal({ supplierId, sym, startWith, onClose }: { supplierId: number; sym: string; startWith?: "PAYMENT" | "BILL"; onClose: () => void }) {
  const { t } = useTranslation();
  const { show } = useToast();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { withPasswordConfirm } = usePasswordConfirm();
  const money = (n: number) => formatMoney(n, sym);
  const [form, setForm] = useState<"PAYMENT" | "BILL" | null>(startWith ?? null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const key = ["supplier-account", supplierId];
  const { data } = useQuery({ queryKey: key, queryFn: () => api.get<Account>(`/purchasing/suppliers/${supplierId}/account`) });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: queryKeys.suppliers });
  };
  const save = useMutation({
    mutationFn: () =>
      api.post(`/purchasing/suppliers/${supplierId}/${form === "PAYMENT" ? "payments" : "bills"}`, {
        amount: Number(amount),
        reference,
        note,
        ...(form === "PAYMENT" ? { method } : {}),
      }),
    onSuccess: () => {
      show(form === "PAYMENT" ? t("supplierAccount.paymentSaved") : t("supplierAccount.billSaved"), "success");
      setForm(null);
      setAmount("");
      setReference("");
      setNote("");
      refresh();
    },
    onError: (e) => show(describeApiError(e, t("supplierAccount.saveFailed")), "error"),
  });

  async function remove(entry: Entry) {
    const done = await withPasswordConfirm(t("supplierAccount.removeAction"), async (pw) => {
      await api.delete(`/purchasing/suppliers/${supplierId}/entries/${entry.id}`, { confirmPassword: pw });
      return true;
    });
    if (done) {
      show(t("supplierAccount.removed"), "success");
      refresh();
    }
  }

  const owed = data?.owed ?? 0;
  const methodLabel = (m: PaymentMethod | null) => {
    if (!m) return "";
    const k = paymentMethodKey(m);
    return k ? t(k) : m;
  };

  return (
    <Modal title={t("supplierAccount.title", { name: data?.supplier.name ?? "" })} onClose={onClose} size="lg">
      <div className="flex flex-col gap-4">
        <div className={`rounded-xl px-4 py-3 ${owed > 0 ? "bg-danger/10 text-danger" : "bg-surface-muted text-foreground"}`}>
          <p className="text-sm">{owed >= 0 ? t("supplierAccount.youOwe") : t("supplierAccount.advance")}</p>
          <p className="text-2xl font-semibold tabular">{money(Math.abs(owed))}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setForm("PAYMENT")} variant={form === "PAYMENT" ? "primary" : "secondary"}>
            <HandCoins className="h-4 w-4" aria-hidden="true" /> {t("supplierAccount.pay")}
          </Button>
          <Button type="button" onClick={() => setForm("BILL")} variant={form === "BILL" ? "primary" : "secondary"}>
            <ReceiptText className="h-4 w-4" aria-hidden="true" /> {t("supplierAccount.addBill")}
          </Button>
        </div>

        {form && (
          <form
            className="flex flex-col gap-3 rounded-xl border border-border p-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <p className="text-sm text-foreground-muted">{form === "PAYMENT" ? t("supplierAccount.payHelp") : t("supplierAccount.billHelp")}</p>
            <Field label={t("supplierAccount.amount")} type="number" min={0} step="0.01" required data-autofocus="" value={amount} onChange={(e) => setAmount(e.target.value)} />
            {form === "PAYMENT" && (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("supplierAccount.method")}>
                {PAYMENT_BUTTONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={method === m}
                    onClick={() => setMethod(m)}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${method === m ? "border-brand bg-brand text-brand-foreground" : "border-border text-foreground/70 hover:bg-surface-muted"}`}
                  >
                    {methodLabel(m)}
                  </button>
                ))}
              </div>
            )}
            <Field label={form === "PAYMENT" ? t("supplierAccount.referencePayment") : t("supplierAccount.referenceBill")} value={reference} onChange={(e) => setReference(e.target.value)} />
            <Field label={t("supplierAccount.note")} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex gap-2">
              <Button type="submit" disabled={save.isPending || !(Number(amount) > 0)}>
                {form === "PAYMENT" ? t("supplierAccount.savePayment") : t("supplierAccount.saveBill")}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setForm(null)}>
                {t("supplierAccount.cancel")}
              </Button>
            </div>
          </form>
        )}

        <h3 className="text-sm font-semibold text-foreground">{t("supplierAccount.statement")}</h3>
        {!data?.entries.length ? (
          <p className="text-sm text-foreground/50">{t("supplierAccount.empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs uppercase text-foreground/50">
                  <th className="py-2 pr-3">{t("supplierAccount.colDate")}</th>
                  <th className="py-2 pr-3">{t("supplierAccount.colDetail")}</th>
                  <th className="py-2 pr-3 text-right">{t("supplierAccount.colBill")}</th>
                  <th className="py-2 pr-3 text-right">{t("supplierAccount.colPaid")}</th>
                  <th className="py-2 pr-3 text-right">{t("supplierAccount.colBalance")}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.entries.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2 pr-3 text-foreground/60">{new Date(e.createdAt).toLocaleDateString()}</td>
                    <td className="py-2 pr-3">
                      {e.type === "BILL" ? t("supplierAccount.bill") : t("supplierAccount.payment", { method: methodLabel(e.method) })}
                      {e.reference && <span className="ml-1.5 text-foreground/50">· {e.reference}</span>}
                      {e.note && <span className="block text-xs text-foreground/50">{e.note}</span>}
                    </td>
                    <td className="py-2 pr-3 text-right tabular">{e.type === "BILL" ? money(e.amount) : ""}</td>
                    <td className="py-2 pr-3 text-right tabular text-success">{e.type === "PAYMENT" ? money(e.amount) : ""}</td>
                    <td className="py-2 pr-3 text-right font-medium tabular">{money(e.balance)}</td>
                    <td className="py-2 text-right">
                      {isAdmin(me) && !e.purchaseOrderId && (
                        <button type="button" onClick={() => remove(e)} title={t("supplierAccount.removeAction")} aria-label={t("supplierAccount.removeAction")} className="text-foreground/40 hover:text-danger">
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}
