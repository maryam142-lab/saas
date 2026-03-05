import { sendSmtpTestEmail } from "../services/email.service.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";

export const testEmail = async (req, res, next) => {
  try {
    const recipient = String(req.query.to || process.env.EMAIL_USER || "").trim();

    if (!recipient) {
      return sendError(res, {
        statusCode: 400,
        message: "Recipient email is required. Provide ?to=email@example.com or set EMAIL_USER.",
      });
    }

    await sendSmtpTestEmail({ to: recipient });

    return sendSuccess(res, {
      data: {
        message: "Test email sent successfully",
        recipient,
      },
    });
  } catch (error) {
    return next(error);
  }
};
