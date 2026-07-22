import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendResetEmail = async (email, token) => {
  const link = `http://localhost:3000/reset-password/${token}`;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Password Reset",
    html: `
      <h3>Password Reset</h3>
      <p>Click below:</p>
      <a href="${link}">${link}</a>
    `,
  });
};

export const sendPasswordResetCodeEmail = async (email, code) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "NeighborGood password reset code",
    html: `
      <h3>Password Reset Code</h3>
      <p>Use the code below to reset your password:</p>
      <p style="font-size: 22px; font-weight: 700; letter-spacing: 2px;">${code}</p>
      <p>This code expires in 10 minutes.</p>
      <p>If you did not request this, you can ignore this email.</p>
    `,
  });
};

export const sendLoginOtpEmail = async (email, code) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "NeighborGood login OTP",
    html: `
      <h3>Sign-in OTP</h3>
      <p>Use the code below to complete your login:</p>
      <p style="font-size: 22px; font-weight: 700; letter-spacing: 2px;">${code}</p>
      <p>This code expires in 10 minutes.</p>
      <p>If this wasn't you, please reset your password immediately.</p>
    `,
  });
};
