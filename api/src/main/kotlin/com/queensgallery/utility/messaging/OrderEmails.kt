package com.queensgallery.utility.messaging

import com.queensgallery.model.entity.Order
import com.queensgallery.model.entity.OrderItem
import com.queensgallery.model.entity.Setting
import com.queensgallery.utility.constant.Fulfilment
import java.math.BigDecimal
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

/** A ready-to-send email. */
data class Email(val subject: String, val html: String)

/**
 * The order emails: a confirmation to the buyer and a new-order alert to the owner, both sent once, when the
 * payment is confirmed. Plain, inline-styled HTML that works in Gmail on a phone. Everything a customer typed
 * is HTML-escaped. The look follows the shop's design pass later; the content is what matters now.
 */
object OrderEmails {

    fun buyerConfirmation(order: Order, items: List<OrderItem>, setting: Setting?): Email {
        val firstName = order.orderCustomerName.orEmpty().trim().substringBefore(" ")
        val isDelivery = order.orderFulfilment == Fulfilment.DELIVERY
        val whatsapp = setting?.settingWhatsapp
        val body = buildString {
            append(p("Hello ${esc(firstName)},"))
            append(p("Thank you for your order. We've received your payment and we'll start baking. Here are the details."))
            append(itemsTable(items, order))
            append(facts(listOfNotNull(
                "Order" to esc(order.orderRef),
                (if (isDelivery) "Delivery" else "Pickup") to esc(prettyDate(order.orderDate)),
                if (isDelivery) "Address" to esc(listOfNotNull(order.orderAddress, order.orderDeliveryZone).joinToString(", ")) else "Pickup from" to esc(setting?.settingPickupAddress),
                order.orderRecipientName?.let { "For" to esc(it) },
                order.orderCardMessage?.let { "Card" to "&ldquo;${esc(it)}&rdquo;" },
            )))
            append(p(
                if (!isDelivery) "We'll call you when it's ready to collect."
                else if (order.orderIsGift == true && order.orderSurprise != true) "We'll call ${esc(order.orderRecipientName)} on the day to arrange delivery."
                else "We'll call you on the day to arrange delivery.",
            ))
            append(p(
                if (whatsapp != null) "Questions? WhatsApp us on ${esc(showPhone(whatsapp))} with your order number, ${esc(order.orderRef)}."
                else "Questions? Reply to this email with your order number, ${esc(order.orderRef)}.",
            ))
            append(p("Queensgallery, Ile-Ife"))
        }
        return Email("Your Queensgallery order ${order.orderRef}", wrap(body))
    }

    fun ownerAlert(order: Order, items: List<OrderItem>): Email {
        val isDelivery = order.orderFulfilment == Fulfilment.DELIVERY
        val pin = if (order.orderLatitude != null && order.orderLongitude != null) {
            "https://www.google.com/maps?q=${order.orderLatitude},${order.orderLongitude}"
        } else null
        val body = buildString {
            append(p("<b>New paid order ${esc(order.orderRef)}</b> &middot; ${money(order.orderTotal)}"))
            append(itemsTable(items, order))
            append(facts(listOfNotNull(
                (if (isDelivery) "Delivery" else "Pickup") to esc(prettyDate(order.orderDate)),
                "Customer" to "${esc(order.orderCustomerName)}, ${esc(showPhone(order.orderCustomerPhone))}, ${esc(order.orderCustomerEmail)}",
                order.orderRecipientName?.let { "Gift for" to "${esc(it)}, ${esc(showPhone(order.orderRecipientPhone))}" },
                if (order.orderSurprise == true) "Surprise" to "Arrange delivery with the buyer, not the recipient" else null,
                if (isDelivery) "Address" to "${esc(listOfNotNull(order.orderAddress, order.orderDeliveryZone).joinToString(", "))} (${order.orderDistanceKm} km from the shop)" else null,
                pin?.let { "Pin" to "<a href=\"$it\">Open in Google Maps</a>" },
                order.orderNotes?.let { "Note" to esc(it) },
                order.orderCardMessage?.let { "Card" to "&ldquo;${esc(it)}&rdquo;" },
            )))
            append(p("Open the admin to update the order as it goes out."))
        }
        // The subject is plain text, so the naira sign itself, not the HTML entity money() writes for the body.
        return Email("New order ${order.orderRef}: ${money(order.orderTotal).replace("&#8358;", "₦")}, ${if (isDelivery) "delivery" else "pickup"} ${prettyDate(order.orderDate)}", wrap(body))
    }

    /** Escapes text a customer typed before it goes into HTML. */
    fun esc(text: String?): String = text.orEmpty()
        .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;")

    fun money(amount: BigDecimal?): String = "&#8358;" + String.format(Locale.UK, "%,d", (amount ?: BigDecimal.ZERO).toLong())

    private fun showPhone(phone: String?): String {
        val m = phone?.let { Regex("^\\+234(\\d{3})(\\d{3})(\\d{4})$").find(it) } ?: return phone.orEmpty()
        return "0${m.groupValues[1]} ${m.groupValues[2]} ${m.groupValues[3]}"
    }

    private fun prettyDate(iso: String?): String =
        try { LocalDate.parse(iso).format(DateTimeFormatter.ofPattern("EEE, d MMM", Locale.UK)) } catch (_: Exception) { iso.orEmpty() }

    private fun p(html: String) = "<p style=\"margin:0 0 14px\">$html</p>"

    private fun itemsTable(items: List<OrderItem>, order: Order): String = buildString {
        append("<table style=\"width:100%;border-collapse:collapse;margin:0 0 14px\">")
        items.forEach {
            val name = esc(it.orderItemProductName) + if (it.orderItemOptionLabel != null && it.orderItemOptionLabel != "Hamper") ", ${esc(it.orderItemOptionLabel)}" else ""
            val line = (it.orderItemPrice ?: BigDecimal.ZERO) * (it.orderItemQuantity ?: 1).toBigDecimal()
            append(row("${it.orderItemQuantity} &times; $name", money(line)))
        }
        append(row("Delivery", if ((order.orderDeliveryFee ?: BigDecimal.ZERO).signum() == 0) "Free" else money(order.orderDeliveryFee)))
        append(row("<b>Total paid</b>", "<b>${money(order.orderTotal)}</b>"))
        append("</table>")
    }

    private fun row(left: String, right: String) =
        "<tr><td style=\"padding:6px 0;border-bottom:1px solid #eadfd2\">$left</td><td style=\"padding:6px 0;border-bottom:1px solid #eadfd2;text-align:right;white-space:nowrap\">$right</td></tr>"

    private fun facts(rows: List<Pair<String, String>>): String = buildString {
        append("<table style=\"border-collapse:collapse;margin:0 0 14px\">")
        rows.forEach { (k, v) -> append("<tr><td style=\"padding:3px 14px 3px 0;color:#7a6a63;vertical-align:top\">$k</td><td style=\"padding:3px 0\">$v</td></tr>") }
        append("</table>")
    }

    private fun wrap(body: String) =
        "<div style=\"font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#2a1d1a;max-width:560px\">$body</div>"
}
