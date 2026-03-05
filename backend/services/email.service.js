import nodemailer from "nodemailer";

let cachedTransporter = null;
let cachedAuthKey = "";

const createEmailError = ({ message, statusCode = 500, code = "EMAIL_ERROR", details = null }) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  if (details) {
    error.details = details;
  }
  return error;
};

const getMailerConfig = () => {
  const user = String(process.env.EMAIL_USER || process.env.SMTP_USER || "").trim();
  const pass = String(process.env.EMAIL_PASS || process.env.SMTP_PASS || "").trim();
  const missing = [];

  if (!user) {
    missing.push("EMAIL_USER");
  }
  if (!pass) {
    missing.push("EMAIL_PASS");
  }

  if (missing.length > 0) {
    throw createEmailError({
      statusCode: 500,
      code: "EMAIL_CONFIG_MISSING",
      message: "Email SMTP credentials are missing. Set EMAIL_USER and EMAIL_PASS in .env.",
      details: { missing },
    });
  }

  return {
    user,
    pass,
    from: process.env.SMTP_FROM || `Stock SaaS <${user}>`,
  };
};

const normalizeSmtpError = (rawError) => {
  const responseCode = Number(rawError?.responseCode) || null;
  const smtpResponse = rawError?.response || null;
  const errorMessage = String(rawError?.message || "");
  const isAuthFailure = responseCode === 535 || /invalid login|username and password not accepted/i.test(errorMessage);

  if (isAuthFailure) {
    return createEmailError({
      statusCode: 401,
      code: "EMAIL_AUTH_FAILED",
      message: "Invalid Gmail SMTP credentials. Verify EMAIL_USER and EMAIL_PASS (use a Gmail App Password).",
      details: { smtpCode: responseCode, smtpResponse },
    });
  }

  return createEmailError({
    statusCode: 502,
    code: "EMAIL_SEND_FAILED",
    message: "Failed to send email via Gmail SMTP.",
    details: {
      smtpCode: responseCode,
      smtpResponse: smtpResponse || errorMessage || "Unknown SMTP error",
    },
  });
};

const buildTransporter = () => {
  const { user, pass } = getMailerConfig();
  const authKey = `${user}:${pass}`;

  if (cachedTransporter && cachedAuthKey === authKey) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user,
      pass,
    },
  });
  cachedAuthKey = authKey;

  return cachedTransporter;
};

const sendMailWithHandling = async (mailOptions) => {
  const transporter = buildTransporter();
  try {
    return await transporter.sendMail(mailOptions);
  } catch (error) {
    throw normalizeSmtpError(error);
  }
};

export const sendInviteEmail = async ({ to, inviteLink, businessName }) => {
  const { from } = getMailerConfig();

  await sendMailWithHandling({
    from,
    to,
    subject: `You're invited to join ${businessName}`,
    text: `You were invited to join ${businessName}. Activate your account: ${inviteLink}`,
  });
};

export const sendLowStockAlertEmail = async ({ to, businessName, products }) => {
  if (!Array.isArray(to) || to.length === 0 || !Array.isArray(products) || products.length === 0) {
    return;
  }

  const { from } = getMailerConfig();
  const productLines = products
    .map((product) => `- ${product.name} (${product.sku}): ${product.quantity} left (threshold ${product.lowStockThreshold})`)
    .join("\n");

  await sendMailWithHandling({
    from,
    to: to.join(","),
    subject: `Low stock alert - ${businessName}`,
    text: `The following products are low on stock:\n\n${productLines}`,
  });
};

export const sendSaleInvoiceEmail = async ({
  to,
  businessName,
  saleId,
  pdfBuffer,
  filename = "invoice.pdf",
  message,
}) => {
  if (!to || !pdfBuffer) {
    const error = new Error("Recipient and invoice PDF are required");
    error.statusCode = 400;
    throw error;
  }

  const { from } = getMailerConfig();

  const safeMessage = typeof message === "string" && message.trim() ? message.trim() : "";
  await sendMailWithHandling({
    from,
    to,
    subject: `Invoice ${saleId} - ${businessName}`,
    text: safeMessage || `Attached is your invoice ${saleId}.`,
    attachments: [
      {
        filename,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
};

export const sendSmtpTestEmail = async ({ to }) => {
  if (!to) {
    throw createEmailError({
      statusCode: 400,
      code: "EMAIL_TEST_RECIPIENT_REQUIRED",
      message: "Recipient email is required for SMTP test.",
    });
  }

  const { from } = getMailerConfig();
  const timestamp = new Date().toISOString();

  await sendMailWithHandling({
    from,
    to,
    subject: "SMTP Test Email",
    text: `SMTP test successful at ${timestamp}.`,
  });
};
