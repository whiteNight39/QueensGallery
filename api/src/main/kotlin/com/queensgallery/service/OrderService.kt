package com.queensgallery.service

import com.queensgallery.exception.BadRequestException
import com.queensgallery.exception.SuspectedMalfunction
import com.queensgallery.exception.UnableToLocateRecordException
import com.queensgallery.model.entity.Order
import com.queensgallery.model.entity.OrderItem
import com.queensgallery.model.request.OrderCreateRequest
import com.queensgallery.model.request.OrderUpdateRequest
import com.queensgallery.model.response.BaseDataResponse
import com.queensgallery.model.response.OrderItemResponse
import com.queensgallery.model.response.OrderPaymentResponse
import com.queensgallery.model.response.OrderResponse
import com.queensgallery.repository.database.OrderRepository
import com.queensgallery.repository.database.ProductRepository
import com.queensgallery.repository.database.SettingRepository
import com.queensgallery.utility.GeoUtil
import com.queensgallery.utility.PhoneUtil
import com.queensgallery.utility.constant.Fulfilment
import com.queensgallery.utility.constant.OrderStatus
import io.github.oshai.kotlinlogging.KotlinLogging
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.DateTimeParseException
import java.util.Locale
import kotlin.random.Random

@Service
class OrderService(
    private val orderRepository: OrderRepository,
    private val productRepository: ProductRepository,
    private val settingRepository: SettingRepository,
    private val paymentService: PaymentService,
    private val clock: Clock,
) {
    private val logger = KotlinLogging.logger {}

    /**
     * Checkout. Every price comes from the database and the delivery fee from the pin, never from the browser.
     * The order starts AWAITING_PAYMENT and the response carries the Paystack page to pay on.
     *
     * The order is saved before Paystack is asked. If Paystack won't start the payment, the order still comes back
     * (code 00, `paymentUrl` null) so the buyer keeps its ref and pays it through `order/pay`, instead of placing a
     * second one. It stays AWAITING_PAYMENT, like any order not yet paid.
     */
    fun create(request: OrderCreateRequest): BaseDataResponse {
        val setting = settingRepository.read() ?: throw SuspectedMalfunction("Shop settings are missing.")
        val today = LocalDate.now(clock)
        val isDelivery = request.fulfilment == Fulfilment.DELIVERY
        val kind = if (isDelivery) "delivery" else "pickup"

        setting.settingOrderDeadline?.let { LocalDate.parse(it) }?.let { deadline ->
            if (today > deadline) throw BadRequestException("Sorry, we stopped taking orders on ${pretty(deadline)}.")
        }
        val date = try {
            LocalDate.parse(request.date)
        } catch (_: DateTimeParseException) {
            throw BadRequestException("Choose a $kind date.")
        }
        val earliest = today.plusDays((setting.settingNoticeDays ?: 0).toLong())
        if (date < earliest) throw BadRequestException("The earliest $kind date is ${pretty(earliest)}.")
        setting.settingLastDate?.let { LocalDate.parse(it) }?.let { last ->
            if (date > last) throw BadRequestException("The last $kind date is ${pretty(last)}.")
        }

        val customerPhone = PhoneUtil.any(request.customerPhone)
            ?: throw BadRequestException("Enter a number like 0803 123 4567, or with the country code if you're abroad (+44…).")
        val recipientName = request.recipientName?.trim()?.ifEmpty { null }
        val recipientPhone = if (request.isGift) {
            if (recipientName == null) throw BadRequestException("Who is the gift for?")
            PhoneUtil.nigerian(request.recipientPhone)
                ?: throw BadRequestException("Enter the recipient's Nigerian number, like 0803 123 4567.")
        } else null

        val items = priceItems(request)
        val subtotal = items.fold(BigDecimal.ZERO) { sum, item -> sum + item.orderItemPrice!! * item.orderItemQuantity!!.toBigDecimal() }

        var distanceKm: Double? = null
        var deliveryFee = BigDecimal.ZERO
        var zoneName: String? = null
        if (isDelivery) {
            val zone = settingRepository.readZones().firstOrNull { it.offered && it.deliveryZoneCode.equals(request.zone?.trim(), ignoreCase = true) }
                ?: throw BadRequestException("Choose where we're delivering to from the list.")
            val lat = request.latitude ?: throw BadRequestException("Place the pin on the map where we should deliver.")
            val lng = request.longitude ?: throw BadRequestException("Place the pin on the map where we should deliver.")
            if (request.address.isNullOrBlank()) throw BadRequestException("Tell us the address, or the nearest landmark.")
            // Kept for every order: it tells the owner how far the rider goes, even where the fee is flat.
            val km = GeoUtil.distanceKm(setting.settingShopLatitude!!, setting.settingShopLongitude!!, lat, lng)
            deliveryFee = if (zone.deliveryZoneByDistance == true) {
                val band = settingRepository.readBands().firstOrNull { it.deliveryBandUpToKm != null && km.toBigDecimal() <= it.deliveryBandUpToKm }
                    ?: throw BadRequestException("That spot is $km km from our shop, outside ${zone.deliveryZoneName}. Choose the place it's in from the list, or contact us.")
                band.deliveryBandFee!!
            } else {
                zone.deliveryZoneFee!!
            }
            distanceKm = km
            zoneName = zone.deliveryZoneName
        }

        val order = Order(
            orderCustomerName = request.customerName.trim(),
            orderCustomerPhone = customerPhone,
            orderCustomerEmail = request.customerEmail.trim().lowercase(),
            orderIsGift = request.isGift,
            orderRecipientName = if (request.isGift) recipientName else null,
            orderRecipientPhone = recipientPhone,
            orderSurprise = request.isGift && request.surprise,
            orderCardMessage = request.cardMessage?.trim()?.ifEmpty { null },
            orderFulfilment = request.fulfilment,
            orderLatitude = if (isDelivery) request.latitude else null,
            orderLongitude = if (isDelivery) request.longitude else null,
            orderDistanceKm = distanceKm,
            orderAddress = if (isDelivery) request.address?.trim() else null,
            orderDeliveryZone = zoneName,
            orderNotes = request.notes?.trim()?.ifEmpty { null },
            orderDate = date.toString(),
            orderSubtotal = subtotal,
            orderDeliveryFee = deliveryFee,
            orderTotal = subtotal + deliveryFee,
            orderStatus = OrderStatus.AWAITING_PAYMENT,
        )

        // A short ref the owner can read out on the phone. On the rare clash, try another.
        repeat(REF_ATTEMPTS) {
            order.orderRef = "QG-" + Random.nextInt(10000, 100000)
            val created = orderRepository.create(order, items)
            if (created != null) {
                val paymentUrl = try {
                    paymentService.start(created)
                } catch (e: Exception) {
                    // The class only: the message of an unexpected one could carry request details.
                    logger.warn { "Order ${created.orderRef} placed, but its payment didn't start (${e.javaClass.simpleName})" }
                    null
                }
                val message = if (paymentUrl != null) "Order created." else "Your order is placed, but the payment didn't start. Please try paying again."
                return BaseDataResponse("00", message, toResponse(created, items).copy(paymentUrl = paymentUrl))
            }
        }
        logger.error { "Could not find a free order ref after $REF_ATTEMPTS attempts" }
        throw SuspectedMalfunction("We couldn't place your order. Please try again.")
    }

    /** An order by its ref, for the owner or for a buyer who gives its email or phone ([findForBuyer]). */
    fun read(orderRef: String, contact: String?, isOwner: Boolean): BaseDataResponse {
        val order = findForBuyer(orderRef, contact, isOwner)
        return BaseDataResponse("00", "Success", toResponse(order, orderRepository.readItems(listOf(order.orderId!!))))
    }

    /**
     * A new payment attempt for an order still awaiting payment. The same contact rule as [read], so a guessed ref
     * can neither read the order nor start a payment on it. Returns only the ref and Paystack's page.
     */
    fun pay(orderRef: String, contact: String?, isOwner: Boolean): BaseDataResponse {
        val order = findForBuyer(orderRef, contact, isOwner)
        if (order.orderStatus != OrderStatus.AWAITING_PAYMENT) throw BadRequestException("This order is ${label(order.orderStatus)}, so there's nothing to pay.")
        val paymentUrl = paymentService.start(order)
        return BaseDataResponse("00", "Payment started.", OrderPaymentResponse(ref = order.orderRef, paymentUrl = paymentUrl))
    }

    /** The confirmation page, after Paystack sends the buyer back: checks the payment and returns the order. */
    fun verifyPayment(reference: String): BaseDataResponse {
        val order = paymentService.confirm(reference.trim()) ?: throw UnableToLocateRecordException("We couldn't find that payment.")
        val message = if (order.orderStatus == OrderStatus.AWAITING_PAYMENT) "We haven't received this payment yet." else "Success"
        return BaseDataResponse("00", message, toResponse(order, orderRepository.readItems(listOf(order.orderId!!))))
    }

    fun list(): BaseDataResponse {
        val orders = orderRepository.readAll()
        val items = orderRepository.readItems(orders.mapNotNull { it.orderId }).groupBy { it.orderItemOrderId }
        return BaseDataResponse("00", "Success", orders.map { toResponse(it, items[it.orderId].orEmpty()) })
    }

    /**
     * The owner moving an order on. Delivery: PAID, OUT_FOR_DELIVERY, DELIVERED. Pickup: PAID, READY_FOR_PICKUP, COLLECTED.
     * Cancelling a PAID order doesn't refund it: she refunds from the Paystack dashboard.
     */
    fun update(request: OrderUpdateRequest): BaseDataResponse {
        val order = orderRepository.readById(request.orderId!!) ?: throw UnableToLocateRecordException("Order not found.")
        val to = request.status.trim().uppercase()
        if (!OrderStatus.canMove(order.orderFulfilment, order.orderStatus, to)) {
            throw BadRequestException("A ${label(order.orderStatus)} order can't be marked ${label(to)}.")
        }
        val updated = orderRepository.updateStatus(order.orderId!!, order.orderStatus!!, to)
            ?: throw BadRequestException("This order changed while you were looking at it. Refresh and try again.")
        return BaseDataResponse("00", "Order updated.", toResponse(updated, orderRepository.readItems(listOf(updated.orderId!!))))
    }

    /** Looks up each cart line, refusing anything hidden, removed or mismatched, and copies its name, size and price. */
    private fun priceItems(request: OrderCreateRequest): List<OrderItem> {
        val options = productRepository.readOptionsByIds(request.items.mapNotNull { it.productOptionId }.distinct())
            .associateBy { it.productOptionId }
        val products = productRepository.readByIds(request.items.mapNotNull { it.productId }.distinct())
            .associateBy { it.productId }
        return request.items.map { line ->
            val product = products[line.productId]?.takeIf { it.productVisible == true }
                ?: throw BadRequestException("Something in your cart is no longer available. Please check your cart.")
            // A free size (an unfinished product made live) can't be paid for: Paystack refuses a ₦0 charge.
            val option = options[line.productOptionId]
                ?.takeIf { it.productOptionProductId == product.productId && (it.productOptionPrice?.signum() ?: 0) > 0 }
                ?: throw BadRequestException("A size of ${product.productName} in your cart is no longer available.")
            OrderItem(
                orderItemProductId = product.productId,
                orderItemProductOptionId = option.productOptionId,
                orderItemProductName = product.productName,
                orderItemOptionLabel = option.productOptionLabel,
                orderItemPrice = option.productOptionPrice,
                orderItemQuantity = line.quantity,
            )
        }
    }

    private fun toResponse(order: Order, items: List<OrderItem>) = OrderResponse(
        orderId = order.orderId,
        ref = order.orderRef,
        status = order.orderStatus,
        fulfilment = order.orderFulfilment,
        date = order.orderDate,
        customerName = order.orderCustomerName,
        customerPhone = order.orderCustomerPhone,
        customerEmail = order.orderCustomerEmail,
        isGift = order.orderIsGift,
        recipientName = order.orderRecipientName,
        recipientPhone = order.orderRecipientPhone,
        surprise = order.orderSurprise,
        cardMessage = order.orderCardMessage,
        latitude = order.orderLatitude,
        longitude = order.orderLongitude,
        distanceKm = order.orderDistanceKm,
        address = order.orderAddress,
        deliveryZone = order.orderDeliveryZone,
        notes = order.orderNotes,
        subtotal = order.orderSubtotal,
        deliveryFee = order.orderDeliveryFee,
        total = order.orderTotal,
        paidAt = order.orderPaidAt,
        createdAt = order.orderCreatedAt,
        items = items.map {
            OrderItemResponse(
                productId = it.orderItemProductId,
                productOptionId = it.orderItemProductOptionId,
                name = it.orderItemProductName,
                optionLabel = it.orderItemOptionLabel,
                price = it.orderItemPrice,
                quantity = it.orderItemQuantity,
                lineTotal = it.orderItemPrice?.multiply(it.orderItemQuantity?.toBigDecimal() ?: BigDecimal.ONE),
            )
        },
    )

    /**
     * Refs are short enough to guess, so anyone but the owner must also give the email or phone the order was
     * placed with. A wrong or missing one looks exactly like an unknown ref.
     */
    private fun findForBuyer(orderRef: String, contact: String?, isOwner: Boolean): Order =
        orderRepository.readByRef(orderRef.trim())
            ?.takeIf { isOwner || placedWith(it, contact) }
            ?: throw UnableToLocateRecordException(NOT_FOUND)

    private fun placedWith(order: Order, contact: String?): Boolean {
        val given = contact?.trim()?.ifEmpty { null } ?: return false
        if (given.equals(order.orderCustomerEmail, ignoreCase = true)) return true
        val phone = PhoneUtil.any(given) ?: return false
        return phone == order.orderCustomerPhone
    }

    private fun pretty(date: LocalDate): String = date.format(DateTimeFormatter.ofPattern("EEE, d MMM", Locale.UK))

    private fun label(status: String?): String = status?.lowercase()?.replace('_', ' ') ?: "unknown"

    companion object {
        private const val REF_ATTEMPTS = 5
        private const val NOT_FOUND = "Order not found. Check the order number and the email or phone you used."
    }
}
