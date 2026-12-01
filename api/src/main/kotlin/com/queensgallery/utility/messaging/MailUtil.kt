package com.queensgallery.utility.messaging

import com.queensgallery.config.SmtpProps
import io.github.oshai.kotlinlogging.KotlinLogging
import org.springframework.mail.javamail.JavaMailSender
import org.springframework.mail.javamail.MimeMessageHelper
import org.springframework.stereotype.Component

private val logger = KotlinLogging.logger {}

/**
 * Sends email through the SMTP relay (Brevo) and swallows errors, so a mail problem never fails a request.
 * Never logs bodies: they can carry temporary passwords and customer details.
 */
@Component
class MailUtil(
    private val smtpProps: SmtpProps,
    private val javaMailSender: JavaMailSender,
) {
    /** False when SMTP isn't set up, so callers can skip work they'd only do for an email. */
    val configured: Boolean
        get() = !smtpProps.username.isNullOrBlank() && !smtpProps.fromEmail.isNullOrBlank()

    fun sendEmail(email: String?, body: String?, subject: String?) {
        if (email.isNullOrBlank()) return
        if (!configured) {
            logger.warn { "Email not sent (SMTP isn't configured): $subject" }
            return
        }
        try {
            val message = javaMailSender.createMimeMessage()
            MimeMessageHelper(message, false, "UTF-8").apply {
                setFrom(smtpProps.fromEmail!!, smtpProps.fromName)
                smtpProps.replyTo?.takeIf { it.isNotBlank() }?.let { setReplyTo(it) }
                setTo(email)
                setSubject(subject.orEmpty())
                setText(body.orEmpty(), true)
            }
            javaMailSender.send(message)
            // Never the address: it is a buyer's personal detail. Subjects carry only the order ref.
            logger.info { "Email sent: $subject" }
        } catch (error: Exception) {
            // The error class only: SMTP error messages often repeat the recipient's address.
            logger.error { "Email failed: $subject: ${error.javaClass.simpleName}" }
        }
    }
}
