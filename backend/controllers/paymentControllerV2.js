import Donation from "../models/donations.js";
import Payment from "../models/Payment.js";
import Organisation from "../models/Organisation.js";
import User from "../models/User.js";
import stripe, { createCheckoutSession } from "../services/paymentService.js";
import { notifyOrganisationDonationReceived } from "../services/notificationService.js";

const notifyOrganisationIfApplicable = async (payment) => {
  if (!payment || payment.receiverType !== "Organisation") return;

  const [organisation, donor] = await Promise.all([
    Organisation.findById(payment.receiver).select("addedBy"),
    User.findById(payment.donor).select("name"),
  ]);

  if (!organisation?.addedBy) return;

  await notifyOrganisationDonationReceived({
    organisationUserId: organisation.addedBy,
    donorName: donor?.name,
    amount: payment.amount,
    donationId: payment.donation || null,
  });
};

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

    const organisation = await Organisation.findById(orgId).populate(
      "addedBy",
      "role verificationStatus"
    );

    if (!organisation || !organisation.isActive) {
      return res.status(404).json({ message: "Organisation not found" });
    }

    const isReceiverOwnedOrganisation =
      organisation?.addedBy?.role === "receiver" &&
      organisation?.addedBy?.verificationStatus === "approved";

    if (!isReceiverOwnedOrganisation) {
      return res.status(400).json({
        message:
          "Money donations are allowed only for approved receiver organisations",
      });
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
    const donationId = session.metadata?.donationId || null;

    const payment = await Payment.findOne({
      stripeSessionId: session.id,
    });

    if (payment) {
      const wasCompleted = payment.status === "completed";

      if (!wasCompleted) {
        payment.status = "completed";
        payment.stripePaymentIntentId = session.payment_intent;
        await payment.save();

        await notifyOrganisationIfApplicable(payment);
      }

      if (payment.donation) {
        await Donation.findByIdAndUpdate(payment.donation, {
          paymentStatus: "completed",
        });
      }
    } else if (donationId) {
      await Donation.findByIdAndUpdate(donationId, {
        paymentStatus: "completed",
      });
    }

    console.log("Payment completed:", session.id);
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
      .populate("receiver", "name contactEmail email")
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
    const { orgId } = req.query;

    const query = {
      receiverType: "Organisation",
      status: "completed",
    };

    if (orgId) {
      query.receiver = orgId;
    }

    const payments = await Payment.find(query)
      .populate("donation", "title category")
      .populate("donor", "name email")
      .populate("receiver", "name contactEmail")
      .sort({ createdAt: -1 });

    const totalEarnings = payments.reduce((sum, p) => sum + p.amount, 0);

    res.status(200).json({
      totalEarnings,
      count: payments.length,
      payments,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getMyReceivedPayments = async (req, res) => {
  try {
    const normalizedEmail = String(req.user?.email || "").trim().toLowerCase();
    const normalizedPhone = String(req.user?.phone || "").trim();

    const [latestApplication, receiverOrganisations, hasApprovedOrganisation] = await Promise.all([
      Organisation.findOne({ addedBy: req.user._id })
        .select("_id verificationStatus isActive createdAt")
        .sort({ createdAt: -1 }),
      Organisation.find({
        $or: [
          { addedBy: req.user._id },
          ...(normalizedEmail ? [{ contactEmail: normalizedEmail }] : []),
          ...(normalizedPhone ? [{ contactPhone: normalizedPhone }] : []),
        ],
      }).select("_id"),
      Organisation.exists({
        addedBy: req.user._id,
        verificationStatus: "approved",
        isActive: true,
      }),
    ]);

    const orgIds = receiverOrganisations.map((org) => org._id);
    const receiverPaymentFilters = [{ receiverType: "User", receiver: req.user._id }];

    if (orgIds.length > 0) {
      receiverPaymentFilters.push({
        receiverType: "Organisation",
        receiver: { $in: orgIds },
      });
    }

    const payments = await Payment.find({
      status: "completed",
      $or: receiverPaymentFilters,
    })
      .populate("donation", "title category")
      .populate("donor", "name email")
      .populate("receiver", "name contactEmail")
      .sort({ createdAt: -1 });

    const totalEarnings = payments.reduce((sum, p) => sum + p.amount, 0);
    const canReceiveMoneyDonations = Boolean(hasApprovedOrganisation);

    res.status(200).json({
      applicationStatus: latestApplication?.verificationStatus || "none",
      canReceiveMoneyDonations,
      totalEarnings,
      count: payments.length,
      payments,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const verifyPaymentSession = async (req, res, next) => {
  try {
    const sessionId = req.query.session_id;

    if (!sessionId) {
      return res.status(400).json({ message: "session_id is required" });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    const isPaid = session.payment_status === "paid";
    const payment = await Payment.findOne({ stripeSessionId: sessionId });

    if (payment && isPaid && payment.status !== "completed") {
      payment.status = "completed";
      payment.stripePaymentIntentId = session.payment_intent;
      await payment.save();

      await notifyOrganisationIfApplicable(payment);

      if (payment.donation) {
        await Donation.findByIdAndUpdate(payment.donation, {
          paymentStatus: "completed",
        });
      }
    }

    return res.json({
      status: isPaid ? "success" : "pending",
      paymentStatus: session.payment_status,
    });
  } catch (err) {
    next(err);
  }
};
