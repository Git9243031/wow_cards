// =============================================================================
// Stripe — оплата в USD
// =============================================================================
import Stripe from 'stripe'

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY not set')
  return new Stripe(key)
}

export async function createStripeSession(params: {
  priceUSD:    number
  description: string
  userId:      string
  planId:      string
  coins:       number
  returnUrl:   string
  cancelUrl:   string
}) {
  const stripe = getStripe()

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode:                 'payment',
    line_items: [{
      quantity:   1,
      price_data: {
        currency:     'usd',
        unit_amount:  Math.round(params.priceUSD * 100), // cents
        product_data: {
          name:        `TaskCheck — ${params.description}`,
          description: `${params.coins} монеток для проверки эссе и speaking`,
        },
      },
    }],
    metadata: {
      userId:  params.userId,
      planId:  params.planId,
      coins:   String(params.coins),
      method:  'stripe',
    },
    success_url: params.returnUrl,
    cancel_url:  params.cancelUrl,
  })

  return session
}
