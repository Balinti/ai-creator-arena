import Stripe from 'stripe'

// Lazy initialization to avoid errors at build time
let stripeClient: Stripe | null = null

function getStripe(): Stripe {
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2025-12-15.clover',
      typescript: true,
    })
  }
  return stripeClient
}

// Export for backwards compatibility
export const stripe = {
  get checkout() { return getStripe().checkout },
  get billingPortal() { return getStripe().billingPortal },
  get customers() { return getStripe().customers },
  get subscriptions() { return getStripe().subscriptions },
  get webhooks() { return getStripe().webhooks },
}

export function getStripeConfig() {
  const monthlyPriceId = process.env.NEXT_PUBLIC_STRIPE_PRO_MONTHLY_PRICE_ID
  const annualPriceId = process.env.NEXT_PUBLIC_STRIPE_PRO_ANNUAL_PRICE_ID
  const hasStripeKeys = !!process.env.STRIPE_SECRET_KEY && !!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

  return {
    isConfigured: hasStripeKeys && (!!monthlyPriceId || !!annualPriceId),
    monthlyPriceId,
    annualPriceId,
  }
}

export async function createCheckoutSession({
  customerId,
  priceId,
  userId,
  returnUrl,
}: {
  customerId?: string
  priceId: string
  userId: string
  returnUrl: string
}) {
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: `${returnUrl}?success=true`,
    cancel_url: `${returnUrl}?canceled=true`,
    customer: customerId,
    client_reference_id: userId,
    metadata: {
      app_name: 'ai-creator-arena',
      user_id: userId,
    },
    subscription_data: {
      metadata: {
        app_name: 'ai-creator-arena',
        user_id: userId,
      },
    },
  })

  return session
}

export async function createCustomerPortalSession({
  customerId,
  returnUrl,
}: {
  customerId: string
  returnUrl: string
}) {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  })

  return session
}

export async function getOrCreateCustomer({
  email,
  userId,
  existingCustomerId,
}: {
  email: string
  userId: string
  existingCustomerId?: string
}) {
  if (existingCustomerId) {
    return existingCustomerId
  }

  const customer = await stripe.customers.create({
    email,
    metadata: {
      app_name: 'ai-creator-arena',
      user_id: userId,
    },
  })

  return customer.id
}
