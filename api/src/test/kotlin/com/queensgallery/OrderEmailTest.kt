package com.queensgallery

import com.queensgallery.config.SmtpProps
import com.queensgallery.model.entity.Order
import com.queensgallery.model.entity.OrderItem
import com.queensgallery.model.entity.Setting
import com.queensgallery.repository.database.OrderRepository
import com.queensgallery.repository.database.SettingRepository
import com.queensgallery.service.OrderNotificationService
import com.queensgallery.support.Fixture
import com.queensgallery.utility.messaging.MailUtil
import com.queensgallery.utility.messaging.OrderEmails
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.ArgumentMatchers.anyList
import org.mockito.ArgumentMatchers.anyString
import org.mockito.Mockito.never
import org.mockito.Mockito.times
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.core.task.SyncTaskExecutor
import org.springframework.mail.javamail.JavaMailSender
import java.math.BigDecimal

class OrderEmailTest {
    private val order = Order(
        orderId = 1, orderRef = "QG-12345", orderCustomerName = "Kemi Ade", orderCustomerPhone = "+2348031234567",
        orderCustomerEmail = "kemi@example.com", orderIsGift = true, orderRecipientName = "Aunty <b>Bisi</b>",
        orderRecipientPhone = "+2348120000000", orderSurprise = true, orderCardMessage = "<script>alert(1)</script> Merry Christmas",
        orderFulfilment = "DELIVERY", orderLatitude = 7.4762, orderLongitude = 4.5701, orderDistanceKm = 6.1,
        orderAddress = "Blue gate", orderDate = "2026-12-21", orderSubtotal = BigDecimal(20000),
        orderDeliveryFee = BigDecimal(3500), orderTotal = BigDecimal(23500),
    )
    private val items = listOf(
        OrderItem(orderItemProductName = "Rich Fruity Christmas Cake", orderItemOptionLabel = "Loaf", orderItemPrice = BigDecimal(10000), orderItemQuantity = 2),
    )
    private val setting = Setting(settingWhatsapp = "+2348151645058", settingPickupAddress = "Ibadan-Ife Road")

    @Test
    fun `the buyer email has the order, escapes what the customer typed, and keeps a surprise`() {
        val email = OrderEmails.buyerConfirmation(order, items, setting)
        assertTrue(email.subject.contains("QG-12345"))
        assertTrue(email.html.contains("2 &times; Rich Fruity Christmas Cake, Loaf"))
        assertTrue(email.html.contains("&#8358;23,500"))
        assertTrue(email.html.contains("Mon, 21 Dec"))
        assertTrue(email.html.contains("0815 164 5058"))
        assertTrue(email.html.contains("&lt;script&gt;"))
        assertFalse(email.html.contains("<script>"))
        assertFalse(email.html.contains("<b>Bisi</b>"))
        assertTrue(email.html.contains("We'll call you on the day"))
    }

    @Test
    fun `the owner alert subject has a real naira sign, not the HTML entity`() {
        val subject = OrderEmails.ownerAlert(order, items).subject
        assertTrue(subject.contains("₦23,500"), subject)
        assertFalse(subject.contains("&#"), subject)
    }

    @Test
    fun `a pickup email gives the pickup address`() {
        val email = OrderEmails.buyerConfirmation(order.copy(orderFulfilment = "PICKUP", orderIsGift = false, orderRecipientName = null), items, setting)
        assertTrue(email.html.contains("Pickup from"))
        assertTrue(email.html.contains("Ibadan-Ife Road"))
        assertTrue(email.html.contains("ready to collect"))
    }

    @Test
    fun `the owner alert has everything to fulfil the order`() {
        val email = OrderEmails.ownerAlert(order, items)
        assertTrue(email.subject.startsWith("New order QG-12345"))
        assertTrue(email.html.contains("0803 123 4567"))
        assertTrue(email.html.contains("0812 000 0000"))
        assertTrue(email.html.contains("https://www.google.com/maps?q=7.4762,4.5701"))
        assertTrue(email.html.contains("Arrange delivery with the buyer"))
    }

    @Test
    fun `a paid order emails the buyer and the owner once each`() {
        val f = Fixture(
            OrderNotificationService::class.java,
            real = listOf(SmtpProps(username = "u", fromEmail = "her@gmail.com", replyTo = "her@gmail.com"), SyncTaskExecutor()),
        )
        val mail = f.dependency(MailUtil::class.java)
        `when`(mail.configured).thenReturn(true)
        `when`(f.dependency(OrderRepository::class.java).readItems(anyList())).thenReturn(items)
        `when`(f.dependency(SettingRepository::class.java).read()).thenReturn(setting)

        f.service.paid(order)

        val to = ArgumentCaptor.forClass(String::class.java)
        verify(mail, times(2)).sendEmail(to.capture(), anyString(), anyString())
        assertTrue(to.allValues == listOf("kemi@example.com", "her@gmail.com"))
    }

    @Test
    fun `nothing is sent or built when SMTP isn't set up`() {
        val f = Fixture(MailUtil::class.java, real = listOf(SmtpProps()))
        f.service.sendEmail("kemi@example.com", "<p>Hi</p>", "Hello")
        verify(f.dependency(JavaMailSender::class.java), never()).createMimeMessage()

        val n = Fixture(OrderNotificationService::class.java, real = listOf(SmtpProps(), SyncTaskExecutor()))
        n.service.paid(order)
        verify(n.dependency(OrderRepository::class.java), never()).readItems(anyList())
    }
}
