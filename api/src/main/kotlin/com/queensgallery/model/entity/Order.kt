package com.queensgallery.model.entity

import java.math.BigDecimal

/** An order from checkout. Buyers check out as guests, so their details live here. Phones are stored as +234… */
data class Order(
    var orderId: Int? = null,
    var orderRef: String? = null,
    var orderCustomerName: String? = null,
    var orderCustomerPhone: String? = null,
    var orderCustomerEmail: String? = null,
    var orderIsGift: Boolean? = null,
    var orderRecipientName: String? = null,
    var orderRecipientPhone: String? = null,
    var orderSurprise: Boolean? = null,
    var orderCardMessage: String? = null,
    /** DELIVERY or PICKUP. */
    var orderFulfilment: String? = null,
    var orderLatitude: Double? = null,
    var orderLongitude: Double? = null,
    var orderDistanceKm: Double? = null,
    var orderAddress: String? = null,
    /** The delivery zone's name when the order was placed, e.g. "Lagos". */
    var orderDeliveryZone: String? = null,
    var orderNotes: String? = null,
    /** Delivery or pickup day, yyyy-MM-dd. */
    var orderDate: String? = null,
    var orderSubtotal: BigDecimal? = null,
    var orderDeliveryFee: BigDecimal? = null,
    var orderTotal: BigDecimal? = null,
    var orderPaystackReference: String? = null,
    var orderPaidAt: String? = null,
    var orderMaker: String? = null,
    var orderChecker: String? = null,
    /** See [com.queensgallery.utility.constant.OrderStatus]. */
    var orderStatus: String? = null,
    var orderCreatedAt: String? = null,
    var orderUpdatedAt: String? = null,
)
