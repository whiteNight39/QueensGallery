package com.queensgallery.model.response

import java.math.BigDecimal

data class OrderResponse(
    val orderId: Int? = null,
    val ref: String? = null,
    val status: String? = null,
    val fulfilment: String? = null,
    val date: String? = null,
    val customerName: String? = null,
    val customerPhone: String? = null,
    val customerEmail: String? = null,
    val isGift: Boolean? = null,
    val recipientName: String? = null,
    val recipientPhone: String? = null,
    val surprise: Boolean? = null,
    val cardMessage: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val distanceKm: Double? = null,
    val address: String? = null,
    /** The place it's delivered to, e.g. "Lagos". Null on orders from before delivery places. */
    val deliveryZone: String? = null,
    val notes: String? = null,
    val subtotal: BigDecimal? = null,
    val deliveryFee: BigDecimal? = null,
    val total: BigDecimal? = null,
    val paidAt: String? = null,
    val createdAt: String? = null,
    val items: List<OrderItemResponse> = emptyList(),
    /** Only when a payment was just started: send the buyer here to pay. */
    val paymentUrl: String? = null,
)

data class OrderItemResponse(
    val productId: Int? = null,
    val productOptionId: Int? = null,
    val name: String? = null,
    val optionLabel: String? = null,
    val price: BigDecimal? = null,
    val quantity: Int? = null,
    val lineTotal: BigDecimal? = null,
)
