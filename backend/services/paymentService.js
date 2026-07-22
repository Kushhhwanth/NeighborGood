import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export default stripe;

export const createCheckoutSession = async ({
  amount,
  donationId = null,
  orgId = null,
  userId,
  productName = "Donation Payment",
  paymentType = "donation",
}) => {
  return await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",

    line_items: [
      {
        price_data: {
          currency: "inr",
          product_data: {
            name: productName,
          },
          unit_amount: amount * 100,
        },
        quantity: 1,
      },
    ],

    success_url: `${process.env.CLIENT_URL}/donate/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.CLIENT_URL}/donate/cancel`,

    metadata: {
      paymentType,
      donationId: donationId ? donationId.toString() : "",
      orgId: orgId ? orgId.toString() : "",
      userId: userId.toString(),
    },
  });
};
