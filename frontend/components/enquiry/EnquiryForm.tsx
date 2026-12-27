'use client';

import React, { useState, useEffect } from 'react';
import { Send, CheckCircle2, AlertCircle, Building, Mail, Phone, User, PackageCheck } from 'lucide-react';
import { fetchApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { trackEvent } from '../../lib/analytics';
import { Product } from '../../types';
import {
  INDIAN_STATES_AND_UTS,
  isValidGSTIN,
  isValidIndianPinCode,
  isValidPhone,
  MARKET_CONFIG,
} from '../../lib/market';

interface EnquiryFormProps {
  initialProductId?: string;
  initialProductName?: string;
}

export const EnquiryForm: React.FC<EnquiryFormProps> = ({
  initialProductId = '',
  initialProductName = '',
}) => {
  const { user } = useAuth();
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [businessName, setBusinessName] = useState(user?.companyName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [state, setState] = useState(user?.state || '');
  const [city, setCity] = useState(user?.city || '');
  const [postalCode, setPostalCode] = useState(user?.postalCode || '');
  const [businessAddress, setBusinessAddress] = useState(user?.businessAddress || '');
  const [gstin, setGstin] = useState(user?.gstin || '');
  const [productId, setProductId] = useState(initialProductId);
  const [productName, setProductName] = useState(initialProductName);
  const [requiredQuantity, setRequiredQuantity] = useState(50);
  const [message, setMessage] = useState('');

  const [productsList, setProductsList] = useState<Product[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedData, setSubmittedData] = useState<any | null>(null);

  // Sync user info if loaded later
  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!email) setEmail(user.email);
      if (!businessName && user.companyName) setBusinessName(user.companyName);
      if (!phone && user.phone) setPhone(user.phone);
      if (!state && user.state) setState(user.state);
      if (!city && user.city) setCity(user.city);
      if (!postalCode && user.postalCode) setPostalCode(user.postalCode);
      if (!businessAddress && user.businessAddress) setBusinessAddress(user.businessAddress);
      if (!gstin && user.gstin) setGstin(user.gstin);
    }
  }, [user]);

  // Load product options for dropdown
  useEffect(() => {
    fetchApi<{ success: boolean; products: Product[] }>('/products?limit=50')
      .then((res) => {
        if (res.products) {
          setProductsList(res.products);
          if (initialProductId && !initialProductName) {
            const found = res.products.find((p) => p._id === initialProductId);
            if (found) setProductName(found.name);
          }
        }
      })
      .catch((error: Error) => {
        console.error('Unable to load enquiry product options:', error);
        setErrorMessage('Product options could not be loaded. You can still submit a general enquiry.');
      });
  }, [initialProductId, initialProductName]);

  const handleProductSelect = (id: string) => {
    setProductId(id);
    const found = productsList.find((p) => p._id === id);
    if (found) {
      setProductName(found.name);
    } else {
      setProductName('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      if (!isValidPhone(phone)) {
        throw new Error('Enter a valid Indian mobile number or an international number with country code.');
      }
      if (!isValidIndianPinCode(postalCode)) {
        throw new Error('Enter a valid six-digit Indian PIN code.');
      }
      if (gstin.trim() && !isValidGSTIN(gstin.trim())) {
        throw new Error('Enter a valid GSTIN format, or leave the field blank.');
      }
      const payload = {
        customerName: customerName.trim(),
        businessName: businessName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        country: MARKET_CONFIG.countryName,
        state,
        city: city.trim(),
        postalCode: postalCode.trim(),
        businessAddress: businessAddress.trim(),
        gstin: gstin.trim() || undefined,
        productId: productId || undefined,
        productName: productName.trim() || undefined,
        requiredQuantity: Number(requiredQuantity),
        message: message.trim(),
      };

      const res = await fetchApi<{ success: boolean; message: string; enquiry: any }>(
        '/enquiries',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );

      if (res.success) {
        setSubmittedData(res.enquiry);
        trackEvent('generate_lead', { form: 'enquiry', page: '/enquiry', has_product: Boolean(productId) });
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit enquiry. Please verify the inputs.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedData) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-8 text-center max-w-xl mx-auto shadow-sm">
        <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">
          B2B Enquiry Received
        </h3>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          Thank you, <strong className="text-slate-800">{submittedData.customerName}</strong>. Your commercial quotation request for <strong className="text-slate-800">{submittedData.businessName}</strong> has been logged in our dispatch desk under reference <code>#{submittedData.id?.slice(-6).toUpperCase()}</code>.
        </p>

        <div className="bg-white rounded-xl p-4 border border-emerald-100 text-left text-xs space-y-2 mb-6">
          <div className="flex justify-between">
            <span className="text-slate-500">Selected Product:</span>
            <span className="font-semibold text-slate-800 truncate max-w-[250px]">
              {submittedData.productName || 'General Bulk Supplies'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Requested Quantity:</span>
            <span className="font-semibold text-slate-800">{submittedData.requiredQuantity} Units</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Commercial Status:</span>
            <span className="font-semibold text-emerald-700 uppercase">{submittedData.status}</span>
          </div>
        </div>

        <button
          onClick={() => {
            setSubmittedData(null);
            setMessage('');
          }}
          className="px-6 py-2.5 bg-navy-900 hover:bg-navy-800 text-white font-medium text-sm rounded-lg shadow-sm transition-colors"
        >
          Submit Another Request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Contact Name *
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Sarah Jenkins"
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Business / Store Name *
          </label>
          <div className="relative">
            <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Business or organisation name"
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Work Email Address *
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="buyer@company.com"
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Direct Phone Number *
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">State / Union Territory *</label>
          <select required value={state} onChange={(e) => setState(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none">
            <option value="">Select a state or UT</option>
            {INDIAN_STATES_AND_UTS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">City *</label>
          <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">PIN Code *</label>
          <input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="6-digit PIN code" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">GSTIN <span className="normal-case tracking-normal text-slate-500">(optional)</span></label>
          <input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="15-character GSTIN" maxLength={15} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none" />
          <p className="text-[11px] text-slate-500 mt-1">Format check only; GST registration and active status are not verified.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Business Address *</label>
          <textarea required minLength={5} maxLength={500} rows={2} value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} placeholder="Building, street, area and locality" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-5">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Select Product Subject (Optional)
          </label>
          <div className="relative">
            <PackageCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <select
              value={productId}
              onChange={(e) => handleProductSelect(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none"
            >
              <option value="">-- General Wholesale Cash Supplies Request --</option>
              {productsList.map((prod) => (
                <option key={prod._id} value={prod._id}>
                  {prod.name} ({prod.sku})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Estimated Pack Quantity *
          </label>
          <input
            type="number"
            min="1"
            required
            value={requiredQuantity}
            onChange={(e) => setRequiredQuantity(parseInt(e.target.value, 10) || 1)}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none"
          />
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
          Commercial Specifications & Logistics Notes *
        </label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Please specify any specific pack requirements, recurring delivery intervals, branch distribution, or custom print requests (e.g., custom barcode ranges on deposit bags)..."
          className="w-full p-4 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-navy-800 focus:outline-none"
        />
        <p className="text-[11px] text-slate-400 mt-1">Minimum 10 characters.</p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <div className="text-xs text-slate-500">
          Response time, pricing, applicable taxes and delivery charges will be confirmed by the business.
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto px-8 py-3 bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white font-bold text-sm rounded-lg shadow-sm flex items-center justify-center gap-2 transition-colors"
        >
          {isSubmitting ? (
            <span>Transmitting Request...</span>
          ) : (
            <>
              <span>Submit B2B Enquiry</span>
              <Send className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
};
