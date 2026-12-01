package com.queensgallery.model.response

/**
 * `order/pay`: only what the payer needs to go on to Paystack. Never the buyer's details: the route is public and
 * the ref is guessable.
 */
data class OrderPaymentResponse(
    val ref: String? = null,
    /** Paystack's page for this attempt. */
    val paymentUrl: String? = null,
)
