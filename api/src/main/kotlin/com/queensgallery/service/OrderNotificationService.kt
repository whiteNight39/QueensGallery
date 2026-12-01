package com.queensgallery.service

import com.queensgallery.config.SmtpProps
import com.queensgallery.model.entity.Order
import com.queensgallery.repository.database.OrderRepository
import com.queensgallery.repository.database.SettingRepository
import com.queensgallery.utility.messaging.MailUtil
import com.queensgallery.utility.messaging.OrderEmails
import io.github.oshai.kotlinlogging.KotlinLogging
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.core.task.TaskExecutor
import org.springframework.stereotype.Service

/** Emails about an order. Sent in the background so a slow or failing mail server never holds up a payment. */
@Service
class OrderNotificationService(
    private val orderRepository: OrderRepository,
    private val settingRepository: SettingRepository,
    private val mailUtil: MailUtil,
    private val smtpProps: SmtpProps,
    @Qualifier("taskExecutor") private val taskExecutor: TaskExecutor,
) {
    private val logger = KotlinLogging.logger {}

    /** Called once, when an order turns PAID: the buyer's confirmation and the owner's alert. */
    fun paid(order: Order) {
        if (!mailUtil.configured) return
        taskExecutor.execute {
            try {
                val items = orderRepository.readItems(listOf(order.orderId!!))
                val buyer = OrderEmails.buyerConfirmation(order, items, settingRepository.read())
                mailUtil.sendEmail(order.orderCustomerEmail, buyer.html, buyer.subject)

                val owner = smtpProps.ownerEmail?.takeIf { it.isNotBlank() } ?: smtpProps.replyTo
                if (!owner.isNullOrBlank()) {
                    val alert = OrderEmails.ownerAlert(order, items)
                    mailUtil.sendEmail(owner, alert.html, alert.subject)
                }
            } catch (e: Exception) {
                logger.error { "Order emails for ${order.orderRef} failed: ${e.javaClass.simpleName}" } // no message: it can repeat an address
            }
        }
    }
}
