'use client';

import { AppIcon } from '@/components/app/AppIcon';
import { useState, useTransition } from 'react';
import { redeemKitReward } from '@/lib/actions/kit-discounts';
import { formatScores } from '@/lib/utils/format';
import type { KitReward } from '@/lib/types/kit-discounts';

interface KitRewardCardProps {
  reward: KitReward;
  balance: number;
}

function kitMark(reward: KitReward): string {
  const text = `${reward.category} ${reward.title} ${reward.brand ?? ''}`.toLowerCase();
  if (/pad|glove|helmet|protect/.test(text)) return 'shield';
  if (/shoe|footwear|boot/.test(text)) return 'shoe';
  if (/white|wear|shirt|cloth|apparel/.test(text)) return 'shirt';
  if (/bat/.test(text)) return 'bat';
  return 'star';
}

export function KitRewardCard({ reward, balance }: KitRewardCardProps) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ voucherCode?: string; error?: string } | null>(null);
  const [redeemed, setRedeemed] = useState(false);

  const outOfStock = reward.stock_count !== null && reward.stock_count !== undefined && reward.stock_count <= 0;
  const canAfford = balance >= reward.creds_cost;
  const shortfall = reward.creds_cost - balance;

  function handleRedeem() {
    startTransition(async () => {
      const res = await redeemKitReward(reward.id);
      if (res.success) {
        setRedeemed(true);
        setResult({ voucherCode: res.data.voucherCode });
      } else {
        setResult({ error: res.error });
      }
    });
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      borderRadius: '4px',
      border: '1px solid rgba(16,18,17,0.12)',
      background: '#FFFFFF',
      overflow: 'hidden',
      fontFamily: "'Inter', sans-serif",
      position: 'relative',
    }}>
      {reward.discount_percent && (
        <div style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          background: '#C6FF1A',
          color: '#0A1024',
          borderRadius: '4px',
          padding: '3px 9px',
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.3px',
          zIndex: 1,
        }}>
          {reward.discount_percent}% OFF
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '18px', flex: 1 }}>
        <span className="kit-tile-mark" aria-hidden="true" style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', border: '1px solid rgba(16,18,17,0.22)', background: '#F5F4EF', color: '#10251E' }}>
          <AppIcon name={kitMark(reward)} size={32} draw={false} stroke={1.9} />
        </span>
        {(reward.supplier?.name || reward.brand) && (
          <p style={{ margin: 0, fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: '#3d4440' }}>
            {reward.supplier?.name ?? reward.brand}
          </p>
        )}

        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#101211', lineHeight: 1.3 }}>
          {reward.title}
        </h3>

        {reward.description && (
          <p style={{ margin: 0, fontSize: '12px', color: '#3d4440', lineHeight: 1.5 }}>
            {reward.description}
          </p>
        )}

        {reward.min_order_value && (
          <p style={{ margin: 0, fontSize: '12px', color: '#3d4440' }}>
            Min. order: £{(reward.min_order_value / 100).toFixed(2)}
          </p>
        )}

        {reward.expires_at && (
          <p style={{ margin: 0, fontSize: '12px', color: '#3d4440' }}>
            Expires: {new Date(reward.expires_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: 'auto', paddingTop: '8px' }}>
          <span style={{ fontSize: '16px', fontWeight: 700, color: '#10251E', fontVariantNumeric: 'tabular-nums' }}>
            {formatScores(reward.creds_cost)} Scores
          </span>
        </div>

        {redeemed && result && !result.error && (
          <div style={{
            marginTop: '10px',
            padding: '12px',
            borderRadius: '4px',
            background: '#F5F4EF',
            border: '1px solid rgba(16,18,17,0.12)',
          }}>
            <p style={{ margin: '0 0 4px', fontSize: '12px', fontWeight: 600, color: '#0f5c52', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Redeemed
            </p>
            {result.voucherCode ? (
              <>
                <p style={{ margin: '0 0 2px', fontSize: '12px', color: '#3d4440' }}>Your voucher code:</p>
                <p style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#101211', letterSpacing: '1.5px', fontFamily: 'monospace' }}>
                  {result.voucherCode}
                </p>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: '12px', color: '#3d4440' }}>
                Contact admin to claim your discount.
              </p>
            )}
          </div>
        )}

        {result?.error && (
          <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#9f1239' }}>
            {result.error}
          </p>
        )}

        {!redeemed && (
          <button
            onClick={handleRedeem}
            disabled={isPending || !canAfford || outOfStock}
            style={{
              marginTop: '10px',
              padding: '10px 14px',
              borderRadius: '4px',
              border: 'none',
              cursor: isPending || !canAfford || outOfStock ? 'not-allowed' : 'pointer',
              fontWeight: 700,
              fontSize: '14px',
              minHeight: '44px',
              fontFamily: "'Inter', sans-serif",
              background: canAfford && !outOfStock ? '#C6FF1A' : '#F5F4EF',
              color: canAfford && !outOfStock ? '#0A1024' : '#3d4440',
              opacity: isPending ? 0.7 : 1,
            }}
          >
            {isPending
              ? 'Redeeming…'
              : outOfStock
              ? 'Out of stock'
              : canAfford
              ? `Redeem for ${formatScores(reward.creds_cost)} Scores`
              : `Need ${formatScores(shortfall)} more Scores`}
          </button>
        )}
      </div>
    </div>
  );
}
