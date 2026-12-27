import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EnquiryForm } from '../../components/forms/EnquiryForm';

export default function EnquiryTabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ productId?: string; productName?: string }>();

  return (
    <EnquiryForm
      initialProductId={typeof params.productId === 'string' ? params.productId : undefined}
      initialProductName={typeof params.productName === 'string' ? params.productName : undefined}
      onViewMyEnquiries={() => router.push('/enquiries')}
    />
  );
}
