'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { loadWizardData, saveWizardData, CONTRACT_WIZARD_STORAGE_KEY } from '@/lib/utils/wizard-persistence';

export default function ContractWizardPhase3() {
  const router = useRouter();
  const [effectiveDate, setEffectiveDate] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [autoRenew, setAutoRenew] = useState(false);
  const [renewalNoticeDays, setRenewalNoticeDays] = useState('');
  const [renewalTerms, setRenewalTerms] = useState('');
  const [valueAmount, setValueAmount] = useState('');
  const [valueCurrency, setValueCurrency] = useState('USD');

  useEffect(() => {
    const saved = loadWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    if (Object.keys(saved).length) {
      if (saved.effective_date) setEffectiveDate(saved.effective_date as string);
      if (saved.expiration_date) setExpirationDate(saved.expiration_date as string);
      if (saved.auto_renew) setAutoRenew(saved.auto_renew as boolean);
      if (saved.renewal_notice_days) setRenewalNoticeDays(String(saved.renewal_notice_days));
      if (saved.renewal_terms) setRenewalTerms(saved.renewal_terms as string);
      if (saved.value_amount) setValueAmount(String(saved.value_amount));
      if (saved.value_currency) setValueCurrency(saved.value_currency as string);
    }
  }, []);

  function handleNext() {
    const data = loadWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    saveWizardData(CONTRACT_WIZARD_STORAGE_KEY, {
      ...data,
      effective_date: effectiveDate || null,
      expiration_date: expirationDate || null,
      auto_renew: autoRenew,
      renewal_notice_days: renewalNoticeDays ? parseInt(renewalNoticeDays, 10) : null,
      renewal_terms: renewalTerms || null,
      value_amount: valueAmount ? parseFloat(valueAmount) : null,
      value_currency: valueCurrency,
    });
    router.push('/contracts/new/phase-4');
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Contract</h1>
        <p className="text-muted-foreground">Step 3 of 4: Key dates and terms</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="effective-date">Effective Date</Label>
              <Input
                id="effective-date"
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiration-date">Expiration Date</Label>
              <Input
                id="expiration-date"
                type="date"
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Renewal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="auto-renew">Auto Renew</Label>
            <Switch
              id="auto-renew"
              checked={autoRenew}
              onCheckedChange={setAutoRenew}
            />
          </div>
          {autoRenew && (
            <>
              <div className="space-y-2">
                <Label htmlFor="notice-days">Notice Period (days)</Label>
                <Input
                  id="notice-days"
                  type="number"
                  min="1"
                  max="365"
                  value={renewalNoticeDays}
                  onChange={(e) => setRenewalNoticeDays(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="renewal-terms">Renewal Terms</Label>
                <Textarea
                  id="renewal-terms"
                  placeholder="Describe renewal conditions..."
                  value={renewalTerms}
                  onChange={(e) => setRenewalTerms(e.target.value)}
                  rows={3}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Value</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="value-amount">Amount</Label>
              <Input
                id="value-amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={valueAmount}
                onChange={(e) => setValueAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="value-currency">Currency</Label>
              <Input
                id="value-currency"
                value={valueCurrency}
                onChange={(e) => setValueCurrency(e.target.value)}
                maxLength={10}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => router.push('/contracts/new/phase-2')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button onClick={handleNext}>
          Next
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
