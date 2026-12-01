package com.queensgallery.model.request

import jakarta.validation.constraints.NotBlank

/**
 * Try paying again for an order still awaiting payment (e.g. the buyer closed Paystack's page, or Paystack didn't
 * open when the order was placed). Refs are guessable, so the buyer also gives the email or phone the order was
 * placed with, as for `GET order/{ref}`. The signed-in owner needs none.
 */
data class OrderPayRequest(
    @field:NotBlank(message = "orderRef is required")
    val orderRef: String = "",
    /** The order's email, or its phone as 0803… or +234…. */
    val contact: String? = null,
)
