import Donation from "../models/donations.js";
import Payment from "../models/Payment.js";
import Organisation from "../models/Organisation.js";
import stripe, { createCheckoutSession } from "../services/paymentService.js";

export const createPayment = async (req, res, next) => {
  try {
    const { amount, donationId, orgId } = req.body;
    const numericAmount = Number(amount);

    if (!numericAmount || numericAmount <= 0) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    if (!donationId && !orgId) {
      return res.status(400).json({ message: "Missing target for payment" });
    }

    if (donationId) {
      const donation = await Donation.findById(donationId);

      if (!donation) {
        return res.status(404).json({ message: "Donation not found" });
      }

      if (donation.paymentStatus === "completed") {
        return res.status(400).json({
          message: "Donation already paid",
        });
      }

      if (!donation.receiver || !donation.receiverType) {
        return res.status(400).json({
          message: "Donation is not configured for payments",
        });
      }

      const payment = await Payment.create({
        donor: req.user._id,
        receiver: donation.receiver,
        receiverType: donation.receiverType,
        donation: donationId,
        amount: numericAmount,
        status: "pending",
      });

      const session = await createCheckoutSession({
        amount: numericAmount,
        donationId,
        userId: req.user._id,
        productName: `Donation: ${donation.title}`,
        paymentType: "donation",
      });

      payment.stripeSessionId = session.id;
      await payment.save();

      return res.status(200).json({
        url: session.url,
      });
    }

    const organisation = await Organisation.findById(orgId);

    if (!organisation || !organisation.isActive) {
      return res.status(404).json({ message: "Organisation not found" });
    }

    const payment = await Payment.create({
      donor: req.user._id,
      receiver: organisation._id,
      receiverType: "Organisation",
      amount: numericAmount,
      status: "pending",
    });

    const session = await createCheckoutSession({
      amount: numericAmount,
      orgId: organisation._id,
      userId: req.user._id,
      productName: `Support ${organisation.name}`,
      paymentType: "organisation",
    });

    payment.stripeSessionId = session.id;
    await payment.save();

    return res.status(200).json({
      url: session.url,
    });
  } catch (err) {
    next(err);
  }
};

export const webhookHandler = async (req, res) => {
  const sig = req.headers["stripe-signature"];

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Webhook error:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;

    const donationId = session.metadata?.donationId;

    if (!donationId) {
      console.warn("⚠ Missing donationId in metadata");
      return res.json({ received: true });
    }

    // Update donation
    await Donation.findByIdAndUpdate(donationId, {
      paymentStatus: "completed",
    });

    // Update payment record
    const payment = await Payment.findOne({
      stripeSessionId: session.id,
    });

    if (payment) {
      payment.status = "completed";
      payment.stripePaymentIntentId = session.payment_intent;
      await payment.save();
    }

    console.log("✅ Payment completed:", session.id);
  }

  res.json({ received: true });
};

export const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({
      donor: req.user._id,
      status: "completed",
    })
      .populate("donation", "title category")
      .populate("receiver", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: payments.length,
      payments,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getReceivedPayments = async (req, res) => {
  try {
    const payments = await Payment.find({
      receiver: req.user._id,
      receiverType: "Organisation",
      status: "completed",
    })
      .populate("donation", "title category")
      .populate("donor", "name email")
      .sort({ createdAt: -1 });

    const totalEarnings = payments.reduce(
      (sum, p) => sum + p.amount,
      0
    );

    res.status(200).json({
      totalEarnings,
      count: payments.length,
      payments,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
