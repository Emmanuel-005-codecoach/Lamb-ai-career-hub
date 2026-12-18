import { ContactMessage } from '../models/ContactMessage.js';

/**
 * POST /api/contact
 * Stores contact inquiries in MongoDB.
 */
export async function submitContactMessage(req, res, next) {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        message: 'Name, email, subject, and message are all required.',
      });
    }

    const saved = await ContactMessage.create({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
      user: req.user ? req.user._id : null,
    });

    res.status(201).json({
      message: 'Thank you for reaching out! Your message has been received.',
      contactMessage: saved,
    });
  } catch (err) {
    next(err);
  }
}
