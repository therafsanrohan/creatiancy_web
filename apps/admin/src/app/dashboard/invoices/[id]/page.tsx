import Link from 'next/link';
import { notFound } from 'next/navigation';
import { 
 fetchBillingHubInvoiceById, 
 BillingHubPayment, 
 BillingHubInvoiceItem 
} from '@/services/billing-hub-client';
import { 
 ArrowLeft, 
 Receipt, 
 Building2, 
 User, 
 Calendar, 
 CreditCard, 
 ExternalLink,
 CheckCircle2,
 Clock,
 ShieldCheck,
 AlertCircle
} from 'lucide-react';

export const dynamic = 'force-dynamic';

function formatMoney(amount: number, currency: string) {
 if (currency === 'BDT') {
 return `৳${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
 }
 return `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getStatusBadge(status: string) {
 switch (status?.toUpperCase()) {
 case 'PAID':
 return 'bg-emerald-50 text-emerald-700 border-emerald-200 ';
 case 'PARTIALLY_PAID':
 return 'bg-amber-50 text-amber-700 border-amber-200 ';
 case 'OVERDUE':
 return 'bg-rose-50 text-rose-700 border-rose-200 ';
 case 'SENT':
 case 'VIEWED':
 return 'bg-sky-50 text-sky-700 border-sky-200 ';
 case 'APPROVED':
 return 'bg-indigo-50 text-indigo-700 border-indigo-200 ';
 case 'VOID':
 return 'bg-zinc-100 text-zinc-500 border-zinc-200 line-through';
 default:
 return 'bg-zinc-100 text-zinc-700 border-zinc-200 ';
 }
}

export default async function InvoiceDetailPage({
 params,
}: {
 params: Promise<{ id: string }>;
}) {
 const { id } = await params;

 let invoice;
 try {
 const res = await fetchBillingHubInvoiceById(id);
 invoice = res.data;
 } catch (err) {
 notFound();
 }

 if (!invoice) {
 notFound();
 }

 const items = invoice.items || [];
 const payments = invoice.payments || [];

 return (
 <div className="flex-1 flex flex-col h-full bg-[#FBFDF9] overflow-y-auto">
 <div className="max-w-5xl mx-auto w-full px-6 py-8">
 {/* Navigation Breadcrumb */}
 <div className="mb-6 flex items-center justify-between">
 <Link
 href="/dashboard/invoices"
 className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-[#9B1C22] transition-colors"
 >
 <ArrowLeft className="w-4 h-4" />
 Back to Invoices Ledger
 </Link>
 
 <div className="flex items-center gap-2">
 <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 ">
 <ShieldCheck className="w-3.5 h-3.5" />
 Authoritative Billing Hub Record
 </span>
 </div>
 </div>

 {/* Invoice Header Card */}
 <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 shadow-sm mb-6">
 <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-zinc-100 ">
 <div>
 <div className="flex items-center gap-3">
 <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E1E1E] ">
 {invoice.invoice_number}
 </h1>
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(invoice.status)}`}>
 {invoice.status}
 </span>
 </div>
 <p className="text-xs text-zinc-400 mt-1">ID: {invoice.id}</p>
 </div>

 <div className="text-left sm:text-right">
 <p className="text-xs text-zinc-400 uppercase font-medium">Authoritative Total</p>
 <p className="text-2xl sm:text-3xl font-extrabold text-[#1E1E1E] mt-0.5">
 {formatMoney(invoice.total_amount, invoice.currency)}
 </p>
 <p className="text-xs mt-1">
 Due: <span className="font-semibold text-rose-600 ">{formatMoney(invoice.due_amount, invoice.currency)}</span>
 </p>
 </div>
 </div>

 {/* Parties Grid */}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
 {/* Issuing Entity */}
 <div>
 <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
 <Building2 className="w-3.5 h-3.5 text-[#9B1C22]" />
 Issuing Business Entity
 </p>
 <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/60 text-sm">
 <p className="font-bold text-[#1E1E1E] ">
 {invoice.entity?.legal_name || 'Creatiancy'} ({invoice.entity?.entity_code})
 </p>
 {invoice.entity?.tax_id && (
 <p className="text-xs text-zinc-500 mt-0.5">Tax ID / BIN: {invoice.entity.tax_id}</p>
 )}
 {invoice.entity?.registration_number && (
 <p className="text-xs text-zinc-500">Reg: {invoice.entity.registration_number}</p>
 )}
 {invoice.entity?.registered_address && (
 <p className="text-xs text-zinc-500 mt-1">{invoice.entity.registered_address}</p>
 )}
 </div>
 </div>

 {/* Client Information */}
 <div>
 <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
 <User className="w-3.5 h-3.5 text-zinc-600 " />
 Client Account
 </p>
 <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/60 text-sm">
 <p className="font-bold text-[#1E1E1E] ">
 {invoice.client?.name || '—'}
 </p>
 {invoice.client?.company_name && (
 <p className="text-xs text-zinc-600 font-medium">{invoice.client.company_name}</p>
 )}
 {invoice.client?.email && (
 <p className="text-xs text-zinc-500 mt-0.5">{invoice.client.email}</p>
 )}
 {invoice.client?.phone && (
 <p className="text-xs text-zinc-500">{invoice.client.phone}</p>
 )}
 </div>
 </div>
 </div>

 {/* Dates & Currency Info */}
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-zinc-100 mt-6 text-sm">
 <div>
 <p className="text-xs text-zinc-400">Issue Date</p>
 <p className="font-semibold text-zinc-800 mt-0.5">{invoice.issue_date || '—'}</p>
 </div>
 <div>
 <p className="text-xs text-zinc-400">Due Date</p>
 <p className="font-semibold text-zinc-800 mt-0.5">{invoice.due_date || '—'}</p>
 </div>
 <div>
 <p className="text-xs text-zinc-400">Currency Mode</p>
 <p className="font-semibold text-zinc-800 mt-0.5">{invoice.currency}</p>
 </div>
 <div>
 <p className="text-xs text-zinc-400">Paid to Date</p>
 <p className="font-semibold text-emerald-600 mt-0.5">
 {formatMoney(invoice.paid_amount, invoice.currency)}
 </p>
 </div>
 </div>
 </div>

 {/* Itemized Services Breakdown */}
 <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden mb-6">
 <div className="px-6 py-4 border-b border-zinc-100 ">
 <h2 className="text-sm font-bold text-[#1E1E1E] uppercase tracking-wider">
 Itemized Services
 </h2>
 </div>
 <div className="overflow-x-auto">
 <table className="w-full text-left text-sm">
 <thead className="bg-zinc-50 text-xs text-zinc-500 uppercase tracking-wider">
 <tr>
 <th className="px-6 py-3 font-semibold">Description</th>
 <th className="px-6 py-3 font-semibold text-right">Qty</th>
 <th className="px-6 py-3 font-semibold text-right">Unit Price</th>
 <th className="px-6 py-3 font-semibold text-right">Total</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-zinc-200 ">
 {items.length === 0 ? (
 <tr>
 <td colSpan={4} className="px-6 py-6 text-center text-zinc-400 text-xs">
 No line items recorded for this invoice.
 </td>
 </tr>
 ) : (
 items.map((it: BillingHubInvoiceItem) => (
 <tr key={it.id}>
 <td className="px-6 py-3.5 font-medium text-zinc-800 ">
 {it.description}
 </td>
 <td className="px-6 py-3.5 text-right text-zinc-600 ">
 {it.quantity}
 </td>
 <td className="px-6 py-3.5 text-right text-zinc-600 ">
 {formatMoney(it.unit_price, invoice.currency)}
 </td>
 <td className="px-6 py-3.5 text-right font-semibold text-zinc-800 ">
 {formatMoney(it.total, invoice.currency)}
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>

 {/* Subtotals & Taxes */}
 <div className="bg-zinc-50 px-6 py-4 border-t border-zinc-200 flex justify-end">
 <div className="w-64 space-y-1.5 text-xs text-zinc-600 ">
 <div className="flex justify-between">
 <span>Subtotal:</span>
 <span className="font-semibold text-zinc-800 ">
 {formatMoney(invoice.subtotal, invoice.currency)}
 </span>
 </div>
 {Number(invoice.discount_total || 0) > 0 && (
 <div className="flex justify-between text-emerald-600">
 <span>Discount:</span>
 <span>-{formatMoney(invoice.discount_total, invoice.currency)}</span>
 </div>
 )}
 {Number(invoice.vat_total || 0) > 0 && (
 <div className="flex justify-between">
 <span>VAT:</span>
 <span>+{formatMoney(invoice.vat_total, invoice.currency)}</span>
 </div>
 )}
 {Number(invoice.tax_total || 0) > 0 && (
 <div className="flex justify-between">
 <span>Tax:</span>
 <span>+{formatMoney(invoice.tax_total, invoice.currency)}</span>
 </div>
 )}
 <div className="flex justify-between pt-2 border-t border-zinc-200 font-bold text-sm text-[#1E1E1E] ">
 <span>Total Amount:</span>
 <span>{formatMoney(invoice.total_amount, invoice.currency)}</span>
 </div>
 </div>
 </div>
 </div>

 {/* Payment History Ledger */}
 <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden mb-6">
 <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
 <h2 className="text-sm font-bold text-[#1E1E1E] uppercase tracking-wider flex items-center gap-2">
 <CreditCard className="w-4 h-4 text-emerald-600" />
 Recorded Payments
 </h2>
 <span className="text-xs font-semibold text-emerald-600">
 {payments.length} Transaction{payments.length === 1 ? '' : 's'}
 </span>
 </div>

 {payments.length === 0 ? (
 <div className="px-6 py-8 text-center text-zinc-400 text-xs">
 <p>No payments recorded yet for this invoice.</p>
 </div>
 ) : (
 <div className="divide-y divide-zinc-200 ">
 {payments.map((pm: BillingHubPayment) => (
 <div key={pm.id} className="px-6 py-4 flex items-center justify-between">
 <div className="flex items-center gap-3">
 <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
 <CheckCircle2 className="w-4 h-4" />
 </div>
 <div>
 <p className="text-sm font-semibold text-[#1E1E1E] ">
 {pm.payment_method || 'Bank Transfer / Gateway'}
 </p>
 <p className="text-xs text-zinc-400">
 {pm.payment_date ? new Date(pm.payment_date).toLocaleDateString() : '—'} 
 {pm.transaction_reference && ` • Ref: ${pm.transaction_reference}`}
 </p>
 </div>
 </div>
 <div className="text-right">
 <p className="text-sm font-bold text-emerald-600 ">
 +{formatMoney(pm.amount, invoice.currency)}
 </p>
 </div>
 </div>
 ))}
 </div>
 )}
 </div>

 {/* Notes and Terms */}
 {(invoice.notes || invoice.terms) && (
 <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm text-xs space-y-4">
 {invoice.notes && (
 <div>
 <p className="font-bold text-zinc-700 uppercase tracking-wider mb-1">Notes</p>
 <p className="text-zinc-600 whitespace-pre-wrap">{invoice.notes}</p>
 </div>
 )}
 {invoice.terms && (
 <div className="pt-3 border-t border-zinc-100 ">
 <p className="font-bold text-zinc-700 uppercase tracking-wider mb-1">Terms & Conditions</p>
 <p className="text-zinc-600 whitespace-pre-wrap">{invoice.terms}</p>
 </div>
 )}
 </div>
 )}
 </div>
 </div>
 );
}

